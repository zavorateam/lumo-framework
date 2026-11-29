# Timeline — ZTMF port audit

## Source and data

The port is derived from the `zavorateam/wwii-timeline` source repository. Source files and original repository remain unchanged.

Embedded data snapshots:
- `timeline-data.json` — 37 records;
- `timeline-data-fiction.json` — 8 records;
- `timeline-data-documentary.json` — 8 records.

## Ported behavior

- four lanes by origin and film/series classification;
- year, month, week and day time scales;
- zoom slider, wheel zoom, Shift+wheel horizontal scrolling and pointer drag panning;
- overlapping event clusters with an expanded event list;
- event detail modal, metadata, preview, external history and video links;
- Russian/English interface and persistent dark/light theme;
- fiction, documentary and all-events datasets;
- add, duplicate, delete and edit event records;
- JSON import/export and local dataset storage;
- W-key snowfall easter egg and original narrow-screen warning.

## Security and lifecycle

- datasets are schema-filtered, capped at 10,000 records and field-length bounded;
- preview and outbound links accept only HTTP(S), reject URL credentials and use `noopener noreferrer` in new tabs;
- record text is inserted only with `textContent`; dynamic event data is never parsed as HTML;
- JSON import is capped at 20 MiB;
- localStorage failures are contained;
- listeners are AbortController-owned, ResizeObserver is disconnected and generated object URLs are revoked on teardown.

## Known differences

- XLS/XLSX import from the original application is not included; JSON import/export is available.
- The animated card hover/fish-eye interactions were simplified. The original fish-eye scale function returned a constant 0.9.
- Dates outside 1938–1946 are clamped to the end of the timeline, matching the original mapping. The source data contains one 2026 record.
- Video destinations open as validated external links instead of embedding arbitrary media players.
- Browser visual testing, keyboard/focus review and source-UI comparison remain outstanding.
