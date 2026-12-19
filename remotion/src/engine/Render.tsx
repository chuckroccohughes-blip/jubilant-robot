// Takes over three.js rendering inside <ThreeCanvas>:
//   scene → bloom (HDR emissives only) → motion-blur accumulation (only while the camera moves)
//   → ACES tone map → protected-contrast grade + saturation + vignette → screen.
// Grade targets come from the Ricks breakdown: shadow floor ~35/255, highlight point ~220/255,
// saturation ~0.33, centre 15-20 % brighter than the edges.
import { useFrame, useThree } from "@react-three/fiber";
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { CamKey, cameraAt, camSpeed, kickAt, trackingAt } from "./camera";

export type Look = {
  lift: number; // black level added (0.12 ≈ 31/255)
  gain: number; // white level multiplier
  saturation: number; // 1 = unchanged
  vignette: number; // how much darker the corners get (0.17 ≈ "centre 17 % brighter")
  warmth: number; // +R -B shift, story-dependent (war/prison stories lean warm)
  exposure: number;
  bloom: number;
};
export const DEFAULT_LOOK: Look = { lift: 0.12, gain: 0.83, saturation: 1.12, vignette: 0.17, warmth: 0.0, exposure: 1.0, bloom: 0.45 };

const QUAD_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const COPY_FS = `uniform sampler2D map; uniform float weight; varying vec2 vUv;
void main(){ gl_FragColor = vec4(texture2D(map, vUv).rgb * weight, 1.0); }`;
const GRADE_FS = `uniform sampler2D map; uniform float lift, gain, sat, vig, warmth, exposure, aspect; varying vec2 vUv;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
vec3 toSRGB(vec3 c){ return mix(c*12.92, 1.055*pow(c, vec3(1.0/2.4))-0.055, step(0.0031308, c)); }
void main(){
  vec3 c = texture2D(map, vUv).rgb * exposure;
  c = toSRGB(aces(c));
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, sat);
  c += vec3(warmth, warmth*0.3, -warmth);
  vec2 p = (vUv - 0.5) * vec2(1.0, 1.0/aspect);
  float d = length(p) / length(vec2(0.5, 0.5/aspect));
  c *= mix(1.0, 1.0 - vig, smoothstep(0.25, 1.0, d));
  c = lift + clamp(c, 0.0, 1.0) * gain;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

export const RenderLoop: React.FC<{
  frame: number;
  keys: CamKey[];
  kicks: number[];
  look: Look;
  blur: boolean; // false for fast previews
}> = ({ frame, keys, kicks, look, blur }) => {
  const { gl, scene, camera, size } = useThree();
  const cam = camera as THREE.PerspectiveCamera;

  const rig = useMemo(() => {
    const w = size.width, h = size.height;
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
    const composer = new EffectComposer(gl, rt);
    composer.renderToScreen = false;
    composer.addPass(new RenderPass(scene, cam));
    const bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), look.bloom, 0.55, 2.8);
    composer.addPass(bloom);
    const accum = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const copyMat = new THREE.ShaderMaterial({ uniforms: { map: { value: null }, weight: { value: 1 } }, vertexShader: QUAD_VS, fragmentShader: COPY_FS, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true });
    const gradeMat = new THREE.ShaderMaterial({
      uniforms: { map: { value: accum.texture }, lift: { value: 0 }, gain: { value: 1 }, sat: { value: 1 }, vig: { value: 0 }, warmth: { value: 0 }, exposure: { value: 1 }, aspect: { value: w / h } },
      vertexShader: QUAD_VS, fragmentShader: GRADE_FS, depthTest: false, depthWrite: false,
    });
    const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const copyScene = new THREE.Scene(); copyScene.add(new THREE.Mesh(quadGeo, copyMat));
    const gradeScene = new THREE.Scene(); gradeScene.add(new THREE.Mesh(quadGeo, gradeMat));
    return { composer, bloom, accum, copyMat, gradeMat, copyScene, gradeScene, qCam };
  }, [gl, scene, cam, size.width, size.height]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => { rig.composer.dispose(); rig.accum.dispose(); }, [rig]);

  useFrame(() => {
    const speed = camSpeed(keys, frame);
    const n = blur && !trackingAt(keys, frame) ? (speed < 0.01 ? 1 : Math.min(10, Math.max(3, Math.ceil(speed * 60)))) : 1;
    gl.autoClear = false;
    rig.bloom.strength = look.bloom;
    for (let s = 0; s < n; s++) {
      const sub = n === 1 ? 0 : (s / (n - 1) - 0.5) * 0.5; // 180° shutter
      const p = cameraAt(keys, frame + sub);
      const [kx, ky, kr] = kickAt(kicks, frame);
      cam.position.set(p.pos[0] + kx, p.pos[1] + ky, p.pos[2]);
      cam.up.set(0, 1, 0);
      cam.lookAt(p.look[0], p.look[1], p.look[2]);
      cam.rotateZ(((p.roll + kr * 10) * Math.PI) / 180);
      if (cam.fov !== p.fov) { cam.fov = p.fov; cam.updateProjectionMatrix(); }
      scene.traverse((o) => { if (o.userData.billboard) { o.rotation.y = Math.atan2(cam.position.x - o.getWorldPosition(tmp).x, cam.position.z - tmp.z); } });
      rig.composer.render();
      rig.copyMat.uniforms.map.value = rig.composer.readBuffer.texture;
      rig.copyMat.uniforms.weight.value = 1 / n;
      gl.setRenderTarget(rig.accum);
      if (s === 0) { gl.setClearColor(0x000000, 1); gl.clear(); }
      gl.render(rig.copyScene, rig.qCam);
    }
    const u = rig.gradeMat.uniforms;
    u.lift.value = look.lift; u.gain.value = look.gain; u.sat.value = look.saturation; u.vig.value = look.vignette;
    u.warmth.value = look.warmth; u.exposure.value = look.exposure;
    gl.setRenderTarget(null);
    gl.clear();
    gl.render(rig.gradeScene, rig.qCam);
  }, 1);
  return null;
};
const tmp = new THREE.Vector3();
