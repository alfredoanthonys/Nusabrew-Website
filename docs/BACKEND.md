# NusaBrew — Arsitektur & Status Backend

Dokumen kerja untuk pemindahan NusaBrew dari front-end murni (localStorage) ke
aplikasi berbasis server. Berisi keadaan sekarang, alasan di balik keputusan
yang sudah diambil, dan apa yang masih terbuka — supaya siapa pun (termasuk
kamu sendiri tiga minggu lagi) bisa melanjutkan tanpa menebak.

Terakhir diperbarui: **31 Agustus 2026** — Fase 0–10 selesai.

---

## 1. Keadaan sekarang

| Fase | Isi | Status |
| --- | --- | --- |
| 0 | Kerangka proyek, Express menyajikan situs | **selesai** |
| 1 | Skema Prisma, 12 tabel di Neon | **selesai** |
| 2 | Seed katalog + keadaan demo | **selesai** |
| 3 | Autentikasi sungguhan (argon2 + sesi) | **selesai** |
| 4 | Sambungan klien (`NB.bootstrap()`) | **selesai** |
| 5 | Keranjang & alamat lewat API | **selesai** |
| 6 | Checkout dihitung server | **selesai** |
| 7 | Daur hidup pesanan + panel admin | **selesai** |
| 8 | Ulasan & unggah foto | **selesai** |
| 9 | Pengetatan (zod, rate limit, helmet, CSRF) | **selesai** |
| 10 | Penerapan & gladi bersih | **siap terap** |

**Tidak ada lagi data pengguna di localStorage.** Yang tersisa di sana cuma dua
hal, keduanya kenyamanan murni: email "ingat saya", dan salinan data pengguna
supaya navbar bisa digambar tanpa menunggu jaringan lebih dulu. Salinan itu
tidak pernah menentukan apa pun — `NB.bootstrap()` menimpanya dengan jawaban
server di awal tiap halaman.

---

## 2. Menjalankan

```bash
cd server
npm install
cp .env.example .env      # lalu isi DATABASE_URL, DIRECT_URL, SESSION_SECRET
npm run db:reset          # membuat tabel dan mengisi data demo
npm run dev               # http://localhost:3000  — menyajikan API + situs
```

`serve.py` sudah tidak dipakai: Express menyajikan berkas statis di folder
induk, jadi situs dan API berada di asal yang sama dan cookie sesi bekerja
tanpa CORS. Membuka `index.html` lewat `file://` juga tidak lagi berfungsi —
halaman mengambil katalognya dari `/api/bootstrap`.

| Perintah | Guna |
| --- | --- |
| `npm run dev` | Server dengan muat ulang otomatis |
| `npm run build` | `prisma generate` lalu `tsc` ke `dist/` |
| `npm start` | Menjalankan hasil build |
| `npm test` | Seluruh uji (butuh `npm run dev` berjalan di jendela lain) |
| `npm run test:api` | Uji aturan server saja |
| `npm run test:halaman` | Uji render halaman di jsdom saja |
| `npm run db:push` | Menerapkan skema ke basis data |
| `npm run db:seed` | Mengisi katalog + data demo |
| `npm run db:reset` | **Menghapus semua** lalu isi ulang dari nol |
| `npm run db:studio` | Penjelajah tabel Prisma |

Setelah mengubah `css/*` atau `js/*`, tetap jalankan `python3 bump-version.py`
dari akar proyek.

### Sebelum presentasi

Jalankan `npm run db:seed` sesaat sebelum mulai. Bukan karena datanya rusak,
melainkan karena satu pesanan demo (NB-10238) sengaja dibuat berstatus "belum
bayar" dengan tenggat 10 menit supaya hitungan mundurnya terlihat hidup —
dan tugas terjadwal membatalkannya begitu tenggat itu lewat. Menyemai ulang
mengembalikannya, dan sekalian membuka koneksi ke Neon supaya permintaan
pertama saat demo tidak kena cold start ~2,5 detik.

### Akun demo

| Peran | Email | Sandi |
| --- | --- | --- |
| Pembeli | `buyer@nusabrew.id` | `demo1234` |
| Admin | `admin@nusabrew.id` | `admin1234` |

Konsol admin ada di `/admin.html`. **Akun admin yang masuk langsung mendarat
di sana**, tidak lewat beranda: admin yang membuka halaman masuk sedang
berangkat kerja, bukan berbelanja, dan menurunkannya di beranda berarti ia
harus menempuh Profil lalu "Panel Admin" setiap kali.

`tujuanMasuk()` di `js/auth.js` memutuskannya, tiga tingkat dari yang paling
berhak:

