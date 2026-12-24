import {getRepositoryBases} from '../config.js';
import {fetchFirstText, isJavaScriptText} from '../net/network.js';

const SERVICE_LOADS_KEY = '__PCMServiceLoads__';

// Bundled from the canonical engine on every build, so there is no second copy to sync.
// esbuild inlines this import and runs the engine only when it is actually called.
const installBundledI18n = () => import('../../../Plugins/expand/BC_i18n.js');

export class DependencyLoader {
  constructor({global = window, documentRef = document, installI18n = installBundledI18n} = {}) {
    this.global = global;
    this.document = documentRef;
    this.installI18n = installI18n;
    this.loads = global[SERVICE_LOADS_KEY] ??= new Map();
  }

  // Services are downloaded from relativePath unless they supply a bundled install().
  ensure({name, relativePath, ready, install = () => this.load(relativePath)}) {
    if (ready()) return Promise.resolve(true);
    if (this.loads.has(name)) return this.loads.get(name);
    const promise = install()
      .then(() => {
        if (!ready()) throw new Error(`${name} loaded without exposing its expected API`);
        return true;
      })
      .catch(error => {
        console.warn(`[PCM] Dependency failed: ${name}`, error);
        throw error;
      })
      .finally(() => {
        // Share only in-flight requests. A settled promise must not hide a
        // service that was subsequently removed or gained new API requirements.
        if (this.loads.get(name) === promise) this.loads.delete(name);
      });
    this.loads.set(name, promise);
    return promise;
  }

  async load(relativePath) {
    const bases = getRepositoryBases(this.global).plugins;
    const result = await fetchFirstText(bases.map(base => base + relativePath), {cache: 'no-store'}, isJavaScriptText);
    const script = this.document.createElement('script');
    script.dataset.pcmDependency = relativePath;
    script.textContent = `${result.text}\n//# sourceURL=${result.url}`;
    this.document.head.appendChild(script);
    return result.url;
  }

  async ensureCore() {
    // SDK readiness is required; optional services may use built-in UI fallbacks.
    // The game loads ModSDK itself (Scripts/lib/bcmodsdk.min.js), so PCM neither
    // downloads nor bundles a second copy that could conflict with the game's version.
    if (!this.global.bcModSdk?.registerMod) throw new Error('Game ModSDK (window.bcModSdk) is unavailable');
    await this.ensure({
      name: 'i18n',
      install: this.installI18n,
      ready: () => {
        const liko = this.global.Liko;
        return typeof liko?.__Sys_i18n__?.ensure === 'function'
          && typeof liko?.__Sys_L10N__?.localize === 'function'
          && typeof liko?.__Sys_Flags__?.ensure === 'function'
          && typeof liko?.__Sys_Flags__?.renderLabel === 'function';
      },
    }).catch(() => {});

    const optional = [
      ['toast', 'expand/BC_toast_system.user.js', () => Boolean(this.global.Liko?.__Sys_Toast__)],
      ['color', 'expand/BC_ThemeColorCheck.js', () => Boolean(this.global.Liko?.__Sys_ColorAPI__)],
      ['chat-buttons', 'expand/BC_ChatRoomButtons.js', () => Boolean(this.global.Liko?.__Sys_ChatRoomButtons__)],
    ];
    for (const [name, relativePath, ready] of optional) {
      await this.ensure({name, relativePath, ready}).catch(() => {});
    }
  }
}
