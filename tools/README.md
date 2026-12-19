# tools

- `words.py fake script.txt words.json [--wpm 230]`: placeholder timings so you can block shots before recording.
- `words.py align script.txt voice.wav words.json`: real timings (needs `pip install faster-whisper`).

Word count and runtime for a script draft:
```bash
python3 -c "import sys;n=len(open(sys.argv[1]).read().split());print(n,'words ≈',round(n/230*60,1),'s at 230 wpm')" script.txt
```
