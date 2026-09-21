# NusaBrew — Product Requirements Document

**Versi:** 2.1 (rework)
**Tanggal:** 24 Agustus 2026
**Status:** Final — siap diimplementasikan
**Dokumen terkait:** [DESIGN.md](DESIGN.md)

---

## 1. Overview

### 1.1 Masalah

Banyak petani kopi dan teh lokal di Indonesia menghasilkan produk berkualitas tinggi, tetapi bergantung pada perantara untuk menjualnya. Akibatnya:

- **Petani tidak mengendalikan harga.** Margin terbesar diambil di rantai distribusi, bukan di kebun.
- **Tidak ada hubungan langsung dengan konsumen.** Petani tidak punya wajah, nama, atau cerita di mata pembeli akhir.
- **Konsumen kehilangan akses dan informasi.** Pembeli sulit menemukan produk lokal otentik, dan hampir tidak pernah tahu dari daerah mana, dari kebun siapa, dan dengan proses apa produk itu dihasilkan.

Jarak antara produsen dan pembeli inilah yang membatasi pertumbuhan usaha petani sekaligus pengakuan atas kualitas produk mereka.

### 1.2 Solusi

NusaBrew adalah marketplace yang menghubungkan konsumen langsung dengan petani kopi dan teh lokal. Setiap produk membawa identitas petaninya: nama, daerah, ketinggian kebun, proses pascapanen, dan cerita di baliknya. Pembeli tidak sekadar membeli 100 gram biji kopi — mereka tahu persis dari mana asalnya.

### 1.3 Tujuan rework

Situs versi pertama sudah membuktikan konsepnya, tetapi punya kelemahan mendasar yang perlu diperbaiki:

| Masalah versi 1 | Target versi 2 |
| --- | --- |
| Seluruh data di-hardcode di HTML | Satu sumber data JS yang dipakai semua halaman |
| Total keranjang tidak konsisten (halaman keranjang menampilkan Rp316.000 untuk barang senilai Rp216.000; checkout menampilkan produk dan harga yang berbeda lagi) | Semua total dihitung, tidak pernah ditulis manual |
| Katalog berupa satu grid datar berisi 8 produk tanpa pencarian, filter, atau pengurutan | Pencarian, filter kategori/daerah, dan pengurutan harga |
| Cerita petani hanya jadi materi pemasaran di beranda | Halaman profil petani dan ketertelusuran di setiap produk |
| `js.js` berisi tumpukan handler `DOMContentLoaded` yang menganggap form-nya selalu ada, sehingga sebagian besar halaman melempar error di console | Modul JS per halaman, tanpa error |
| Navbar disalin manual ke 11 file | Satu modul render header/footer |
| Bahasa campur: konten pemasaran Bahasa Indonesia, label UI Bahasa Inggris ("Add to Cart", "Your Cart", "Order History") | Bahasa Indonesia menyeluruh |
| Notifikasi memakai `alert()` | Validasi inline dan toast |

### 1.4 Batasan proyek

NusaBrew adalah **proyek akademik**. Pembayarannya tetap simulasi — tidak ada uang sungguhan yang berpindah — tapi selebihnya berjalan sungguhan: akun, keranjang, pesanan, alamat, dan ulasan tersimpan di PostgreSQL, dan seluruh aturannya ditegakkan server.

> **Catatan sejarah.** Dokumen ini pertama ditulis untuk versi front-end saja, waktu seluruh state disimpan di `localStorage`. Kriteria penerimaan di bawah masih menyebut penyimpanan itu di beberapa tempat, dan sengaja dibiarkan supaya jejak keputusannya terbaca — tapi yang berlaku sekarang adalah kolom **Sekarang** di §6.1. Arsitektur servernya ada di [BACKEND.md](BACKEND.md).

---

## 2. Pengguna

### 2.1 Pembeli (peran utama)

Konsumen rumahan, pemilik kedai kopi kecil, atau distributor yang mencari kopi dan teh lokal berkualitas. Yang mereka pedulikan:

- Menemukan produk yang sesuai selera dengan cepat (jenis, daerah, rentang harga).
- Tahu asal-usul produk — siapa yang menanam, di mana, dan bagaimana diproses.
- Harga yang jelas, tanpa kejutan di checkout.
- Melacak pesanan setelah membeli.

**Skenario utama:** Rani ingin mencoba kopi dari Aceh. Ia membuka Belanja, memfilter jenis *Arabika*, mencari *Aceh*, membuka Biji Kopi Gayo, membaca profil petaninya, menambahkan 2 ke keranjang lewat drawer, lanjut checkout, dan melacak pesanannya dari halaman profil.

### 2.2 Petani (peran terwakili, bukan peran login)

