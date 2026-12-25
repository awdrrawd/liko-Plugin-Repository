// ==UserScript==
// @name           Liko - Plugin Collection Manager-Loader
// @name:zh        Liko的插件管理器-Loader
// @namespace      https://github.com/awdrrawd/liko-Plugin-Repository
// @version        1.5.3
// @description    Liko's Plugin Collection Manager
// @author         Likolisu
// @match          https://*.bondageprojects.elementfx.com/R*/*
// @match          https://*.bondage-europe.com/R*/*
// @match          https://*.bondageeurope.com/R*/*
// @match          https://*.bondageprojects.com/R*/*
// @match          https://*.bondage-asia.com/club/R*
// @exclude        *://*/changelog.html*
// @grant          none
// @icon           https://cdn.jsdelivr.net/gh/awdrrawd/liko-Plugin-Repository@main/Images/PCM_ICON.png
// @updateURL      https://awdrrawd.github.io/liko-Plugin-Repository/PCM_Loader.user.js
// @downloadURL    https://awdrrawd.github.io/liko-Plugin-Repository/PCM_Loader.user.js
// @supportURL     https://github.com/awdrrawd/liko-Plugin-Repository/issues
// @run-at         document-end
// @homepageURL    https://github.com/awdrrawd/liko-Plugin-Repository
// ==/UserScript==

