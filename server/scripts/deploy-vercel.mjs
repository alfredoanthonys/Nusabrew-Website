/* Deploy ke Vercel dari Mac ini: `npm run deploy`.

   Di Vercel, Express tidak menyajikan berkas statis — CDN-nya yang menyajikan
   isi server/public. Berkas situs ada di folder induk, jadi sebelum diunggah
   semuanya disalin ke public/ (folder itu di-gitignore, isinya selalu salinan).

   Yang disalin cuma yang dipakai situs: *.html, css, js, data, dan assets
   tanpa assets/arsip (foto lama yang tidak ditautkan dari mana pun).

   Versi aset (.assetver) ikut dikirim sebagai VERSI_ASET, karena berkas itu
   tidak ada di dalam fungsi; config.ts membacanya untuk jalur gambar dari
   basis data. */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SERVER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const AKAR = path.resolve(SERVER, '..');
const PUBLIC = path.join(SERVER, 'public');

fs.rmSync(PUBLIC, { recursive: true, force: true });
fs.mkdirSync(PUBLIC);

for (const nama of fs.readdirSync(AKAR)) {
  if (nama.endsWith('.html')) fs.copyFileSync(path.join(AKAR, nama), path.join(PUBLIC, nama));
}
for (const dir of ['css', 'js', 'data', 'assets']) {
  fs.cpSync(path.join(AKAR, dir), path.join(PUBLIC, dir), {
    recursive: true,
    filter: (src) => !src.startsWith(path.join(AKAR, 'assets', 'arsip')),
  });
}
console.log('Situs disalin ke server/public.');

if (process.argv.includes('--salin-saja')) process.exit(0);

const versi = fs.readFileSync(path.join(AKAR, '.assetver'), 'utf8').trim();
execFileSync('vercel', ['deploy', '--prod', '--yes', '-e', `VERSI_ASET=${versi}`], {
  cwd: SERVER,
  stdio: 'inherit',
});
