// Copies each app's .env.example to .env when .env does not exist yet.
import { copyFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

for (const app of ['apps/api', 'apps/web']) {
  const example = join(root, app, '.env.example');
  const target = join(root, app, '.env');
  if (!existsSync(example)) {
    console.log(`skip ${app}: no .env.example yet`);
  } else if (existsSync(target)) {
    console.log(`keep ${app}/.env (already exists)`);
  } else {
    copyFileSync(example, target);
    console.log(`created ${app}/.env from .env.example`);
  }
}