// AUTO-GENERATED from src/pcm/loader/loader-entry.js by scripts/build-pcm.mjs. Do not edit directly.
(() => {
  // src/pcm/config.js
  var NETWORK_TIMEOUT_MS = 3e4;
  function getRepositoryBases(global = window) {
    if (global.LikoDevBase) {
      return {
        plugins: [global.LikoDevBase],
        root: [new URL("../", global.LikoDevBase).href]
      };
    }
    return {
      plugins: [
        "https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/",
        "https://cdn.jsdelivr.net/gh/awdrrawd/liko-Plugin-Repository@main/Plugins/",
        "https://raw.githubusercontent.com/awdrrawd/liko-Plugin-Repository/main/Plugins/"
      ],
      root: [
        "https://awdrrawd.github.io/liko-Plugin-Repository/",
        "https://raw.githubusercontent.com/awdrrawd/liko-Plugin-Repository/main/",
        "https://cdn.jsdelivr.net/gh/awdrrawd/liko-Plugin-Repository@main/"
      ]
    };
  }
  var SETTINGS_KEY = "BC_PluginManager_Settings";
  var EARLY_BOOT = Object.freeze([
    Object.freeze({
      id: "Liko-LCE",
      name: "Liko的俱樂部擴充(測試)",
      en_name: "Liko's Club Expansion(test)",
      url: "https://awdrrawd.github.io/BC-LCE/assets/main.js",
      type: "mod"
    })
  ]);
  function isEarlyBootEnabled(settings, id) {
    const saved = settings[id];
    return saved !== void 0 && saved !== false && saved !== "off" && saved !== 0;
  }

  // src/pcm/net/download-queue.js
  var DownloadQueue = class {
    constructor(limit = 3) {
      this.limit = limit;
      this.active = 0;
      this.waiting = [];
    }
    run(task, signal) {
      return new Promise((resolve, reject) => {
        const job = { task, resolve, reject, signal };
        const cancel = () => {
          const index = this.waiting.indexOf(job);
          if (index >= 0) this.waiting.splice(index, 1);
          reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
        };
        job.detach = () => signal?.removeEventListener("abort", cancel);
        if (signal?.aborted) {
          cancel();
          return;
        }
        signal?.addEventListener("abort", cancel, { once: true });
        this.waiting.push(job);
        this.drain();
      });
    }
    drain() {
      while (this.active < this.limit && this.waiting.length) {
        const job = this.waiting.shift();
        job.detach();
        this.active++;
        Promise.resolve().then(job.task).then(job.resolve, job.reject).finally(() => {
          this.active--;
          this.drain();
        });
      }
    }
  };
  var downloads = new DownloadQueue(3);

  // src/pcm/net/network.js
  var NetworkTimeoutError = class extends Error {
    constructor(url, timeoutMs) {
      super(`Timeout after ${timeoutMs}ms: ${url}`);
      this.name = "NetworkTimeoutError";
      this.url = url;
      this.timeoutMs = timeoutMs;
    }
  };
  function fetchText(url, options = {}, timeoutMs = NETWORK_TIMEOUT_MS) {
    return downloads.run(() => receiveText(url, options, timeoutMs), options.signal);
  }
  async function receiveText(url, options, timeoutMs) {
    const controller = new AbortController();
    let timer, timeoutError, reader;
    const arm = (delay, stage) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        timeoutError = new NetworkTimeoutError(url, delay);
        timeoutError.message = `No download progress (${stage}) for ${delay}ms: ${url}`;
        controller.abort(timeoutError);
      }, delay);
    };
    const abort = () => controller.abort(options.signal.reason);
    options.signal?.addEventListener("abort", abort, { once: true });
    if (options.signal?.aborted) abort();
    arm(Math.max(45e3, timeoutMs), "first byte");
    try {
      const response = await fetch(url, { priority: "low", ...options, signal: controller.signal });
      if (!response.ok) {
        await response.body?.cancel();
        throw new Error(`HTTP ${response.status}`);
      }
      if (!response.body?.getReader) throw new Error("Readable response body unavailable");
      reader = response.body.getReader();
      const decoder = new TextDecoder();
      const parts = [];
      for (; ; ) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value.byteLength) {
          arm(timeoutMs, "body");
          parts.push(decoder.decode(value, { stream: true }));
        }
      }
      parts.push(decoder.decode());
      const text = parts.join("");
      return { response, text, url };
    } catch (error) {
      if (timeoutError) throw timeoutError;
      throw error;
    } finally {
      clearTimeout(timer);
      reader?.releaseLock();
      options.signal?.removeEventListener("abort", abort);
    }
  }
  function isJavaScriptText(text) {
    return typeof text === "string" && text.trim().length > 0 && !text.trimStart().startsWith("<");
  }

  // src/pcm/page-policy.js
  function isChangelogPage(location) {
    let pathname = location?.pathname;
    if (typeof pathname !== "string") {
      try {
        pathname = new URL(location?.href).pathname;
      } catch {
        return false;
      }
    }
    return /\/changelog\.html$/i.test(pathname);
  }

  // src/pcm/loader/loader.js
  var PATH = "dist/pcm/PCM.js";
  function sourceUrls(localBase) {
    if (localBase) return [new URL(`${PATH}?t=${Date.now()}`, localBase).href];
    return getRepositoryBases({}).root.map((base) => base + PATH);
  }
  function validateCode(code) {
    if (!isJavaScriptText(code)) throw new Error("Received HTML or empty JavaScript");
    if (!code.includes("__PCMStartup__")) throw new Error("PCM release lacks startup handshake");
  }
  async function importCode(code) {
    const url = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
    try {
      await import(url);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  async function waitForStartup(global) {
    const startup = global.Liko.__PCMStartup__;
    if (!startup?.promise) throw new Error("PCM startup handshake missing");
    await startup.promise;
    if (startup.status !== "ready" || !global.Liko.PCM || !global.Liko.PCMApi) {
      throw new Error("PCM initialization did not complete");
    }
  }
  function startEarlyPlugins(global, preload) {
    const warn = (error) => console.warn("[PCM] ⚠️ 提前載入插件失敗：", error);
    try {
      const settings = JSON.parse(global.localStorage.getItem(SETTINGS_KEY) || "{}") || {};
      for (const { id, url } of EARLY_BOOT) {
        if (isEarlyBootEnabled(settings, id)) preload(url).catch(warn);
      }
    } catch (error) {
      warn(error);
    }
  }
  function startLoader({
    localBase = null,
    global = window,
    download = fetchText,
    executeModule = importCode,
    preload = (url) => import(url)
  } = {}) {
    if (isChangelogPage(global.location)) return Promise.resolve();
    global.Liko ??= {};
    const previous = global.Liko.__PCMLoader__;
    if (previous?.promise) return previous.promise;
    const loader = { promise: null };
    global.Liko.__PCMLoader__ = loader;
    loader.promise = Promise.resolve().then(async () => {
      if (localBase) global.LikoDevBase = new URL("Plugins/", localBase).href;
      const errors = [];
      if (global.Liko.__PCMStartup__?.status === "starting" || global.Liko.__PCMStartup__?.status === "ready") {
        try {
          await waitForStartup(global);
          return { format: "existing" };
        } catch (error) {
          errors.push(error);
        }
      }
      if (global.Liko.PCM) return { format: "existing" };
      startEarlyPlugins(global, preload);
      for (const url of sourceUrls(localBase)) {
        try {
          const { text: code } = await download(url, { cache: "no-cache" });
          validateCode(code);
          const before = global.Liko.__PCMStartup__;
          await executeModule(code);
          if (global.Liko.__PCMStartup__ === before) throw new Error("PCM did not create a startup handshake");
          await waitForStartup(global);
          console.log(`[PCM] ✅ ${localBase ? "Local " : ""}PCM started`);
          return { format: "module", url };
        } catch (error) {
          errors.push(error);
          console.warn(`[PCM] ⚠️ ${url}:`, error);
        }
      }
      throw new AggregateError(errors, "PCM 載入失敗，請重新整理遊戲後再試");
    }).catch((error) => {
      if (global.Liko.__PCMLoader__ === loader) delete global.Liko.__PCMLoader__;
      throw error;
    });
    loader.promise.catch((error) => console.error("[PCM] ❌", error));
    return loader.promise;
  }

  // src/pcm/loader/loader-entry.js
  startLoader();
})();