| | Tujuan |
| --- | --- |
| `?next=` ada dan sah | halaman itu — niat yang sudah dinyatakan selalu menang |
| akun `admin`, tanpa `?next=` | `admin.html` |
| selain itu | `index.html` |

Hanya nama berkas `.html` di situs ini yang diterima dari `?next=`; parameter
dari luar tidak boleh bisa mengarahkan pengunjung ke alamat lain. Pendaftaran
tidak pernah memakai cabang admin — akun baru selalu pembeli.

Tautannya juga tetap ada di menu profil, hanya untuk akun admin.

---

## 3. Tumpukan teknologi

TypeScript · Node · Express · PostgreSQL (Neon) · Prisma · argon2 ·
express-session + connect-pg-simple · zod · helmet · express-rate-limit ·
multer · node-cron · jsdom (uji)

Dipilih karena kombinasi ini yang paling sering muncul di lowongan kerja dan
paling cepat dikenali orang yang membaca portofolio — bukan karena paling
mudah. Front-end sengaja **tidak** ditulis ulang ke React: yang ada sekarang
sudah rapi, mudah diakses, dan menulis ulang di tengah tenggat berisiko
membuang semuanya.

`docker-compose.yml` sudah disiapkan kalau nanti mau Postgres lokal sebagai
cadangan hari demo (Docker belum terpasang di mesin ini).

---

## 4. Keputusan yang menopang semuanya

**Satu permintaan mengisi seluruh halaman.** Ini keputusan yang menentukan
bentuk seluruh Fase 4. Seluruh `js/*.js` membaca datanya secara SINKRON, dari
dalam perulangan render — `getProduk(id)` dipanggil di tengah template string,
`Orders.all()` dipanggil saat menyusun kartu. Kalau tiap pembacaan itu jadi
permintaan jaringan sendiri, ke-13 modul halaman harus ditulis ulang jadi
async, dan itu berarti menulis ulang hampir seluruh front-end yang sudah jadi.

Jalan keluarnya: `GET /api/bootstrap` mengambil katalog **dan** keadaan akun
sekaligus, lalu `js/store.js` menaruhnya di cache di memori. Tiap modul halaman
menunggu satu baris di awal `DOMContentLoaded`-nya:

```js
await NB.bootstrap();
```

Sesudah itu pembacaan tetap sinkron persis seperti dulu. Yang async cuma
penulisannya.

**Larik katalog di `js/data.js` sengaja `let`, bukan `const`.** Deklarasi
tingkat atas di skrip klasik berbagi satu lingkup leksikal, jadi `store.js`
bisa menugasi `PRODUK`, `PETANI`, dan `ULASAN` tanpa perlu menggantungkannya di
`window`.

**Penulisan: ubah lokal dulu, lalu ganti dengan jawaban server.** Pola yang
sama di seluruh `NB.tulis()` — salinan lokal diubah supaya layar langsung
bereaksi, permintaannya menyusul, lalu jawaban server menggantikan salinan itu.
Kalau ditolak, salinannya **ditarik ulang dari server**, bukan ditambal balik:
kalau yang menolak adalah aturan server (stok habis, alamat terhapus di tab
lain), maka salinan lama itu sendiri sudah ikut salah.

**Seluruh angka dihitung ulang server.** Klien cuma mengirim pilihan: alamat
mana, pengiriman apa per produk, metode bayar apa. `js/checkout.js` versi lama
mengirim `total` dan server menyimpannya apa adanya — yang berarti siapa pun
yang bisa membuka konsol peramban bisa membeli seharga nol rupiah. Sekarang
`total` yang dikirim klien diabaikan seluruhnya, dan ada uji yang membuktikannya.

**Baris pesanan adalah salinan, bukan sambungan.** `OrderItem` menyimpan nama,
harga, gambar, dan nama petani apa adanya saat dibeli; alamat pengiriman juga
disalin ke `Order`, bukan direlasikan ke `Address`. Harga yang naik atau alamat
yang disunting tidak boleh menulis ulang riwayat.

**Uang selalu `Int` rupiah utuh.** Tidak ada sen di rupiah, dan `Float` tidak
pernah dipakai untuk uang.

**Id produk dan petani tetap slug** (`kopi-gayo`, `ridwan`). Semua tautan
`?id=`, `?petani=`, dan remah roti di situs bergantung padanya. Panel admin
memvalidasinya sebagai slug, dan tidak mengizinkannya diubah setelah dibuat.

**Enum diterjemahkan di batas API.** Postgres menyimpan `selesai` (lewat
`@map`), tapi klien Prisma memberi `SELESAI`, sedangkan seluruh `js/*.js`
berbicara `selesai`. `src/lib/serialize.ts` yang menjembatani. Kalau kunci enum
bocor apa adanya, tombol aksi di halaman Pembelian diam-diam salah tampil —
ada uji khusus untuk itu.

