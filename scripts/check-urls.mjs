// Every external plugin URL in the built catalog must answer 200.
// Files of this repository are skipped: validate-repository.mjs checks them on disk,
// and a file added by a pull request is not published yet.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {repositoryFile} from './lib/plugin-versions.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const {plugins} = JSON.parse(readFileSync(new URL('../Plugins.json', import.meta.url), 'utf8'));
const urls = [...new Set(plugins.flatMap(p => [p.url, p.altUrl, p.mirrorUrl, p.altMirrorUrl]))]
  .filter(url => url && !repositoryFile(url, root));

async function check(url, attempts = 3) {
  let reason;
  for (let i = 0; i < attempts; i++) {
    try {
      const response = await fetch(url, {signal: AbortSignal.timeout(30_000)});
      await response.body?.cancel();
      if (response.status === 200) return null;
      reason = `HTTP ${response.status}`;
    } catch (error) { reason = error.message; }
  }
  return `${url}: ${reason}`;
}

const failures = (await Promise.all(urls.map(url => check(url)))).filter(Boolean);
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else console.log(`${urls.length} external plugin URLs respond with 200.`);
