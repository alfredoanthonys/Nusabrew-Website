#!/usr/bin/env python3
"""Menambah/menaikkan penanda versi pada tautan aset di semua halaman.

Peramban meng-cache berkas dengan agresif, jadi perubahan sering tidak kelihatan
sampai hard-refresh. Menambahkan ?v=N membuat URL-nya berubah, sehingga peramban
wajib mengambil ulang.

Yang diberi versi:
  * tautan css/*.css dan js/*.js  -> di dalam berkas *.html
  * gambar di assets/             -> di dalam *.html dan js/*.js

Gambar ikut diberi versi karena foto sering ditimpa di tempat: nama berkasnya
tetap, jadi tanpa ?v=N peramban tidak punya alasan untuk mengambilnya lagi dan
tetap menampilkan foto lama.

Pakai: python3 bump-version.py        -> naikkan versi
"""
import re, glob

VER_FILE = '.assetver'
try:
    ver = int(open(VER_FILE).read().strip()) + 1
except Exception:
    ver = 1

# Tautan <link href="css/..."> dan <script src="js/...">, hanya di HTML.
pat_kode = re.compile(r'(href|src)="((?:css|js)/[^"?]+\.(?:css|js))(?:\?v=\d+)?"')
# Jalur gambar di assets/, apa pun tanda kutipnya — dipakai di HTML maupun di
# dalam template string js/*.js, jadi polanya sengaja tidak mengikat kutip.
pat_aset = re.compile(
    r'(assets/[A-Za-z0-9._/-]+\.(?:jpg|jpeg|png|webp|svg|gif))(?:\?v=\d+)?')

total_kode = total_aset = 0
for f in sorted(glob.glob('*.html')) + sorted(glob.glob('js/*.js')):
    s = awal = open(f, encoding='utf-8').read()
    n_kode = 0
    if f.endswith('.html'):
        s, n_kode = pat_kode.subn(lambda m: f'{m.group(1)}="{m.group(2)}?v={ver}"', s)
    s, n_aset = pat_aset.subn(lambda m: f'{m.group(1)}?v={ver}', s)
    if s != awal:
        open(f, 'w', encoding='utf-8').write(s)
        total_kode += n_kode
        total_aset += n_aset
        print(f'  {f}: {n_kode} tautan kode, {n_aset} gambar -> ?v={ver}')

open(VER_FILE, 'w').write(str(ver))
print(f'\nversi aset sekarang: {ver} '
      f'({total_kode} tautan kode, {total_aset} gambar diperbarui)')
