import { Config } from "@remotion/cli/config";
// WebGL: "angle" uses the GPU on your PC; use "swangle" on machines without one.
Config.setChromiumOpenGlRenderer("angle");
Config.setConcurrency(1); // three.js scenes are heavy; raise if you have VRAM to spare
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(92);