**Katalog punya kolom `urutan` sendiri, dan itu bukan kemewahan.** Beranda
menampilkan EMPAT petani pertama dan beberapa produk unggulan pertama; halaman
produk mengambil beberapa "produk serupa" pertama; halaman keranjang beberapa
rekomendasi pertama. Semuanya memotong dari depan.

Mengurutkan menurut `createdAt` tidak bisa: seed menulis seluruh katalog dengan
satu `createMany`, jadi semua barisnya berbagi stempel waktu yang sama dan
Postgres bebas mengembalikannya dalam urutan apa pun. Itu benar-benar terjadi —
beranda diam-diam mengganti empat petani yang ditampilkannya, tanpa galat dan
tanpa yang kosong. Ada uji yang mengunci urutannya sekarang.

**Jalur gambar disimpan tanpa `?v=N`.** `bump-version.py` hanya menyunting
berkas `.html` dan `.js`; begitu jalur gambar pindah ke basis data, skrip itu
tidak bisa menjangkaunya. `berversi()` di `src/lib/config.ts` yang
menempelkannya saat menyajikan, dengan angka yang dibaca dari `.assetver` —
berkas yang sama yang dipakai skrip itu.

**Aturan bisnis hidup di satu tempat.** `ONGKIR_GRATIS` dan opsi pengiriman
baku dulu ditulis di `js/cart.js` **dan** di `prisma/seed.ts`, dengan komentar
"harus sama dengan" sebagai satu-satunya penjaga. Sekarang nilainya cuma ada di
`src/lib/config.ts` dan dikirim ke klien lewat `/api/bootstrap`.

**Katalog di-cache di memori server, 5 menit.** Tiap halaman yang dibuka
memanggil `/api/bootstrap`, dan katalognya sama untuk semua orang. Tanpa cache,
itu empat kueri lintas benua per halaman. Panel admin memanggil `lupakan()`
sesudah menyunting apa pun, jadi perubahan tetap langsung terlihat.

---

## 5. Lubang yang sudah ditutup

**`dikemas → dikirim` sekarang ada.** Di versi localStorage tidak ada satu
baris kode pun yang menulis status `dikirim` — `Orders` tidak punya metode
untuk itu. Akibatnya dari peramban bersih, pesanan mentok di "Dikemas" dan tab
Dikirim, tombol "Pesanan Diterima", status selesai, pengembalian, serta
**seluruh fitur ulasan** tidak pernah bisa dijangkau.

Ditutup dua kali: tombol **"Tandai Dikirim"** di panel admin (`#pesanan`), dan
tugas terjadwal di `src/lib/cron.ts` yang memajukan pesanan `dikemas` yang
sudah lewat 24 jam. Yang kedua jaring pengaman supaya demo tidak pernah buntu
kalau tidak ada yang menekan tombolnya.

**Konsol admin memakai kerangkanya sendiri, bukan kerangka toko.**
`initChrome({ admin: true })` menggambar `renderAdminHeader()` — bilah gelap
tersendiri — dan melewatkan seluruh pemasangan keranjang. Footer pemasaran
hilang karena `admin.html` memang tidak punya `#site-footer`.

Versi sebelumnya berhenti setengah jalan: navbar tokonya tetap dipakai, hanya
ikon keranjang yang diganti lencana "Admin", dan keempat tautan belanja masih
di tengahnya. Fungsinya benar, tapi konsolnya tidak bisa dibedakan sekilas
dari etalase — satu lencana kecil bukan tanda yang cukup. Yang dipakai
sekarang pola yang disepakati semua konsol penjual (Seller Centre, Seller Hub,
Seller Central, admin Shopify):

| | Etalase | Konsol |
|---|---|---|
| Bilah atas | putih, wordmark, 4 tautan belanja | `--panel` espresso, "Konsol Admin" |
| Keranjang | ikon + mini-keranjang | tidak dipasang sama sekali |
| Sisi kiri | — | navigasi saja; identitas di bilah atas |
| Latar halaman | `--surface` putih | `--surface-sunk` abu netral |
| Jalan keluar | — | satu tautan "Lihat Toko", tab baru |

Yang **tidak** ikut ditiru: kepadatan Shopify. Skala huruf, warna, radius, dan
jarak tetap milik `tokens.css` — konsol empat layar tidak sepadan dengan biaya
merawat sistem desain kedua. Yang berbeda kerangkanya, bukan bahasanya.

Navigasi toko dilepas seluruhnya. Jalan kembali ke etalase tinggal satu,
"Lihat Toko", dan ia membuka tab baru: admin sering perlu memeriksa bagaimana
produk yang baru disuntingnya terlihat oleh pembeli, dan itu tidak boleh
berarti kehilangan tempatnya di konsol.

