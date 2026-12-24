import { appendFile, cp, mkdir } from 'node:fs/promises';

const api = URL.parse(process.env.FLIPPLAY_API_BASE_URL?.trim() ?? '');
if (api?.protocol !== 'https:' || api.pathname.replace(/\/$/, '') !== '/api' ||
    api.username || api.password || api.search || api.hash) {
  throw new Error('Set FLIPPLAY_API_BASE_URL ke URL HTTPS backend yang diakhiri /api.');
}

const source = new URL('./', import.meta.url);
const output = new URL('dist/', source);
await mkdir(output, { recursive: true });
for (const asset of ['index.html', 'favorites.html', 'login.html', 'register.html', 'creator.html', 'css', 'js']) {
  await cp(new URL(asset, source), new URL(asset, output), { recursive: true });
}
await appendFile(new URL('js/config.js', output),
  `\nwindow.FLIPPLAY_CONFIG.API_BASE_URL = ${JSON.stringify(api.origin + '/api')};\n`);
