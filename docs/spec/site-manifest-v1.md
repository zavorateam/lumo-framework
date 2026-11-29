# ZTMF Site Manifest 1.0

A multi-route site is declared in a separate `.ztmf` manifest. The route manifest is
not a MOLT program and does not change the page-level ZTMF 1.0 grammar.

```ztmf
<!DOCTYPE ztmf-site 1.0>
site {
  meta {
    title = "Example site"
    lang = "en"
    base = "/"
  }
  routes {
    route "/" from "./pages/home.ztmf"
    route "/about/" from "./pages/about.ztmf"
  }
  navigation {
    item "Home" to "/"
    item "About" to "/about/"
  }
}
```

## Validation rules

- The doctype is exact and versioned.
- Routes are absolute site paths; nested routes are canonicalized with a trailing slash.
- Each route points to a project-relative `.ztmf` page source.
- Route sources and page assets must resolve inside the project root after symlink resolution.
- Duplicate routes, malformed paths, undeclared navigation targets, duplicate navigation targets,
  unsupported metadata and unknown declarations are hard errors.
- The current implementation supports deployment at `/`; custom base paths are rejected.
- Navigation is emitted as ordinary links. Browsers can navigate without JavaScript; this version
  does not claim SPA route replacement or state persistence between route loads.

## Build output

`lumo site build site.ztmf --out dist` emits one static directory per declared route,
plus `_lumo/site-manifest.json`. Every route contains its own page manifest, actions and
browser runtime. This favors static-host compatibility and independent deep links. State is
per-route and is reinitialized on full-document navigation.
