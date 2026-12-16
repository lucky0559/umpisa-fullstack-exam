import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../apps/api/package.json', import.meta.url));
const { generateVAPIDKeys } = require('web-push');
const envFile = new URL('../apps/api/.env', import.meta.url);
const example = new URL('../apps/api/.env.example', import.meta.url);
let contents = readFileSync(existsSync(envFile) ? envFile : example, 'utf8');
const names = ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY'];
const patterns = names.map((name) => new RegExp(`^${name}=(.*)$`, 'm'));
const configured = patterns.map((pattern) => !!contents.match(pattern)?.[1].trim());

if (configured.every(Boolean)) {
  console.log('VAPID keys already configured in apps/api/.env');
} else if (configured.some(Boolean)) {
  console.error('Set both VAPID keys or clear both before generating a new pair.');
  process.exitCode = 1;
} else {
  const { publicKey, privateKey } = generateVAPIDKeys();
  for (const [index, key] of [publicKey, privateKey].entries()) {
    const line = `${names[index]}=${key}`;
    contents = patterns[index].test(contents)
      ? contents.replace(patterns[index], line)
      : `${contents.trimEnd()}\n${line}\n`;
  }
  writeFileSync(envFile, contents, { mode: 0o600 });
  console.log('Wrote VAPID keys to apps/api/.env');
}
