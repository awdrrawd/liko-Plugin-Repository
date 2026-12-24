# PCM runtime and release pipeline

PCM has one production implementation: `compat/core.js` exports `startPCM()`, and
`entry.js` builds it into the single ESM release `dist/pcm/PCM.js`.
Do not edit generated files.

## Source ownership

- `release.js`: canonical PCM and loader version numbers.
- `userscripts.json`: userscript metadata templates and output paths.
- `compat/core.js`: production application, UI and plugin orchestration.
- `dependencies.js`: required SDK readiness and optional service capability checks.
- `lifecycle.js`: owned timers, listeners, cleanup and cancellable sleeps.
- `manifest.js`: validation shared by the production core and catalog build.
- `network.js` / `download-queue.js`: streamed downloads and the three-request FIFO limit.
- `config.js`: storage keys, timeouts and repository source policies.
- `i18n/PCM-i18n.js`: the only PCM dictionary, including English and all translations.
- `i18n/index.js`: registration and fallback when the translation engine is unavailable.
- `loader.js`: the common production/local bootstrap.

The PCM dictionary is bundled into the release. There is no deployed PCM dictionary
in `Plugins/Translation` and no extra runtime dictionary fetch. Other plugins retain
their own translation files. `BC_i18n.js` remains the shared external language/flag
engine, with capabilities checked by `DependencyLoader` before the core initializes.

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
is no offline copy to fall back to. Loader versions before 1.6.0 still write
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
`README.md` and `index.html` in that order. CI uses this same pipeline and one publishing
workflow. All output paths and userscript metadata come from source files, so
existing generated artifacts are not needed to rebuild.

For PCM-only changes, `npm run build:pcm` generates the bundle and both
loader userscripts. Configure the local URL in `loader-local-entry.js`, then rebuild.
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
