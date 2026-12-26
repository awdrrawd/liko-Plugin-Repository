# PCM runtime and release pipeline

PCM has one production implementation: `core/core.js` exports `startPCM()`, and
`entry.js` builds it into the single ESM release `dist/pcm/PCM.js`.
Do not edit generated files.

## Source layout

```
src/pcm/
  entry.js              ESM release entry (dist/pcm/PCM.js)
  release.js            canonical PCM and loader version numbers
  config.js             storage keys, timeouts, repository sources, EARLY_BOOT
  page-policy.js        pages PCM must not run on (shared by loader and core)
  userscripts.json      userscript metadata templates and output paths
  core/
    core.js             production application, UI and plugin orchestration
    dependencies.js     required SDK readiness and optional service checks
    lifecycle.js        owned timers, listeners, cleanup and cancellable sleeps
  loader/
    loader.js           common production/local bootstrap
    loader-entry.js     production userscript entry
    loader-local-entry.js  local test userscript entry
  plugins/
    manifest.js         validation shared by the core and the catalog build
    fusam-compat.js     compatibility layer for FUSAM addons
    sources.js          candidate URLs, load type and failure details
  ui/
    balloon.js          floating button: drag, edge docking, saved position, idle dim
    progress.js         login-screen load progress under the balloon
    notification-position.js  keeps notifications from covering the balloon
    modal.js            shared dialog shell
    badge.js            PCM user handshake and character badge
    scroll.js           drag and momentum scrolling
    styles.js           manager stylesheet
  net/
    network.js          streamed downloads with timeouts
    download-queue.js   three-request FIFO limit
  i18n/
    PCM-i18n.<LANG>.json  one dictionary per language (BC_i18n standard format)
    index.js            assembles the languages, registration and engine-less fallback
```

Place new files by responsibility; only `entry.js` and files shared across folders
belong at the top level.

The PCM dictionary is bundled into the release. There is no deployed PCM dictionary
in `Plugins/Translation` and no extra runtime dictionary fetch. Other plugins retain
their own translation files.

The language/flag engine is bundled from `Plugins/expand/BC_i18n.js`, its only source.
Do not copy it into `src/pcm`. After editing it, `npm run build` (or CI on push to
`main`) updates `dist/pcm/PCM.js`. `DependencyLoader` installs the bundled engine only
when the page does not already provide the required APIs.

ModSDK comes from the game: since R128, BC loads `Scripts/lib/bcmodsdk.min.js` in
`index.html`, which registers `window.bcModSdk`. PCM uses that global and fails startup
without it; it does not download or bundle its own copy.
`Plugins/expand/bcmodsdk.js` is not part of PCM. It remains for the ChatTtoB browser test
and for older scripts that still `@require` it.

## URL matching

Loaders and repository plugins use `@match` only, limited to the game directories
(`/R*/BondageClub/*`, and `/club/R*/*` on bondage-asia). Regular-expression `@include`
is not used because not every browser or manager applies it. A new domain or directory
layout needs these patterns updated.

## Startup and fallback

`startPCM` owns `window.Liko.__PCMStartup__`, with a promise and starting/ready/failed
status. `window.Liko.PCM` is assigned after SDK and initial UI readiness.
Independent plugin/account loading remains in the background. Failed starts dispose
owned resources and release SDK registration before another attempt. Early plugin
promises survive retries so an already-started early plugin is not executed twice.

The loader owns only source selection and its own in-flight invocation lock. It
tries the Pages, raw and jsDelivr copies of the module in that order. Neither PCM
nor managed plugin source is stored in `localStorage`; startup removes the old
`pcm_main_cache`, `pcm_plugin_cache` and `pcm_p_*` keys. If every source fails there
is no offline copy to fall back to. Loader versions before 1.5.2 still write
`pcm_main_cache` until the userscript manager updates them.

PCM ESM is self-contained and imported from a temporary Blob URL, revoked after
evaluation. Keep relative imports bundled and avoid `import.meta.url` asset paths.

Plugins in `EARLY_BOOT` (`config.js`) that are enabled on the local tab are imported
by the loader before PCM downloads. The bundle is requested with `cache: 'no-cache'`,
so an unchanged file costs one revalidation.

A plugin that fails to load is not retried in the same page; the UI asks for a
game refresh.

## Build and verify

Run `npm run build` to build PCM, resolve catalog versions, and generate `Plugins.json`,
`README.md`, `README.en.md` and `index.html` in that order. CI uses this same pipeline and one publishing
workflow. All output paths and userscript metadata come from source files, so
existing generated artifacts are not needed to rebuild.

For PCM-only changes, `npm run build:pcm` generates the bundle and both
loader userscripts. Configure the local URL in `loader/loader-local-entry.js`, then rebuild.
Existing installation URLs are preserved.

Run `npm run test:pcm` for download, startup, dependency, lifecycle, translation,
version-source, plugin-loading, visibility and flag checks. The startup tests run
the actual core against browser/game boundaries;
they do not replace core initialization code. `npm run check:urls` requests every
external plugin URL in `Plugins.json` and needs network access.

## Download policy

Fetch requests wait up to 45 seconds for first body bytes and abort after 30 seconds
without progress. Continuous progress has no total-duration limit. Source attempts
are sequential. Plugin-native script/module requests expose no byte progress and
retain browser completion/error handling; a hung native request can occupy a queue
slot until the browser settles it. Plugin-owned requests are outside PCM's queue.