`admin.html` juga tidak lagi memuat `css/pages/profile.css`. Kelas `.pf-*`
yang dulu dipinjamnya (`.pf-layout`, `.pf-side`, `.pf-menu`, `.pf-judul`)
sudah punya padanan `.adm-*` di `css/pages/admin.css`, jadi merapikan halaman
profil tidak bisa lagi mengubah tampilan konsol tanpa sengaja.

**Alur checkout berakhir di halaman pembayaran, bukan di halaman konfirmasi.**
Pesanan QRIS dan transfer bank belum selesai hanya karena sudah dibuat —
keduanya menunggu dibayar, dan tenggatnya cuma sepuluh menit. Menyelipkan satu
layar penuh ucapan selamat sebelum itu berarti menahan pembeli dari hal yang
justru harus ia kerjakan sekarang juga. Kartu kredit dan COD tidak menunggu apa
pun, jadi keduanya tetap langsung ke halaman konfirmasi.

Bilah langkahnya karena itu jadi empat: **Keranjang → Checkout → Bayar →
Selesai**. Tanpa tahap 'Bayar', halaman pembayaran jadi tempat yang tidak ada
di peta — pembeli melihat Checkout sudah lewat dan Selesai belum, tanpa
penjelasan sedang berada di mana.

`payment.html` menerima `?dari=checkout` untuk membedakan keduanya: dari alur
checkout ia memakai bilah langkah dan berakhir di halaman konfirmasi; dibuka
dari riwayat pembelian ia memakai remah roti dan berakhir di detail pesanan —
"Pesanan Berhasil Dibuat" akan terbaca aneh untuk pesanan yang dibuat minggu
lalu.

**Membayar sekarang punya halamannya sendiri.** Tombol "Bayar Sekarang" dulu
langsung membuka dialog konfirmasi: pembeli diminta menyatakan sudah membayar
tanpa pernah diperlihatkan apa yang harus dibayar, ke mana, dan sampai kapan.
Sekarang tombol itu membuka `payment.html?id=` — kode QRIS atau nomor virtual
account, jumlah tagihan, hitungan mundur yang berjalan, dan tombol "Bayar
Nanti" untuk kembali. Halaman itu menolak pesanan yang bukan `belum-bayar`,
dan begitu tenggatnya habis ia berhenti menawarkan tombol bayar.

Nomor virtual account-nya diturunkan dari nomor pesanan, bukan diacak: nomor
yang sama harus muncul setiap kali halamannya dibuka, karena pembeli mungkin
menyalinnya sekarang lalu membayar nanti dari aplikasi banknya.

**Tenggat QRIS di halaman checkout dulu tertulis "24 jam"** sementara tenggat
sesungguhnya sepuluh menit — janji yang tidak pernah ditepati sistem. Angkanya
sekarang ditulis dari `BATAS_BAYAR_MENIT` yang dikirim server, jadi tidak bisa
lagi berbeda diam-diam. Ada uji yang menjaganya.

**Checkout tidak lagi memercayai angka dari klien.** Lihat §4.

**Nomor pesanan diambil server.** `Orders.nextId()` dulu membaca `max + 1` dari
daftar milik pembeli itu sendiri; dua pembeli serentak bisa dapat nomor yang
sama. Sekarang lewat satu `UPDATE counters ... RETURNING` di dalam transaksi
pembuatan pesanan — Postgres mengunci barisnya, jadi dua checkout yang tiba
bersamaan mengantre.

**Keranjang tidak lagi diwarisi.** Dulu satu kunci localStorage global, jadi
keluar lalu masuk sebagai orang lain mewarisi keranjang orang sebelumnya.
Sekarang tiap baris menempel pada `userId`, dan setiap rute menyaring dengan
userId dari **sesi** — bukan dari apa pun yang dikirim klien.

**Tenggat bayar ditegakkan walau tidak ada yang membukanya.** Dulu baru berlaku
saat kebetulan ada halaman yang membaca pesanan itu. Sekarang tugas terjadwal
tiap menit, plus sekali lagi di tiap `/api/bootstrap`.

**Stok kembali saat pesanan KEDALUWARSA, bukan cuma saat dibatalkan.** Ini
lubang yang paling sulit terlihat dari semuanya, dan baru ketahuan dari
menghitung: checkout mengurangi `stok` dan menaikkan `terjual`; pembatalan oleh
pembeli maupun admin mengembalikan keduanya; tapi pembatalan otomatis karena
tenggat bayar habis hanya mengganti statusnya. Setiap pesanan yang ditinggalkan
tanpa dibayar karena itu menelan stoknya permanen — tanpa galat, tanpa ada yang
gagal, katalog cuma menyusut sendiri. Sekarang sapuan tenggatnya mengembalikan
stok di dalam transaksi yang sama, dan saringan `status: BELUM_BAYAR` di dalam
UPDATE-nya menjamin stok hanya kembali sekali walau dua sapuan berebut.

