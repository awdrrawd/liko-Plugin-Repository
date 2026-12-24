export const NETWORK_TIMEOUT_MS = 30_000;

export function getRepositoryBases(global = window) {
  if (global.LikoDevBase) {
    return {
      plugins: [global.LikoDevBase],
      root: [new URL('../', global.LikoDevBase).href],
    };
  }
  return {
    plugins: [
      'https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/',
      'https://cdn.jsdelivr.net/gh/awdrrawd/liko-Plugin-Repository@main/Plugins/',
      'https://raw.githubusercontent.com/awdrrawd/liko-Plugin-Repository/main/Plugins/',
    ],
    root: [
      'https://awdrrawd.github.io/liko-Plugin-Repository/',
      'https://raw.githubusercontent.com/awdrrawd/liko-Plugin-Repository/main/',
      'https://cdn.jsdelivr.net/gh/awdrrawd/liko-Plugin-Repository@main/',
    ],
  };
}

export function getPluginListUrls(global = window) {
  const {root} = getRepositoryBases(global);
  const timestamp = Date.now();
  return root.map((base, index) => `${base}Plugins.json${index === 0 ? `?timestamp=${timestamp}` : ''}`);
}

export const SETTINGS_KEY = 'BC_PluginManager_Settings';

// Plugins whose UI must be ready before login. The loader starts them while PCM is
// still downloading; PCM later imports the same URL, which the browser evaluates once.
// Keep url and names in step with manifest.json (checked by a test).
export const EARLY_BOOT = Object.freeze([
  Object.freeze({
    id: 'Liko-LCE',
    name: 'Liko的俱樂部擴充(測試)',
    en_name: "Liko's Club Expansion(test)",
    url: 'https://awdrrawd.github.io/BC-LCE/assets/main.js',
    type: 'mod',
  }),
]);

// Same default as the plugin list: unset, false, 'off' and 0 all mean disabled.
export function isEarlyBootEnabled(settings, id) {
  const saved = settings[id];
  return saved !== undefined && saved !== false && saved !== 'off' && saved !== 0;
}
