#!/usr/bin/env python3
"""SUDAH TIDAK DIPAKAI — situsnya sekarang disajikan server aplikasi.

Sejak backend-nya ada, Express di `server/` menyajikan API *dan* seluruh berkas
situs dari satu asal yang sama. Jalankan itu:

    cd server && npm run dev        # http://localhost:3000

Membuka situs lewat server statis ini sekarang menghasilkan halaman kosong:
setiap halaman mengambil katalog dan keadaan akunnya dari /api/bootstrap, dan
di sini rute itu tidak ada. Berkasnya disimpan supaya jejaknya terbaca, bukan
untuk dijalankan.

--------------------------------------------------------------------------
Catatan asli:

Server statis untuk pengembangan, tanpa cache.

`python3 -m http.server` tidak mengirim header Cache-Control sama sekali, jadi
peramban menebak sendiri berapa lama berkas boleh disimpan. Akibatnya halaman
HTML dan gambar di assets/ sering tetap versi lama setelah diubah — termasuk
foto yang ditimpa di tempat, karena URL-nya tidak berubah dan bump-version.py
hanya menyentuh tautan css/js di dalam HTML.

Server ini mengirim `Cache-Control: no-store` untuk semua berkas, jadi refresh
biasa selalu mengambil versi terbaru.

Pakai: python3 serve.py [port]     (bawaan: 8000)
"""
import sys
from functools import partial

print(
    'serve.py sudah tidak dipakai: situs ini butuh API-nya.\n'
    'Jalankan `cd server && npm run dev`, lalu buka http://localhost:3000/',
    file=sys.stderr,
)
raise SystemExit(1)

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        self.send_header('Expires', '0')
        super().end_headers()

    def log_message(self, fmt, *args):
        pass  # Tidak perlu satu baris log untuk setiap gambar.


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print(f'NusaBrew berjalan di http://localhost:{port}/  (Ctrl+C untuk berhenti)')
    ThreadingHTTPServer(('127.0.0.1', port), partial(NoCacheHandler, directory='.')).serve_forever()