**Stok kembali saat pesanan dibatalkan.** Dulu tidak ada stok yang benar-benar
dikurangi, jadi tidak ada yang perlu dikembalikan. Sekarang checkout mengurangi
`stok` dan menaikkan `terjual` di dalam transaksi yang sama, dan pembatalan —
baik oleh pembeli maupun admin — membalikkan keduanya.

**Foto profil tidak lagi memenuhi localStorage.** Dulu disimpan sebagai data
URL di dalam objek sesi; kuota localStorage beberapa MB untuk SELURUH situs,
jadi satu foto bisa menghabiskannya dan menjatuhkan sesinya sekalian. Sekarang
unggahan berkas sungguhan ke `assets/unggahan/`, dengan nama acak (nama dari
klien bisa berisi `..` atau menimpa berkas situs), dan yang tersimpan di basis
data cuma jalurnya.

---

## 6. Pengetatan (Fase 9)

**Validasi.** Setiap badan permintaan lewat zod di `src/lib/validate.ts`.
Pesannya disalin kata per kata dari `Validator.aturan` di `js/forms.js`, jadi
pembeli membaca kalimat yang sama entah kesalahannya ketahuan sebelum atau
sesudah dikirim. Galat per isian dikirim dalam amplop `{ error, fields }` dan
ditempelkan di bawah isian yang bersangkutan lewat `tandaiGalatServer()`.

**Header.** helmet, dengan CSP yang melarang skrip sebaris sama sekali —
satu-satunya di seluruh situs, di `404.html`, dipindah ke `js/notfound.js`
supaya larangan itu bisa mutlak. `style-src` tetap butuh `'unsafe-inline'`:
bilah rata-rata rating di halaman produk memakai `style="width:NN%"` yang
dihitung saat menggambar, dan nilainya berbeda tiap produk.

**Pembatasan laju.** Rute masuk menghitung **hanya percobaan yang gagal**
(`skipSuccessfulRequests`) — serangan tebak-sandi seluruhnya terdiri dari
kegagalan, jadi menghitung kegagalan saja lebih tepat sasaran sekaligus tidak
menghukum satu kantor yang berbagi satu alamat IP. Rute daftar sebaliknya:
di sana justru keberhasilan yang perlu dibatasi. Pembacaan tidak dibatasi sama
sekali — `/api/bootstrap` dipanggil tiap kali halaman dibuka.

**CSRF: double-submit cookie.** Server menaruh nilai acak di cookie
`nusabrew.csrf` yang boleh dibaca JavaScript, dan setiap permintaan pengubah
data harus mengirimkannya kembali lewat header `X-CSRF-Token`. Situs lain tidak
bisa membaca cookie milik asal ini, dan tidak bisa memasang header khusus
lintas asal tanpa preflight CORS yang tidak pernah kita izinkan.

Kenapa bukan token di sesi: `saveUninitialized: false` sengaja tidak menulis
baris sesi untuk pengunjung yang cuma lewat, dan menyimpan rahasia CSRF di sesi
berarti setiap pengunjung mendapat satu baris di tabel sesi. Ini juga bukan
pertahanan satu-satunya — cookie sesinya `SameSite=Lax`, yang sudah menahan
POST lintas situs sebelum sampai ke pemeriksaan ini.

**Yang tidak bisa disunting lewat rute profil:** `role` dan `passwordHash`.
Keduanya tidak ada di skema masukannya sama sekali, jadi tidak ada jalan bagi
pembeli untuk mengangkat dirinya jadi admin. Ada ujinya.

---

## 7. Uji

```bash
cd server
npm run dev      # di satu jendela
npm test         # di jendela lain
```

**`test/api.test.js`** — aturan yang harus dipegang server, apa pun yang
dikirim klien: checkout dengan total palsu, tindakan atas pesanan orang lain,
ulasan untuk pesanan yang belum selesai, rute admin dari akun pembeli, nomor
pesanan yang tidak boleh kembar, stok yang harus kembali saat dibatalkan.

**`test/halaman.test.js`** — tiap halaman situs dimuat **sungguhan** di jsdom,
dengan seluruh berkas js-nya, lalu diperiksa apakah isinya benar-benar
tergambar. Ini yang menangkap kelas galat yang tidak akan pernah terlihat dari
uji API: nama field yang berubah di server dan membuat kartunya kosong, satu
modul halaman yang lupa menunggu `NB.bootstrap()`, atau berkas yang belum
didaftarkan di `<script>`.