Petani hadir di platform melalui halaman profil: foto, daerah, cerita, praktik bertani, dan daftar produk mereka. Dalam lingkup rework ini **petani tidak memiliki akun atau dashboard** — kontennya dikelola sebagai data. Dashboard petani dicatat sebagai pengembangan lanjutan di [§7](#7-di-luar-lingkup).

---

## 3. Prinsip produk

Lima prinsip yang dipakai untuk menguji setiap keputusan desain dan kode. Kalau sebuah usulan melanggar salah satunya, usulan itu yang berubah.

1. **Asal-usul selalu terlihat.** Tidak ada produk yang tampil tanpa petani dan daerahnya. Ini pembeda NusaBrew, bukan informasi tambahan.
2. **Harga transparan.** Setiap angka yang dilihat pembeli — subtotal, ongkir, total — dihitung dari data, bukan ditulis di HTML. Tidak ada biaya yang baru muncul di langkah terakhir.
3. **Satu sumber kebenaran.** Keranjang, produk, dan pesanan masing-masing punya satu tempat penyimpanan. Badge navbar, drawer, halaman keranjang, dan ringkasan checkout membaca state yang sama.
4. **Bahasa Indonesia yang konsisten.** Seluruh antarmuka berbahasa Indonesia, termasuk tombol, label form, status, dan pesan error.
5. **Halaman yang tidak pernah kosong tanpa penjelasan.** Setiap keadaan kosong (keranjang kosong, pencarian nihil, belum ada pesanan) punya pesan dan jalan keluar.

---

## 4. Arsitektur informasi

### 4.1 Peta situs

```
NusaBrew
├── Beranda
├── Belanja ──────────► Detail Produk ──┬──► Profil Petani
│                                        └──► Tulis Ulasan
├── Petani ───────────► Profil Petani
├── Tentang Kami
├── Keranjang ────────► Checkout ───────► Konfirmasi Pesanan
├── Akun
│   ├── Masuk
│   ├── Daftar
│   ├── Profil ───────┬──► Edit Profil
│   │                 └──► Detail Pesanan ──► Tulis Ulasan
└── [global] Drawer Keranjang
```

### 4.2 Daftar halaman

| # | Halaman | File | Status |
| --- | --- | --- | --- |
| 1 | Beranda | `index.html` | ada — dirapikan |
| 2 | Belanja | `shop.html` | ada — dirombak besar |
| 3 | Detail Produk | `product.html` | ada — dirombak, jadi berbasis data lewat `?id=` |
| 4 | Gabung Jadi Mitra | `mitra.html` | **baru** |
| 5 | Halaman Tidak Ditemukan | `404.html` | **baru** |
| 6 | Keranjang | `cart.html` | ada — dirombak |
| 7 | Checkout | `checkout.html` | ada — dirombak |
| 8 | Konfirmasi Pesanan | `order-success.html` | **baru** |
| 9 | Detail Pesanan | `order-detail.html` | **baru** |
| 10 | Profil Pengguna | `profile.html` | ada |
| 11 | Edit Profil | `edit.html` | ada |
| 12 | Tulis Ulasan | `review.html` | ada |
| 13 | Tentang Kami | `about.html` | ada |
| 14 | Masuk | `login.html` | ada |
| 15 | Daftar | `register.html` | ada |

**Kategori** dan **petani** bukan halaman tersendiri melainkan pranala ke katalog yang sudah difilter: `shop.html?kategori=kopi`, `shop.html?kategori=teh`, dan `shop.html?petani=ridwan`. Tautan kategori ada di footer; kartu kategori khusus di beranda tidak jadi dibangun.

**Mini keranjang** bukan halaman melainkan komponen global di navbar, tersedia di seluruh situs. Spesifikasinya ada di [F5](#f5--keranjang).

### 4.3 Navigasi utama

Navbar berisi: **Beranda · Belanja · Tentang Kami · Jadi Mitra**, lalu di kanan ikon keranjang dengan badge jumlah dan mini keranjangnya, dan area akun — sepasang tombol "Masuk" dan "Daftar" bila belum ada sesi, atau satu ikon profil bila sudah.

"Keranjang" dikeluarkan dari daftar link teks — ia menjadi ikon, sesuai pola marketplace pada umumnya. "Jadi Mitra" mengarah ke halaman untuk petani, mengikuti pola "Mulai Berjualan" di marketplace besar.

**Pencarian tidak ada di navbar.** Kolomnya tinggal di halaman Belanja, tempat hasilnya bisa langsung terlihat dan digabung dengan filter serta pengurutan; menaruhnya di navbar berarti tiap pencarian dari halaman mana pun harus melompat ke Belanja dulu. Halaman 404 punya kolomnya sendiri yang mengirim ke `shop.html?q=`.

---

## 5. Spesifikasi fitur

> **Status.** Seluruh fitur F1–F10 sudah diimplementasikan. Kotak centang di
> bawah sengaja dibiarkan kosong: ia berfungsi sebagai daftar uji terima untuk
> ditelusuri manual satu per satu, bukan sebagai laporan status. Yang sudah
> diverifikasi otomatis dan ditandai selesai ada di [§8](#8-kriteria-keberhasilan).


### F1 — Navigasi global

**Deskripsi.** Header dan footer identik di seluruh situs, dirender dari satu modul JavaScript alih-alih disalin ke 15 berkas HTML.

**User story.** *Sebagai pembeli, saya ingin navigasi yang sama di setiap halaman agar saya tidak pernah tersesat, dan saya ingin melihat isi keranjang saya dari mana saja.*

**Kriteria penerimaan.**
- [ ] Header dan footer dirender oleh `js/ui.js`; tiap halaman hanya memuat `<header id="site-header">` dan `<footer id="site-footer">` yang kosong.
- [ ] Header menempel di atas (sticky) saat halaman digulir.
- [ ] Link halaman aktif ditandai secara visual.
- [ ] Ikon keranjang menampilkan badge berisi total kuantitas barang; badge disembunyikan saat keranjang kosong.
- [ ] Mengklik ikon keranjang membuka drawer, **bukan** berpindah halaman.
- [ ] Di layar ≤640px navigasi berubah menjadi menu hamburger; ikon keranjang tetap terlihat di luar menu.
- [ ] Area akun menampilkan tombol "Masuk" bila tidak ada sesi, atau avatar + nama pengguna bila ada.
- [ ] Footer berisi: ringkasan singkat NusaBrew, link navigasi, kontak, dan copyright.
- [ ] Seluruh navigasi dapat dioperasikan dengan keyboard, termasuk membuka/menutup menu mobile.

---

### F2 — Katalog, pencarian, dan filter

**Deskripsi.** Halaman Belanja berubah dari grid datar 8 produk menjadi katalog yang bisa ditelusuri.

**User story.** *Sebagai pembeli, saya ingin mempersempit katalog berdasarkan jenis, daerah, dan harga agar saya cepat menemukan produk yang saya cari.*

**Kriteria penerimaan.**
- [ ] Grid produk dirender dari katalog yang datang dari server, bukan ditulis manual di HTML.
- [ ] Kolom pencarian mencocokkan nama produk, nama petani, dan daerah asal (tidak peka huruf besar/kecil).
- [ ] Filter jenis, dikelompokkan per kategori (Kopi / Teh) dan diisi otomatis dari data, boleh dicentang lebih dari satu. Kategori sendiri datang lewat `?kategori=`, bukan kontrol di sidebar.
- [x] ~~Pengurutan: Terlaris (baku) dan Rating.~~ **Dilepas.** Baris "Urutkan"
  di atas kisi dihapus seluruhnya, beserta tombol Terlaris, Rating, dan
  pengurutan harga yang sempat ada sebelumnya. Katalognya hanya 20 produk dan
  sudah bisa dipersempit lewat pencarian dan filter jenis; satu baris kendali
  lagi menambah pilihan tanpa menambah jawaban. Kisinya tetap diurutkan
  Terlaris — yang dulu jadi urutan bawaannya — jadi tampilan pertamanya tidak
  berubah.
- [ ] Seluruh filter bisa digabung dan diterapkan tanpa memuat ulang halaman.
- [ ] Jumlah hasil ditampilkan, contoh: "Menampilkan 5 dari 12 produk".
- [ ] Tombol "Atur ulang filter" muncul saat ada filter aktif.
- [ ] Keadaan kosong: ilustrasi/pesan "Produk tidak ditemukan" beserta tombol atur ulang.
- [ ] Di layar ≤1024px panel filter menjadi bisa dilipat (collapsible) atau berupa drawer.
- [ ] Kartu produk menampilkan: gambar, nama, kategori, **nama petani dan daerah**, harga, berat, rating, dan tombol "+ Keranjang".
- [ ] Menekan "+ Keranjang" pada kartu menambahkan produk tanpa meninggalkan halaman, dan memunculkan toast konfirmasi.

---

### F3 — Detail produk

**Deskripsi.** Satu berkas `product.html` yang melayani semua produk melalui parameter URL `?id=`.

**User story.** *Sebagai pembeli, saya ingin tahu persis apa yang saya beli dan siapa yang menanamnya sebelum menambahkannya ke keranjang.*

**Kriteria penerimaan.**
- [ ] Halaman membaca `?id=` dan mencari produk di data; bila tidak ditemukan, tampilkan keadaan "Produk tidak ditemukan" dengan link kembali ke Belanja.
- [ ] Menampilkan: gambar utama, nama, kategori, harga, berat, deskripsi, dan status stok.
- [ ] **Blok ketertelusuran** berisi daerah asal, ketinggian kebun, proses pascapanen, dan masa panen.
- [ ] **Kartu petani** berisi foto, nama, daerah, dan link ke profil petani tersebut.
- [ ] Stepper kuantitas (− / angka / +), minimum 1, maksimum sesuai stok.
- [ ] Tombol "Tambah ke Keranjang" menambahkan sejumlah kuantitas yang dipilih, lalu membuka drawer.
- [ ] Bagian ulasan: rata-rata rating, jumlah ulasan, dan daftar ulasan (nama, bintang, tanggal, teks).
- [ ] Bagian "Produk lain dari petani ini" bila petani punya lebih dari satu produk.
- [ ] Breadcrumb: Beranda › Belanja › [nama produk].

---

### F4 — Latar belakang petani di halaman produk

**Deskripsi.** Cerita petani tidak berdiri sebagai halaman sendiri. Ia menempel pada produk, karena di situlah pembeli sedang mengambil keputusan.

**User story.** *Sebagai pembeli, saat saya membuka sebuah produk saya ingin langsung tahu siapa yang menanamnya dan bagaimana kebunnya dikelola — tanpa harus pindah halaman.*

**Kriteria penerimaan.**
- [ ] Setiap halaman detail produk memuat bagian **"Di Balik Produk Ini"** berisi: foto kebun, nama petani, badge "Petani Mitra sejak {tahun}", daerah, praktik bertani, dan jumlah produknya di NusaBrew.
- [ ] Cerita lengkap petani (`cerita`) tampil sebagai teks panjang dengan lebar baris nyaman.
- [ ] Kutipan petani (`kutipan`) tampil sebagai pull quote bergaris emas.
- [ ] Tiga kartu `praktikDetail` menjelaskan cara bertaninya.
- [ ] Ada CTA **"Lihat Semua Produk dari {nama}"** menuju `shop.html?petani=<id>`.
- [ ] Petani tanpa foto kebun memakai avatar berinisial, bukan gambar rusak.
- [ ] `alt` gambar menyebut kebun, bukan wajah — berkas di `assets/kebun/` adalah foto kebun, bukan potret orang tertentu.
- [ ] Setiap kartu produk di seluruh situs tetap mencantumkan nama petani dan daerahnya.

*Filter katalog per petani*
- [ ] `shop.html?petani=<id>` menyaring katalog ke produk petani tersebut.
- [ ] Chip filter aktif memakai nama petani dan bisa dilepas.
- [ ] Baris jumlah hasil menyebut nama dan daerah petani.
- [ ] Id petani yang tidak valid diabaikan — katalog tetap tampil penuh, tidak jadi kosong tanpa penjelasan.

### F5 — Keranjang

**Deskripsi.** State keranjang yang benar-benar berfungsi, disimpan di basis data, dengan satu sumber kebenaran untuk badge navbar, mini keranjang, halaman keranjang, dan ringkasan checkout. Keranjang menempel pada akun: tanpa sesi ia selalu kosong, dan tamu yang menambah barang ditawari masuk lebih dulu lewat dialog.

**User story.** *Sebagai pembeli, saya ingin keranjang saya bertahan saat saya berpindah halaman, dan saya ingin totalnya benar.*

**Kriteria penerimaan.**

*State*
- [ ] Keranjang tersimpan di server, satu baris per (pengguna, produk), dan setiap rutenya menyaring dengan `userId` dari **sesi** — bukan dari apa pun yang dikirim klien.
- [ ] Menambahkan produk yang sudah ada di keranjang menambah kuantitasnya, bukan membuat baris baru.
- [ ] Setiap perubahan keranjang memicu pembaruan badge navbar, mini keranjang, dan halaman keranjang bila terbuka.
- [ ] Semua penulisan/pembacaan `localStorage` yang tersisa (email "ingat saya" dan salinan data pengguna untuk menggambar navbar) dibungkus `try/catch` agar mode privat tidak merusak halaman.

*Mini keranjang di navbar*
- [ ] Panel gantung di bawah ikon keranjang — bukan drawer samping seperti rancangan awal.
- [ ] Menampilkan paling banyak empat baris: gambar kecil, nama, petani, berat, dan `qty × harga`; sisanya diringkas jadi "+n produk lainnya".
- [ ] Isinya ringkasan saja. Mengubah jumlah dan menghapus barang dilakukan di halaman keranjang, dituju lewat tautan "Lihat".
- [ ] Terbuka lewat hover, klik, dan fokus papan ketik; tertutup lewat Escape, klik di luar, dan kursor yang menjauh.
- [ ] Tidak mengunci halaman: tirainya `pointer-events: none`, dan `body` tetap bisa digulir.
- [ ] Keadaan kosong: "Keranjangmu Kosong" + tombol "Mulai Belanja".

*Halaman keranjang*
- [ ] Tabel/daftar seluruh barang dengan kolom: produk (gambar + nama + petani), harga satuan, kuantitas, subtotal, hapus.
- [ ] Ringkasan berisi subtotal, ongkos kirim, dan total — **seluruhnya dihitung dari state**.
- [ ] Tiap baris punya centang; hanya yang tercentang yang ikut dibayar, dan seluruh angka ringkasan dihitung dari baris tercentang itu.
- [ ] Tombol "Lanjut ke Checkout" nonaktif saat tidak ada satu pun baris yang tercentang.
- [ ] Link "Lanjut belanja" kembali ke katalog.

---

### F6 — Checkout

**Deskripsi.** Checkout untuk pembeli yang sudah masuk: penerima diambil dari buku alamat, jenis pengiriman dipilih per produk, dan ringkasan pesanan mencerminkan isi keranjang.

**User story.** *Sebagai pembeli, saya ingin menyelesaikan pesanan dengan yakin bahwa yang saya bayar sesuai dengan yang saya pilih, tanpa mengetik ulang data yang sudah pernah saya isi.*

**Kriteria penerimaan.**
- [ ] Checkout hanya terbuka untuk pembeli yang sudah masuk; tanpa sesi ia dialihkan ke `login.html?next=checkout.html` dan kembali ke checkout sesudah masuk.
- [ ] Ringkasan pesanan dirender dari state keranjang, dengan total harga, ongkir, dan total tagihan yang dihitung.
- [ ] Membuka checkout dengan keranjang kosong akan mengalihkan ke `cart.html`.
- [ ] Tiga bagian: Alamat Pengiriman, Barang & Pengiriman, Metode Pembayaran. Tidak ada isian data diri — penerima datang dari buku alamat.
- [ ] Alamat tersimpan bisa diubah, ditambah, dan ditukar lewat dialog; pembeli yang belum punya alamat harus menambahkannya dulu sebelum pesanan bisa dibuat.
- [ ] Persis satu alamat berstatus utama, dan alamat itulah yang terpilih lebih dulu di checkout.
- [ ] Tiap produk memilih jenis pengirimannya sendiri (Hemat, Reguler, Ekspres); ongkir dihitung per kiriman dan gratis di atas ambang belanja.
- [ ] Empat metode pembayaran dengan logo aslinya: QRIS (menampilkan kode QR), Transfer Bank (memilih BCA, Mandiri, BRI, atau BNI), Kartu Kredit, dan COD.
- [ ] Rincian tiap metode (kode QRIS, daftar bank, isian kartu) hanya tampil untuk metode yang sedang dipilih; transfer bank tidak bisa dikirim tanpa memilih bank.
- [ ] Validasi sisi klien per-isian dengan pesan error inline di bawah isian bersangkutan — **bukan `alert()`**.
- [ ] Aturan validasi alamat: nama wajib; telepon berformat Indonesia; alamat, kota, provinsi, kode pos wajib. Metode pembayaran wajib dipilih; nomor kartu 13–16 digit bila relevan.
- [ ] Isian yang gagal validasi mendapat penanda visual dan `aria-invalid`, dan fokus melompat ke isian bermasalah pertama.
- [ ] Pengiriman yang berhasil membuat objek pesanan, mengosongkan keranjang, lalu mengalihkan ke `order-success.html?id=`.
- [ ] Ringkasan pesanan menempel (sticky) di sisi kanan pada layar lebar, dan pindah ke atas form pada layar sempit.

---

### F7 — Pesanan dan pelacakan

**Deskripsi.** Alur setelah pembelian: konfirmasi, riwayat, dan pelacakan status.

**User story.** *Sebagai pembeli, saya ingin tahu pesanan saya sudah sampai tahap mana.*

**Kriteria penerimaan.**

*Konfirmasi (`order-success.html`)*
- [ ] Menampilkan nomor pesanan, tanggal, daftar barang, total, dan alamat pengiriman.
- [ ] Menampilkan perkiraan waktu tiba.
- [ ] Dua tombol: "Lacak Pesanan" (ke detail pesanan) dan "Lanjut Belanja".

*Pembelian (di `profile.html#pembelian`)*
- [ ] Tujuh tab status: Semua, Belum Bayar, Dikemas, Dikirim, Selesai, Dibatalkan, Pengembalian.
- [ ] Pencarian per nomor pesanan atau nama produk.
- [ ] Kartu pesanan berisi nomor, tanggal, barang beserta petani dan jenis pengirimannya, total, dan pil status.
- [ ] QRIS dan transfer bank memberi tenggat bayar 10 menit dengan hitungan mundur; lewat tenggat, pesanan batal sendiri.
- [ ] Tombol per status: Bayar Sekarang dan Batalkan (Belum Bayar) · Batalkan (Dikemas) · Pesanan Diterima (Dikirim) · Beri Ulasan, Beli Lagi, Ajukan Pengembalian (Selesai) · Beli Lagi (Dibatalkan).
- [ ] Pembatalan hanya mungkin selama status Belum Bayar atau Dikemas.
- [ ] Keadaan kosong bila belum ada pesanan pada tab yang dipilih.

*Detail pesanan (`order-detail.html`)*
- [ ] Membaca `?id=`; menampilkan keadaan tidak ditemukan bila id tidak valid.
- [ ] **Pelacak status 4 langkah:** Pembayaran → Dikemas → Dikirim → Selesai, dengan langkah yang sudah dilalui ditandai dan langkah saat ini disorot. Pesanan yang dibatalkan atau sedang dikembalikan menampilkan keterangan alasannya, bukan pelacak.
- [ ] Rincian barang, rincian biaya, alamat pengiriman, dan metode pembayaran.
- [ ] Tombol "Beri Ulasan" per barang, muncul hanya bila status pesanan sudah "Selesai", menuju `review.html?order=&product=`.

---

### F8 — Akun

**Deskripsi.** Masuk, daftar, dan edit profil dengan validasi nyata dan sesi tersimulasi.

**User story.** *Sebagai pembeli, saya ingin punya akun agar riwayat pesanan dan data pengiriman saya tersimpan.*

**Kriteria penerimaan.**
- [ ] Form masuk: email + kata sandi, dengan validasi inline dan pesan error yang jelas.
- [ ] Form daftar: nama, telepon, email, kata sandi, konfirmasi kata sandi. Tanggal lahir tidak diminta saat mendaftar — isiannya ada di panel Akun Saya, supaya pendaftaran tetap pendek.
- [ ] Konfirmasi kata sandi harus cocok; ketidakcocokan ditampilkan inline.
- [ ] Kata sandi minimal 8 karakter, dengan indikator kekuatan sederhana.
- [ ] Ada tombol untuk menampilkan/menyembunyikan kata sandi.
- [ ] Sesi ada di server (cookie httpOnly + tabel `session`); navbar mencerminkan status login. Kata sandi di-hash argon2id dan tidak pernah ikut terkirim ke klien.
- [ ] Ada aksi "Keluar" di area akun.
- [ ] Halaman profil punya dua menu saja: Akun Saya dan Pembelian, dipilih lewat hash (`#akun`, `#pembelian`).
- [ ] Panel Akun Saya: foto profil (maksimum 1 MB, .JPG/.JPEG/.PNG) di kiri; Ubah Biodata Diri (nama, tanggal lahir, jenis kelamin) dan Ubah Kontak (email, nomor HP) di kanan.
- [ ] Tiap data diubah lewat dialog satu isian dengan validasi inline dan toast konfirmasi, bukan `alert()`.
- [ ] Duplikasi `id="password"` pada dua isian di `edit.html` versi lama diperbaiki — setiap isian punya `id` unik dan `<label for>` yang benar.
- [ ] Halaman Masuk dan Daftar memakai header sederhana (logo saja) tanpa navigasi penuh.

---

### F9 — Ulasan

**Deskripsi.** Pembeli menulis ulasan untuk produk yang sudah diterima, dan ulasan itu muncul di halaman produk.

**User story.** *Sebagai pembeli, saya ingin membagikan pengalaman saya agar pembeli lain dan petaninya mendapat masukan.*

**Kriteria penerimaan.**
- [ ] Rating berupa lima bintang yang bisa diklik dan dioperasikan keyboard — **bukan `<select>`** seperti versi lama.
- [ ] Bintang menampilkan pratinjau saat kursor melewatinya (hover).
- [ ] Isian teks ulasan dengan penghitung karakter, minimal 10 karakter.
- [ ] Ringkasan produk yang sedang diulas ditampilkan di atas form.
- [ ] Pengiriman menyimpan ulasan, menampilkan toast, lalu kembali ke detail pesanan.
- [ ] Ulasan yang tersimpan muncul di halaman detail produk dan ikut memengaruhi rata-rata rating.
- [ ] Produk yang sudah diulas dalam satu pesanan menampilkan "Sudah diulas" alih-alih tombol ulasan.

---

### F10 — FAQ

> **Status: tidak dipasang.** Bagian FAQ dilepas dari halaman. Datanya (`FAQ` di `js/data.js`), komponen akordeonnya, dan perendernya di `js/about.js` masih utuh dan dijaga null — markup-nya ada di `_old/tentang-faq.html` dan tinggal ditempel ke `about.html` dengan `id="faq-list"` untuk menghidupkannya kembali.

**Deskripsi.** Akordeon pertanyaan umum, menjawab keberatan yang wajar muncul sebelum orang membeli dari marketplace yang belum mereka kenal.

**User story.** *Sebagai pembeli baru, saya ingin jawaban cepat atas pertanyaan saya tanpa harus menghubungi siapa pun.*

**Kriteria penerimaan.**
- [ ] Lima pertanyaan, satu terbuka secara baku.
- [ ] Hanya satu jawaban terbuka pada satu waktu.
- [ ] Dapat dioperasikan keyboard dengan `aria-expanded` dan `aria-controls` yang benar.
- [ ] Pertanyaan yang dimuat: keaslian produk dari petani, cara kerja pengiriman, jaminan kualitas, cara petani menerima pembayaran, dan cara melacak pesanan.

---

### F11 — Gabung Jadi Mitra Petani

**Deskripsi.** Halaman untuk petani, bukan pembeli. Seluruh situs selama ini menghadap pembeli, padahal misi produknya adalah memberdayakan petani — halaman ini memberi mereka jalan masuk.

**User story.** *Sebagai petani kopi atau teh, saya ingin tahu apa untungnya gabung dan bagaimana cara memulainya, lalu bisa langsung menghubungi tim NusaBrew.*

**Kriteria penerimaan.**
- [ ] **Tanpa formulir.** Konversinya adalah menghubungi, bukan mengisi borang — supaya pembicaraan bisa langsung dua arah.
- [ ] Menjelaskan manfaat gabung dalam empat poin, satu di antaranya beraksen emas.
- [ ] Menjelaskan prosesnya dalam empat langkah.
- [ ] Menjelaskan tiga syarat sederhana.
- [ ] Blok kontak berisi tautan WhatsApp (`wa.me`), email (`mailto:`), dan telepon (`tel:`) yang berfungsi, plus alamat.
- [ ] Tautan WhatsApp membawa teks pesan awal yang sudah terisi.
- [ ] Data kontak berasal dari satu konstanta `KONTAK` di `js/data.js`, dipakai bersama footer dan halaman Tentang Kami.

---

### F12 — Halaman tidak ditemukan

**Kriteria penerimaan.**
- [ ] `404.html` memakai header dan footer yang sama dengan halaman lain.
- [ ] Menyediakan kolom pencarian yang mengarah ke `shop.html?q=` dan tautan cepat ke katalog, beranda, dan halaman mitra.
- [ ] Diberi `<meta name="robots" content="noindex">`.
- [ ] **Catatan:** halaman ini tidak muncul otomatis saat dibuka lewat `file://` maupun `python3 -m http.server` — keduanya tidak punya konfigurasi halaman error. Ia aktif otomatis bila situs dipasang di GitHub Pages (mengenali `404.html` di root) atau hosting lain yang dikonfigurasi.

---

## 6. Konten dan model data

### 6.1 Sumber data

| Data | Dulu | Sekarang |
| --- | --- | --- |
| Produk, petani, ulasan awal | larik di `js/data.js` | tabel `products`, `farmers`, `reviews` |
| Opsi pengiriman | larik di `js/data.js` | tabel `shipping_options` |
| Sesi | objek di `localStorage` | tabel `session` + cookie httpOnly |
| Keranjang | satu kunci `localStorage` global | tabel `cart_items`, per `userId` |
| Alamat | satu kunci `localStorage` | tabel `addresses`, per `userId` |
| Pesanan & ulasan | satu kunci `localStorage` | tabel `orders`, `order_items`, `reviews` |
| Tim, testimoni, kontak, FAQ | larik di `js/data.js` | **tetap di `js/data.js`** — itu naskah, bukan data |

Seluruh baris pertama diambil dalam **satu** permintaan `GET /api/bootstrap` di
awal tiap halaman dan disimpan di cache di memori peramban (`js/store.js`).
Karena itu seluruh pembacaan di `js/*.js` tetap sinkron persis seperti dulu —
`getProduk()`, `Cart.items()`, `Orders.all()` tidak menyentuh jaringan sama
sekali. Yang async hanya penulisan.

### 6.2 Bentuk objek

```js
// Produk
{
  id: "kopi-gayo",
  nama: "Biji Kopi Gayo",
  kategori: "kopi",            // "kopi" | "teh"
  harga: 60000,                // angka murni, diformat saat ditampilkan
  berat: "100 gr",
  gambar: "assets/produk/kopi-gayo.webp",
  deskripsi: "...",
  petaniId: "pak-ridwan",
  asal: "Aceh Tengah, Aceh",
  ketinggian: "1.400 mdpl",
  proses: "Semi-washed",
  panen: "Juni 2025",
  rating: 4.8,
  jumlahUlasan: 24,
  stok: 40
}

// Petani
{
  id: "pak-ridwan",
  nama: "Pak Ridwan",
  foto: "assets/kebun/petani-kopi.jpg",
  daerah: "Aceh Tengah, Aceh",
  sejakTahun: 2018,
  praktik: "Organik, naungan alami",
  kutipan: "...",              // satu kalimat untuk kartu
  cerita: "..."                // paragraf panjang untuk halaman profil
}

// Item keranjang (tabel cart_items; bentuk yang sama dikirim /api/bootstrap)
{ productId: "kopi-gayo", qty: 2, pilih: true }

// Pesanan (tabel orders + order_items)
{
  id: "NB-10234",
  tanggal: "2026-08-24",
  items: [{ productId, nama, harga, qty }],
  subtotal: 216000,
  ongkir: 20000,
  total: 236000,
  status: "dikirim",           // belum-bayar | dikemas | dikirim | selesai
                               //   + dua jalur keluar: dibatalkan, pengembalian
                               // 'dikirim' hanya bisa diberikan admin atau
                               // tugas terjadwal — lihat BACKEND.md §5
  pengiriman: { nama, telepon, alamat, kota, provinsi, kodePos },
  pembayaran: "transfer-bank"
}

// Ulasan (tabel reviews). orderId null = ulasan bawaan katalog; yang punya
// orderId berasal dari pembelian sungguhan dan mendapat lencana
// "Pembeli terverifikasi".
{ id, productId, orderId, nama, rating, teks, tanggal }
```

### 6.3 Aturan penulisan dan format

| Hal | Aturan | Contoh |
| --- | --- | --- |
| Bahasa | Bahasa Indonesia untuk seluruh antarmuka | "Tambah ke Keranjang", bukan "Add to Cart" |
| Rupiah | `Rp` + pemisah titik, tanpa spasi, tanpa desimal | `Rp45.000` |
| Tanggal | Tanggal + nama bulan + tahun | `12 Mei 2025` |
| Nomor pesanan | Prefiks `NB-` diikuti lima digit | `NB-10234` |
| Berat | Angka + spasi + satuan | `100 gr` |
| Nada | Hangat dan langsung, sapaan "kamu", bukan bahasa korporat | "Keranjang kamu masih kosong" |

### 6.4 Katalog awal

Delapan produk yang sudah ada dipertahankan (Arabica, Robusta, Gayo, Toraja, Teh Hijau, Teh Hitam, Oolong, Jasmine), masing-masing dipetakan ke seorang petani dan daerah asal. Idealnya ditambah hingga 12 produk agar filter dan pengurutan terasa bermakna. Rekomendasi: **6 petani**, sehingga sebagian petani punya lebih dari satu produk dan bagian "Produk lain dari petani ini" ada isinya.

---

## 7. Di luar lingkup

Tidak dikerjakan pada rework ini, dicatat agar batasannya jelas:

- Backend, database, atau API sungguhan
- Pemrosesan pembayaran sungguhan
- Dashboard petani (login petani, kelola produk, lihat pesanan masuk)
- Wishlist / produk favorit
- Pengalih bahasa (situs berbahasa Indonesia saja)
- Mode gelap
- Notifikasi email atau WhatsApp
- Perhitungan ongkir sungguhan per wilayah (dipakai tarif tetap)
- Kupon dan diskon

---

## 8. Kriteria keberhasilan

Rework dianggap selesai bila seluruh butir berikut terpenuhi:

**Fungsional**
- [x] Setiap halaman di [§4.2](#42-daftar-halaman) ada dan saling terhubung sesuai peta situs.
- [x] Beranda memuat 14 bagian sesuai cetak biru di [DESIGN.md](DESIGN.md) §7.1.
- [x] Alur ujung ke ujung berjalan: cari produk → buka detail → tambah ke keranjang → drawer → halaman keranjang → checkout → konfirmasi → detail pesanan → tulis ulasan.
- [x] Tidak ada satu pun total atau angka keranjang yang di-hardcode.
- [x] Keranjang bertahan setelah halaman dimuat ulang.
- [x] Filter, pencarian, dan pengurutan berfungsi dan bisa digabung.

**Teknis**
- [x] Nol error di console pada seluruh 15 halaman.
- [x] Header dan footer bersumber dari satu modul, tidak disalin manual.
- [x] Data produk dan petani hanya didefinisikan di satu tempat.

**Kualitas**
- [x] Setiap halaman rapi di lebar 360px, 768px, dan 1280px.
- [x] Seluruh teks antarmuka berbahasa Indonesia.
- [x] Tidak ada `alert()` yang tersisa — diganti validasi inline dan toast.
- [x] Seluruh gambar punya `alt` yang bermakna.
- [x] Navigasi, drawer, stepper, dan rating bintang bisa dioperasikan dengan keyboard.
- [x] Kontras teks memenuhi WCAG AA (lihat [DESIGN.md](DESIGN.md) §2).

---

## 9. Urutan pengerjaan yang disarankan

| Tahap | Isi | Alasan |
| --- | --- | --- |
| 0 | Fondasi: `tokens.css`, `base.css`, `data.js`, `storage.js`, `ui.js` (header/footer) | Semua hal lain bergantung padanya |
| 1 | Belanja + Detail Produk | Inti marketplace |
| 2 | Keranjang: state, drawer, halaman keranjang | Fitur dengan risiko tertinggi |
| 3 | Checkout + Konfirmasi + Detail Pesanan | Menutup alur pembelian |
| 4 | Petani + Profil Petani | Pembeda produk |
| 5 | Akun, Profil, Edit, Ulasan | Fitur pendukung |
| 6 | Beranda + Tentang Kami | Terakhir, karena memakai komponen yang sudah jadi |

Tahap 0–6 di atas adalah pengerjaan front-end, dan sudah selesai. Pemindahan ke
server dikerjakan sesudahnya dalam sepuluh fase sendiri — daftarnya, beserta
alasan tiap keputusannya, ada di [BACKEND.md](BACKEND.md).

---

*Dokumen ini menetapkan **apa** yang dibangun. Untuk **bagaimana tampilannya**, lihat [DESIGN.md](DESIGN.md); untuk **bagaimana servernya bekerja**, lihat [BACKEND.md](BACKEND.md).*
