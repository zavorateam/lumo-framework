# Timeline Editor — ZTMF port audit

## Ported behavior

- Russian/English UI and dark/light theme;
- record selection, create, duplicate, delete and editing;
- JSON import/export and record validation;
- GitHub Gist load/save with Gist ID validation;
- component-scoped Shadow DOM and explicit teardown.

## Security changes

- GitHub PAT is never persisted. The module does not read localStorage token entries; it holds the token only in memory and clears it on teardown or authentication failure.
- Gist IDs are restricted to 32 hexadecimal characters before any network request.
- Preview URLs are parsed and restricted to HTTPS or same-origin relative URLs; URL credentials are rejected.
- Dynamic card UI uses DOM APIs and textContent rather than interpolating record data into innerHTML.
- Imports are capped at 20 MiB and 10,000 records; imported text fields are bounded.
- Timers, animation frames, FileReaders, requests and object URLs are owned by the component and released on teardown.

## Known limitation

The legacy page fetched SheetJS 0.18.5 from jsDelivr without Subresource Integrity. This port does not repeat that unverified remote load. JSON import/export works. XLS/XLSX import remains unavailable until an audited, locally vendored SheetJS bundle is included under this component's vendor directory.

Browser tests are still required for mount/unmount, pending request cancellation, hostile JSON and preview URLs, zero PAT persistence, responsive Shadow DOM layout, and XLSX import after dependency vendoring.