**Jangan menyunting berkas di `server/src/` selagi uji berjalan.** `npm run dev`
memakai `tsx watch`, jadi satu penyimpanan berkas memulai ulang servernya di
tengah suite — dan belasan uji gagal berbarengan dalam hitungan milidetik
dengan galat yang terlihat seperti bug sungguhan. Kalau tiba-tiba banyak uji
gagal instan, curigai ini lebih dulu.

**Uji membereskan jejaknya sendiri.** Uji API membuat pesanan, ulasan, dan
produk sungguhan di basis data yang sama yang dipakai demo. `test/bersih.js`
mencatat semuanya dan menghapusnya lagi di akhir, termasuk mengembalikan stok
yang terpakai. Tanpa itu, tiap `npm test` menambah belasan pesanan tak berarti
ke halaman Pembelian dan menurunkan stok permanen.

Satu jebakan di dalamnya: relasi `Review -> Order` memakai `onDelete: SetNull`,
jadi menghapus pesanannya saja akan **menyisakan** ulasannya dengan `orderId`
null — dan itu persis bentuk ulasan bawaan katalog. Ulasan uji lalu menyamar
jadi ulasan seed dan menumpuk di halaman produk. Karena itu ulasannya dihapus
lebih dulu, baru pesanannya.

Catatan harness yang menghemat waktu berjam-jam kalau perlu disentuh lagi
(semuanya sudah ditulis sebagai komentar di `test/lib.js`):

* Skripnya **harus** disuntikkan sebagai elemen `<script>` sungguhan, bukan
  lewat `window.eval()`. Deklarasi `const`/`let` di puncak skrip masuk ke
  lingkup leksikal; `eval()` membuangnya begitu panggilannya selesai, jadi
  berkas berikutnya tidak bisa melihat `PRODUK`, `Cart`, atau `Session`.
* `DOMContentLoaded` dibiarkan menyala sendiri. Membangkitkannya dengan tangan
  membuatnya menyala **dua kali**.
* jsdom tidak punya `window.fetch`. Tanpa polyfill, `NB.bootstrap()` gagal diam-diam
  dan tiap halaman tampil kosong.
* Jangan menunggu dengan jeda tetap — pakai `sampai()` yang menunggu **syarat**.
  Basis datanya di Ohio, dan permintaan pertama setelah tidur memakan ~2,5 detik.
* Tiap peran masuk **sekali** lalu klien-nya dipakai ulang. Kalau tiap uji
  membuka sesinya sendiri, pembatasan laju rute masuk akan menjatuhkan suitenya.

---

## 8. Peta rute API

| Rute | Guna |
| --- | --- |
| `GET /api/health` | Cek sambungan basis data |
| `GET /api/bootstrap` | Katalog + keadaan akun, satu permintaan |
| `POST /api/auth/register` `/login` `/logout` | Sesi |
| `GET /api/auth/me` | Sesi yang sebenarnya ada |
| `PATCH /api/auth/profil` | Menyunting biodata sendiri |
| `POST /api/auth/profil/foto` | Unggah foto profil |
| `GET POST /api/keranjang` · `PATCH DELETE /api/keranjang/:productId` | Keranjang |
| `POST /api/keranjang/pilih` | Centang "pilih semua" |
| `GET POST /api/alamat` · `PATCH DELETE /api/alamat/:id` · `POST /api/alamat/:id/utama` | Buku alamat |
| `GET POST /api/pesanan` · `GET /api/pesanan/:id` | Riwayat & checkout |
| `POST /api/pesanan/:id/bayar` `/batal` `/terima` `/pengembalian` | Tindakan pembeli (`bayar` dipanggil halaman `payment.html`) |
| `GET POST /api/ulasan` | Ulasan |
| `GET /api/admin/ringkasan` `/pesanan` `/produk` `/petani` | Panel admin |
| `POST /api/admin/pesanan/:id/:aksi` | `kirim`, `selesai`, `batal`, `terima-pengembalian`, `tolak-pengembalian` |
| `POST PATCH DELETE /api/admin/produk[/:id]` | CRUD produk (hapus = penghapusan lunak) |
| `POST PATCH DELETE /api/admin/petani[/:id]` | CRUD petani |

---

## 9. Penerapan (Fase 10)

Yang sudah siap:

* `npm run build` menghasilkan `dist/`, `npm start` menjalankannya.
* `postinstall` menjalankan `prisma generate` — tanpa ini server menyala lalu
  mati saat kueri pertama di mesin penerapan.
* Cookie sesi otomatis `Secure` saat `NODE_ENV=production`, dan
  `app.set('trust proxy', 1)` supaya itu bekerja di belakang proxy Render /
  Railway / Fly.
