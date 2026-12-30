# Retro Voice Modulator (PSG Voice Lab)

A self-contained, browser-based text-to-speech prototype inspired by the General Instrument AY-3-8910 programmable sound generator.

## Run locally

No API key, npm install, or hardware is required. From the repository root:

```sh
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000, enter English text, and click **Speak**.

## Voice modes

- **Robot:** procedural formant speech with digital grit and three-channel mixing.
- **PSG:** experimental speech using three quantized square-wave tones and noise.
- **Natural:** browser/device text-to-speech, where supported.

Adjust pitch, speed, grit, noise, and the channel mixer. The synthesized modes support 16 kHz mono WAV export. The natural mode uses the native speech API and cannot export WAV.

## Project layout

- `dist/index.html`, `dist/style.css`: responsive interface
- `dist/engine.js`: phoneme-to-waveform engine, AY-inspired synthesis, and letter-to-sound fallback
- `dist/app.js`: Web Audio playback, waveform visualization, UI and WAV export
- `dist/lexicon.json`, `dist/lts.json`: local English pronunciation assets derived from CMU Flite
- `generate_lexicon.py`: optional asset-generation script using the Linux Flite shared libraries

The compiled pronunciation assets are already included. To regenerate them on a compatible Debian-based Linux system with Flite installed, run `python3 generate_lexicon.py` from the repository root.

## Notes

This is a prototype, not a cycle-accurate AY-3-8910 emulator. Speech intelligibility varies with pronunciation and mixer settings. All custom processing runs locally in the browser.

The reference datasheet is available at https://map.grauw.nl/resources/sound/generalinstrument_ay-3-8910.pdf.

## Licensing

Original project code is MIT-licensed under the repository's existing LICENSE. CMU Flite pronunciation assets retain their third-party licensing notices in `dist/FLITE-LICENSE.txt`.
