// @ts-nocheck
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = fileURLToPath(new URL('..', import.meta.url));
const data = join(app, 'public', 'data');
const tts = join(app, 'public', 'tts');
let bad = 0;

for (const lang of ['ja', 'ko']) {
  const manifest = JSON.parse(readFileSync(join(data, `${lang}-tts-manifest.json`), 'utf8'));
  const missing = Object.entries(manifest).filter(([, file]) =>
    !existsSync(join(tts, file)) || statSync(join(tts, file)).size < 500);
  console.log(`${lang}: ${Object.keys(manifest).length - missing.length}/${Object.keys(manifest).length}`);
  if (missing.length) {
    bad += missing.length;
    console.log(missing.slice(0, 5));
  }
}
process.exit(bad ? 1 : 0);
