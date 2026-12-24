import EN from './PCM-i18n.EN.json' with {type: 'json'};
import TW from './PCM-i18n.TW.json' with {type: 'json'};
import CN from './PCM-i18n.CN.json' with {type: 'json'};
import DE from './PCM-i18n.DE.json' with {type: 'json'};
import FR from './PCM-i18n.FR.json' with {type: 'json'};
import RU from './PCM-i18n.RU.json' with {type: 'json'};
import UA from './PCM-i18n.UA.json' with {type: 'json'};

// One JSON file per language (BC_i18n standard format), bundled into the release; no runtime download.
const LOCALES = {EN, TW, CN, DE, FR, RU, UA};
export const PCM_STRINGS = Object.freeze(Object.fromEntries(Object.keys(EN).map(key => [key, Object.fromEntries(
  Object.entries(LOCALES).filter(([, table]) => table[key] != null).map(([language, table]) => [language, table[key]]),
)])));

export function registerPCMTranslations({global = window, lifecycle, attempt = 0} = {}) {
  if (lifecycle?.disposed) return false;
  const engine = global.Liko?.__Sys_i18n__;
  if (typeof engine?.register === 'function') {
    engine.register('PCM', PCM_STRINGS);
    return true;
  }
  if (lifecycle && attempt < 100) {
    lifecycle.timeout(() => registerPCMTranslations({global, lifecycle, attempt: attempt + 1}), 100);
  }
  return false;
}

export function translatePCM(key, vars = {}, language, global = window) {
  const engine = global.Liko?.__Sys_i18n__;
  if (typeof engine?.t === 'function') return engine.t('PCM', key, vars, language);
  const strings = PCM_STRINGS[key];
  const text = strings?.[language || getLanguage(global)] ?? strings?.EN ?? key;
  return text.replace(/\{(\w+)\}/g, (match, name) => vars[name] == null ? match : String(vars[name]));
}

function getLanguage(global = window) {
  return global.Liko?.__Sys_i18n__?.detectLang?.() ?? 'EN';
}
