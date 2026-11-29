# Kaleidoskopus 2 — ZTMF port audit

## Rewrite

The legacy page used Tailwind CDN, PixiJS 7.3.2 and FileSaver.js 2.0.5, plus an injected obfuscated script that queried a Google-hosted material icon name list. This port removes those runtime dependencies and implements the visualization with native Canvas 2D and the Web Audio API.

## Retained interactions

- local audio file selection and playback/pause;
- audio spectrum analysis drives the geometry;
- adjustable palette, rotation speed and radial symmetry;
- settings sidebar;
- PNG snapshot export through Canvas `toBlob`;
- optional weather palette adaptation after explicit geolocation consent;
- animation suspension for hidden tabs and teardown on component unmount.

## Security and privacy changes

- no remote JavaScript or CSS CDN dependencies;
- no injected obfuscated icon-checker script;
- audio files remain local; no upload or persistence;
- file type and 100 MiB size cap;
- geolocation is requested only after the user activates the weather control;
- weather requests use HTTPS Open-Meteo and are tied to the component AbortSignal;
- file object URLs, audio graph, listeners, resize observer and animation frames are cleaned up.

## Visual difference

The old PixiJS shader/mesh renderer is replaced by a native Canvas 2D symmetric isometric geometry renderer. This preserves the audio-reactive kaleidoscopic interaction and controls but is not pixel-identical to the PixiJS shader output. WebGL-specific shader effects were not copied.

## Verification still required

Browser-level audio device tests, cross-browser AudioContext behavior, visual comparison, performance profiling on mobile GPUs and geolocation denial flows remain to be tested.