* `engines: node >= 22`.

Yang perlu diisi di panel penyedia:

| Variabel | Isi |
| --- | --- |
| `DATABASE_URL` | Neon, string **pooled** (ada `-pooler` di host) |
| `DIRECT_URL` | Neon, string **direct** — dipakai `db push` |
| `SESSION_SECRET` | `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `NODE_ENV` | `production` |

Build command `npm run build`, start command `npm start`, dan jalankan
`npm run db:push` sekali sesudah penerapan pertama.

**Satu hal yang belum beres untuk penerapan sungguhan:** foto profil yang
diunggah disimpan ke disk lokal (`assets/unggahan/`). Di Render dan Railway
disk itu hilang tiap kali aplikasinya diterapkan ulang. Untuk demo kuliah ini
tidak masalah; untuk seterusnya, jawabannya penyimpanan objek (S3, Cloudflare
R2) atau disk persisten berbayar.

---

## 10. Yang perlu diwaspadai

**Basis datanya sekarang LOKAL (Postgres.app 17), bukan Neon.** Ditukar
3 September 2026. Alasannya sederhana: proyek ini dinilai lewat rekaman demo,
bukan tautan yang dibuka orang lain — jadi satu-satunya keunggulan Neon yang
benar-benar terpakai (alamat yang bisa dibuka dari mana saja) tidak pernah
dibutuhkan, sementara ongkos latennya terasa di setiap klik.

Terukur di mesin ini, sesudah pindah:

| Rute | Neon `us-east-2` | Lokal |
| --- | --- | --- |
| `/api/health` | ~250 ms | **1,4 ms** |
| `/api/bootstrap` (tamu, cache panas) | ~1 ms | **2,2 ms** |
| `/api/admin/ringkasan` | ~1000 ms | **2,8 ms** |
| `/api/admin/pesanan` | ~1000 ms | **2,4 ms** |
| Permintaan pertama sesudah menganggur | ~2500 ms | **tidak ada** |

Lantai ~1 detik di rute admin itu dulu bukan salah kodenya: setiap permintaan
menempuh dua perjalanan sebelum rutenya mulai — express-session membaca baris
sesinya, lalu `muatUser` membaca baris penggunanya. Dua perjalanan lintas benua
yang tidak bisa dihindari. Di localhost keduanya jadi tidak terasa, dan
**tidak ada lagi cold start** yang harus dipanaskan sebelum presentasi.

Satu-satunya angka yang sedikit MEMBURUK: `/api/bootstrap` untuk tamu, dari
~1 ms ke ~2,2 ms. Itu bukan basis datanya — rute itu memang tidak menyentuh
basis data saat cache-nya panas, jadi yang terukur cuma Express-nya sendiri,
dan selisih satu milidetik di sana tidak berarti apa-apa.

**Cara menukar kembali ke Neon** kalau nanti perlu tautan yang bisa dibagikan:
di `server/.env`, komentari dua baris lokal dan lepas komentar dua baris Neon
di bawahnya. Salinan utuh berkas `.env` sebelum ditukar ada di
`server/.env.neon-backup`. Proyek Neon-nya tidak dihapus dan datanya utuh.

**Menjalankan Postgres lokal.** Postgres.app di `/Applications`, servernya
"PostgreSQL 17" di port 5432, dan `startOnLogin` menyala — jadi biasanya sudah
hidup sendiri sesudah komputer dinyalakan. Ikon gajah di bilah menu untuk
menyalakan/mematikan. Basis datanya `nusabrew`, penggunanya `nusabrew`,
sandinya `nusabrew` — sengaja sama persis dengan yang ditulis
`server/docker-compose.yml`, jadi pindah ke Docker nanti tidak perlu menyentuh
`.env` sama sekali.

`prisma db push` sekarang selesai dalam ~30 ms, dan `npm test` tidak lagi
dihukum keterlambatan jaringan.

**Zona waktu klaster WAJIB UTC — ini menggigit sekali waktu pindah.** `initdb`
mengambil zona waktu sistem, jadi klaster lokal lahir dengan `Asia/Jakarta`
(+7), sementara Neon berjalan di UTC. Kolom tanggal Prisma bertipe
`timestamp WITHOUT time zone`, dan aplikasi menulis serta membandingkan
semuanya dalam UTC — jadi begitu ada SQL yang memakai `now()`, nilainya masuk
sebagai jam dinding setempat dan terbaca aplikasi sebagai UTC. Selisihnya
tujuh jam, ke arah MASA DEPAN.

Gejalanya: `test/bersih.js` memundurkan `batasBayar` dengan
`now() - interval '1 minute'`, tapi pesanannya tidak pernah tersapu — karena
bagi aplikasi tenggatnya justru tujuh jam lagi. Ujinya gagal, dan gagalnya
lambat: loop penantiannya menghabiskan seluruh 40 putaran menunggu pembatalan
yang tidak mungkin terjadi.

Sudah disetel, dan setelannya menetap di `postgresql.auto.conf`:

```sql
ALTER SYSTEM SET timezone = 'UTC';   -- perlu superuser (pengguna macOS-mu)
SELECT pg_reload_conf();
```

Periksa dengan `SHOW timezone;` — harus `UTC`, dan `SELECT now();` harus sama
dengan `node -e "console.log(new Date().toISOString())"`. Kalau klasternya
kelak dibuat ulang dari nol, ini langkah yang paling mudah terlupa.

**Sumber katalog sekarang BASIS DATA, bukan `js/data.js`.**
`prisma/arsip/extract-data.ts` sudah selesai tugasnya dan sengaja melempar
galat kalau dijalankan. Untuk mengubah katalog: satu-dua produk lewat panel
admin; seluruh isinya dengan menyunting `prisma/seed-data.json` lalu
`npm run db:reset`.

**Prisma menerbitkan `8.0.0-rc.12` di tag npm `latest`,** sementara
`@prisma/client` stabil di `7.10.0`. `npm install prisma @prisma/client` polos
menghasilkan pasangan RC/stabil yang langsung gagal. Keduanya **dipatok di
7.10.0**.

**Prisma 7 memindahkan URL koneksi keluar dari `schema.prisma`** ke
`prisma.config.ts`, dan aplikasi menyambung lewat driver adapter. `DIRECT_URL`
untuk migrasi, `DATABASE_URL` (pooled) untuk aplikasi. Kebanyakan tutorial di
internet masih menunjukkan format lama.

**Setiap `pg.Pool` WAJIB punya pendengar `'error'`.** Tanpa itu, satu koneksi
**menganggur** yang diputus sisi sana menjatuhkan seluruh proses: pg-pool
memancarkan `'error'` pada kolamnya, dan peristiwa `'error'` tanpa pendengar
dilempar Node sebagai pengecualian yang tidak tertangkap.

Ini bukan kemungkinan teoretis — server pengembangan di sini benar-benar mati
begitu (`Unhandled 'error' event ... read ETIMEDOUT`) setelah komputasi Neon
tidur dan mesinnya ikut tidur. Di penerapan sungguhan artinya aplikasinya mati
setiap kali basis datanya menganggur beberapa menit.

Ada **dua** kolam di proyek ini, dan keduanya sekarang dipasangi pendengar itu:
milik penyimpan sesi (`src/lib/session.ts`) dan milik Prisma
(`src/lib/prisma.ts` — kolamnya dibuat sendiri lalu diserahkan ke `PrismaPg`,
justru supaya bisa dipasangi). Keduanya juga diberi `keepAlive` dan
`idleTimeoutMillis: 30_000` supaya koneksi menganggur dilepas sebelum sisi sana
melepasnya lebih dulu.

**Peringatan `uselibpqcompat` dari node-postgres jangan "diperbaiki".** Itu
muncul karena `sslmode=require` sekarang benar-benar memverifikasi sertifikat;
menambahkan flag itu justru melemahkannya.

**`form.elements.email`, bukan `form.email`.** Yang kedua getter warisan yang
tertimpa properti bawaan form kalau ada isian bernama `id`, `action`, atau
`submit`.

**Halaman masuk dan daftar sengaja TIDAK memanggil `NB.bootstrap()`.** Keduanya
tidak memakai navbar, keranjang, atau katalog sama sekali, dan itu justru
halaman yang paling sering jadi halaman pertama. `Session.masuk()` yang
memanggilnya sesudah sesinya ada.

---

## 11. Yang masih terbuka

* **Wilayah Neon.** Belum diputuskan. Lihat §10.
* **Penyimpanan unggahan.** Lihat §9.
* **`edit.html` masih yatim.** Tidak ada satu pun tautan di situs yang
  menunjuknya; halaman profil menyunting biodata lewat dialog per field.
  Sekarang halaman itu tetap berfungsi (menulis lewat `PATCH /api/auth/profil`)
  dan isian alamatnya tidak lagi ikut dikirim — alamat menempel pada pesanan,
  bukan pada akun. Pilihannya tinggal: tautkan, atau hapus.
* **Buku alamat hanya bisa dibuka dari checkout.** Halaman profil belum punya
  panel alamat sendiri, padahal rutenya (`/api/alamat`) sudah lengkap termasuk
  hapus dan set-utama.
* **Ganti kata sandi belum ada rutenya.** `edit.html` punya isiannya, tapi
  isian itu tidak dikirim ke mana pun.
