# NusaBrew

Marketplace yang menghubungkan konsumen langsung dengan petani kopi dan teh
lokal Indonesia. Proyek akademik dengan aplikasi lengkap: front-end vanilla
tanpa langkah build, dan backend TypeScript + Express + PostgreSQL.
Pembayarannya tetap simulasi — tidak ada uang sungguhan yang berpindah — tapi
akun, keranjang, pesanan, alamat, dan ulasan semuanya tersimpan di basis data
sungguhan.

## Menjalankan

```bash
cd server
npm install
cp .env.example .env      # lalu isi DATABASE_URL, DIRECT_URL, SESSION_SECRET
npm run db:reset          # membuat tabel dan mengisi data demo
npm run dev               # http://localhost:3000
```

**Basis datanya lokal**: PostgreSQL 17 lewat [Postgres.app](https://postgresapp.com),
port 5432, basis data `nusabrew` (pengguna dan sandinya juga `nusabrew`).
Postgres.app menyala sendiri saat masuk; ikon gajah di bilah menu untuk
menyalakan atau mematikannya. Kalau `npm run dev` mengeluh tidak bisa
menyambung, itu yang pertama diperiksa.

Nilai `.env` untuk basis data lokal — keduanya sama, karena Postgres lokal
tidak memakai pooler:

```
DATABASE_URL="postgresql://nusabrew:nusabrew@localhost:5432/nusabrew"
DIRECT_URL="postgresql://nusabrew:nusabrew@localhost:5432/nusabrew"
```

Satu proses itu menyajikan API **dan** seluruh berkas situs, jadi keduanya
berada di asal yang sama dan cookie sesi bekerja tanpa CORS. `serve.py` sudah
tidak dipakai lagi.

Akun demo: `buyer@nusabrew.id` / `demo1234`, dan `admin@nusabrew.id` /
`admin1234` untuk panel admin di `/admin.html`.

> Membuka `index.html` langsung lewat `file://` tidak lagi berfungsi: halaman
> mengambil katalog dan keadaan akunnya dari `/api/bootstrap`. Header dan
> footer tetap dirender template string, bukan `fetch()` partial.

## Deploy

Dua versi dari repo yang sama:

| Alamat | Isi |
|---|---|
| https://nusabrew-id.vercel.app | Versi lengkap: Express di Vercel (region Singapura, `sin1`) + PostgreSQL di Neon (Singapura). |
| GitHub Pages | Demo statis tanpa server. Akun demo diperiksa di peramban, data tersimpan di localStorage, dan banner di atas halaman menautkan ke versi lengkap. |

Proyek Vercel tersambung ke repo GitHub ini: **setiap push ke `main` otomatis
men-deploy produksi**, dan cabang lain mendapat deploy pratinjau (tanpa
kredensial basis data, jadi API-nya tidak jalan di sana). Cadangan dari Mac ini
(butuh `vercel login` sekali):

```bash
cd server
npm run deploy -- --prod  # unggah repo dari akarnya; tanpa --prod = pratinjau
```

Hal yang berbeda di Vercel:

- Root Directory proyeknya `server`. Build (`server/vercel.json`) menyalin berkas situs ke `server/public` lewat `scripts/deploy-vercel.mjs --salin-saja`, lalu menjalankan `npm run build`.
- Berkas situs disajikan CDN dari `server/public`; `express.static` tidak dipakai di sana. Alamat yang tidak ada mendapat `404.html`.
- Hanya `/api/*` yang sampai ke Express, lewat satu fungsi `server/api/index.js` yang memuat hasil `tsc` di `dist/`.
- Tidak ada node-cron: tugas berkala dijalankan oleh permintaan yang datang, paling sering sekali semenit.
- Foto profil disimpan di tabel `unggahan`, bukan di disk, karena disk Vercel hanya-baca.
- Variabel lingkungan `DATABASE_URL`, `DIRECT_URL`, dan `SESSION_SECRET` diatur di proyek Vercel (`vercel env ls`). Nilai basis datanya ada di `server/.env.neon-backup` (tidak ikut git).

## Menguji

```bash
cd server
npm run dev               # di satu jendela
npm test                  # di jendela lain
```

`test/api.test.js` menguji aturan yang harus dipegang server; `test/halaman.test.js`
memuat tiap halaman situs SUNGGUHAN di jsdom, dengan seluruh berkas js-nya, lalu
memeriksa apakah isinya benar-benar tergambar.

## Setelah mengubah CSS atau JS

Jalankan `python3 bump-version.py`. Skrip itu menaikkan `?v=N` pada tautan
`css/*.css` dan `js/*.js` di seluruh halaman, **dan** pada setiap jalur gambar
`assets/` — baik yang ditulis di HTML maupun di dalam template string `js/*.js`.
Dengan begitu peramban mengambil versi baru, bukan versi lama dari cache.

Gambar ikut diberi versi karena foto sering ditimpa di tempat: nama berkasnya
tetap sama, jadi tanpa `?v=N` peramban tidak punya alasan mengambilnya lagi dan
tetap menampilkan foto lama. Jalankan skrip ini setelah mengganti foto, sama
seperti setelah mengubah CSS atau JS.

## Struktur

```
.
├── index.html              Beranda
├── shop.html               Katalog + pencarian dan filter jenis
├── product.html            Detail produk        (?id=)
├── mitra.html              Gabung jadi mitra petani
├── 404.html                Halaman tidak ditemukan
├── cart.html               Keranjang
├── checkout.html           Checkout
├── order-success.html      Konfirmasi pesanan   (?id=)
├── payment.html            Bayar: QRIS / VA + hitungan mundur  (?id=)
├── order-detail.html       Detail + pelacakan   (?id=)
├── profile.html            Profil pengguna
├── edit.html               Edit profil
├── review.html             Tulis ulasan         (?order= &product=)
├── about.html              Tentang kami
├── login.html              Masuk
├── register.html           Daftar
├── admin.html              Panel admin          (hanya untuk akun admin)
│
├── css/
│   ├── tokens.css          Semua warna, huruf, jarak, radius, bayangan
│   ├── base.css            Reset, elemen HTML, kelas tipografi
│   ├── layout.css          Container, navbar, footer, panel gelap
│   ├── components.css      Tombol, form, kartu, drawer, toast, akordeon
│   └── pages/              CSS spesifik per halaman
│
├── js/
│   ├── data.js             Wadah katalog + naskah (tim, testimoni, FAQ)
│   ├── api.js              Pembungkus fetch: amplop galat + token CSRF
│   ├── store.js            NB.bootstrap() — cache di memori, pembaca sinkron
│   ├── storage.js          Sesi, buku alamat, pesanan, ulasan
│   ├── cart.js             State keranjang — satu sumber kebenaran
│   ├── ui.js               Header, footer, drawer, toast, ikon, pemformat
│   ├── admin.js            Panel admin
│   └── *.js                Satu modul per halaman
│
├── server/
│   ├── src/
│   │   ├── routes/         auth, bootstrap, keranjang, alamat, pesanan,
│   │   │                   ulasan, profil, admin
│   │   ├── lib/            prisma, sesi, serializer, validasi, konfigurasi,
│   │   │                   cache katalog, tugas terjadwal
│   │   └── middleware/     penjaga rute, helmet, rate limit, CSRF
│   ├── prisma/             schema.prisma, seed.ts, seed-data.json
│   └── test/               uji API dan uji halaman (jsdom)
│
├── assets/
│   ├── produk/             Foto produk (biji kopi, daun teh)
│   ├── kebun/              Foto kebun dan pekerjaan bertani
│   ├── orang/              Potret orang (testimoni, avatar)
│   └── arsip/              Berkas tidak dipakai, disimpan untuk rujukan
│
├── docs/
│   ├── PRD.md              Apa yang dibangun: halaman, fitur, kriteria
│   ├── DESIGN.md           Bagaimana tampilannya: token, komponen, cetak biru
│   └── BACKEND.md          Arsitektur server, keputusan, dan cara menjalankannya
│
└── _old/                   Versi lama sebelum rework — diarsipkan, bukan dihapus
```

## Urutan pemuatan

CSS setiap halaman: `tokens` → `base` → `layout` → `components` → CSS halaman.
JS setiap halaman: `data` → `api` → `store` → `storage` → `cart` → `ui` →
modul halaman. Urutannya bukan selera: `store.js` mengisi larik yang
dideklarasikan `data.js`, dan `cart.js` membaca cache yang disiapkan
`store.js`.

Tiap modul halaman menunggu satu baris di awal `DOMContentLoaded`-nya:

```js
await NB.bootstrap();
```

Sesudah itu seluruh pembacaan data tetap sinkron seperti dulu — `getProduk()`,
`Cart.items()`, `Orders.all()` semuanya membaca cache di memori, bukan
jaringan. Yang async hanya penulisan.

## Aturan yang dipegang

1. **Emas `#D4AA27` tidak pernah jadi warna teks** — hanya permukaan: tombol,
   badge, kartu aksen. Judul memakai `--ink-900` di latar terang dan
   `--panel-text` di panel gelap.
2. **Tidak ada nilai mentah di luar `tokens.css`** — semua warna, ukuran font,
   dan jarak mengacu ke custom property.
3. **Tidak ada total yang di-hardcode** — subtotal, ongkir, dan total selalu
   dihitung dari state keranjang, dan **dihitung ulang server** saat menagih.
   Angka yang dikirim klien tidak pernah dipercaya.
4. **Satu sumber data** — katalog hanya ada di basis data, dan seluruh halaman
   membacanya lewat `/api/bootstrap`.
5. **Bahasa Indonesia menyeluruh**, termasuk tombol, label form, dan pesan error.
6. **Tanpa `alert()`** — diganti validasi inline dan toast.

7. **Server yang memutuskan, bukan klien** — status pesanan, stok, kelayakan
   mengulas, dan kepemilikan semuanya diperiksa di server. Tombol yang salah
   tampil paling jauh menghasilkan pesan galat, bukan data yang salah.

Detail lengkap ada di [docs/PRD.md](docs/PRD.md),
[docs/DESIGN.md](docs/DESIGN.md), dan [docs/BACKEND.md](docs/BACKEND.md).
