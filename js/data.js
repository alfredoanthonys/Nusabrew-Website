/* ==========================================================================
   NusaBrew — Sumber Data
   Katalog — produk, petani, ulasan, opsi pengiriman — datang dari server lewat
   satu permintaan /api/bootstrap di awal tiap halaman (lihat js/store.js).
   Sampai Fase 4 isinya ditulis tangan di berkas ini; yang tersisa sekarang cuma
   wadahnya, ditambah naskah yang memang bukan data (tim, testimoni, kontak,
   FAQ) dan fungsi bantu pencarian yang dipakai seluruh halaman.

   Larik di bawah sengaja `let`, bukan `const`: js/store.js yang mengisinya
   sesudah jawaban server tiba. Deklarasi tingkat atas di skrip klasik berbagi
   satu lingkup leksikal, jadi berkas lain bisa menugasinya tanpa perlu
   menggantungkannya di window.

   Yang membaca larik ini SELALU boleh menganggapnya sinkron: NB.bootstrap()
   sudah ditunggu di awal tiap modul halaman sebelum satu baris pun digambar.
   ========================================================================== */

/** Katalog produk. Diisi NB.bootstrap(). */
let PRODUK = [];

/** Profil petani mitra, lengkap dengan praktikDetail. Diisi NB.bootstrap(). */
let PETANI = [];

/** SELURUH ulasan: yang bawaan katalog (orderId null) dan yang datang dari
 *  pembelian sungguhan. Keduanya dipisah getUlasanAwal() dan Reviews.forProduct(),
 *  jadi halaman produk tetap bisa memberi lencana "Pembeli terverifikasi" hanya
 *  pada yang kedua. Diisi NB.bootstrap(). */
let ULASAN = [];

/* Tim inti NusaBrew. Seperti data lain di proyek ini, isinya contoh untuk
   keperluan demonstrasi — lihat catatan di halaman Tentang Kami. */
const TIM = [
  { nama: 'Anindya Rahmawati', peran: 'Pendiri & CEO',
    foto: 'assets/orang/tim-anindya.jpg?v=273' },
  { nama: 'Bagas Mahendra',    peran: 'Kepala Kemitraan Petani',
    foto: 'assets/orang/tim-bagas.jpg?v=273' },
  { nama: 'Yusuf Alamsyah',    peran: 'Kepala Teknologi',
    foto: 'assets/orang/tim-yusuf.jpg?v=273' },
  { nama: 'Reza Firmansyah',   peran: 'Kepala Operasi',
    foto: 'assets/orang/tim-reza.jpg?v=273' },
  { nama: 'Sekar Ayu Pramesti', peran: 'Kepala Kurasi & Mutu',
    foto: 'assets/orang/tim-sekar.jpg?v=273' }
];

const TESTIMONI = [
  { nama: 'Slamet Riyanto', peran: 'Pemilik Kedai Kopi · Bandung', foto: 'assets/orang/testimoni-1.jpg?v=273',
    teks: 'Biji kopi yang saya beli di sini benar-benar berkualitas premium. Rasanya kuat, aromanya khas, dan harganya jauh lebih masuk akal karena langsung dari petani.' },
  { nama: 'Lina Marlina', peran: 'Pecinta Teh Rumahan · Yogyakarta', foto: 'assets/orang/testimoni-2.jpg?v=273',
    teks: 'Saya sudah beberapa kali beli teh lewat NusaBrew dan selalu puas. Bukan cuma rasanya, tapi saya juga senang karena tahu uang saya sampai ke petaninya.' },
  { nama: 'Rudi Hartono', peran: 'Distributor Kopi & Teh · Surabaya', foto: 'assets/orang/testimoni-3.jpg?v=273',
    teks: 'Pelayanannya cepat dan informasinya jelas. Saya suka karena bisa memilih langsung dari petani yang berbeda, dan kualitasnya selalu terjaga.' },
  { nama: 'Maya Anggraini', peran: 'Pemilik Toko Oleh-oleh · Malang', foto: 'assets/orang/testimoni-4.jpg?v=273',
    teks: 'Pelanggan saya sering menanyakan asal kopinya, dan sekarang saya bisa menjawab lengkap sampai nama kebunnya. Itu yang membuat mereka kembali lagi.' }
];

/* Kontak: satu definisi, dipakai footer (ui.js), Tentang Kami (about.js),
   dan halaman mitra (mitra.js). Placeholder — ganti sebelum dipakai sungguhan. */
const KONTAK = {
  email:    'info@nusabrew.id',
  telepon:  '+62 812-3456-7890',
  waNomor:  '6281234567890',
  telHref:  '+6281234567890',
  alamat:   'Jl. Raya Kopi No. 88, Bandung, Jawa Barat'
};

const FAQ = [
  { q: 'Apakah produknya benar-benar langsung dari petani?',
    a: 'Ya. Setiap produk di NusaBrew terhubung ke satu petani yang bisa kamu lihat profilnya lengkap dengan daerah, ketinggian kebun, dan cara bertaninya. Tidak ada produk yang tampil tanpa identitas petaninya.' },
  { q: 'Bagaimana cara pengirimannya?',
    a: 'Pesanan dikemas oleh petani atau kelompok taninya, lalu dikirim melalui jasa ekspedisi ke alamat kamu. Waktu tiba biasanya 2–5 hari kerja tergantung daerah tujuan. Status pengiriman bisa dipantau dari halaman detail pesanan.' },
  { q: 'Bagaimana kualitasnya dijaga?',
    a: 'Setiap petani mitra melewati proses kurasi sebelum bergabung, dan setiap lot panen dicicipi sebelum dijual. Kalau produk yang kamu terima tidak sesuai deskripsi, kamu bisa melaporkannya dalam 7 hari setelah pesanan sampai.' },
  { q: 'Berapa bagian yang diterima petani?',
    a: 'Petani menetapkan sendiri harga produknya dan menerima sebagian besar dari nilai penjualan. NusaBrew hanya mengambil biaya operasional platform, jauh lebih kecil daripada margin yang biasa diambil rantai perantara.' },
  { q: 'Bagaimana cara melacak pesanan saya?',
    a: 'Setelah pesanan dibuat, buka menu profil lalu pilih pesanan yang ingin dilihat. Di halaman detail pesanan ada pelacak status empat tahap: pembayaran, dikemas, dikirim, dan selesai.' }
];


/* --- Opsi pengiriman ------------------------------------------------------
   Dipilih per produk di checkout, seperti marketplace pada umumnya: satu
   pesanan bisa berisi barang dari beberapa petani, dan tiap kiriman berangkat
   sendiri-sendiri. Daftarnya datang dari tabel shipping_options lewat
   NB.bootstrap(); nilai di bawah cuma cadangan supaya halaman tetap bisa
   digambar kalau server tidak terjangkau. */
let PENGIRIMAN = [
  { id: 'hemat',   nama: 'Hemat',   estimasi: '5–7 hari', tarif: 12000 },
  { id: 'reguler', nama: 'Reguler', estimasi: '2–4 hari', tarif: 20000 },
  { id: 'ekspres', nama: 'Ekspres', estimasi: '1–2 hari', tarif: 35000 }
];

/* Tiga aturan yang harus sama persis di peramban dan di server: mana opsi
   pengiriman bakunya, di atas berapa ongkirnya gratis, dan berapa lama tenggat
   bayarnya. Server mengirim ketiganya di /api/bootstrap dan store.js
   menimpanya di sini — yang tertulis di bawah cuma nilai awal supaya halaman
   tidak kosong sebelum jawabannya tiba. Server tetap yang menghitung tagihan
   dan menegakkan tenggatnya; angka di layar cuma untuk ditampilkan.

   BATAS_BAYAR_MENIT dipakai halaman checkout untuk menulis berapa lama kode
   QRIS berlaku. Sebelum ini angkanya ditulis tangan di checkout.html sebagai
   "24 jam" sementara tenggat sesungguhnya 10 menit — pembeli membaca janji
   yang tidak pernah ditepati sistem. */
let PENGIRIMAN_BAKU = 'reguler';
let ONGKIR_GRATIS = 250000;
let BATAS_BAYAR_MENIT = 10;

function getPengiriman(id) {
  return PENGIRIMAN.find(p => p.id === id) || PENGIRIMAN.find(p => p.id === PENGIRIMAN_BAKU) || PENGIRIMAN[0];
}

/* --- Fungsi bantu pencarian data ---------------------------------------- */
function getProduk(id)      { return PRODUK.find(p => p.id === id) || null; }
function getPetani(id)      { return PETANI.find(p => p.id === id) || null; }
function getPetaniProduk(petaniId) { return PRODUK.filter(p => p.petaniId === petaniId); }

/* Ulasan bawaan katalog: yang tidak lahir dari pembelian, jadi tidak punya
   nomor pesanan. Pasangannya Reviews.forProduct() di storage.js, yang
   mengembalikan justru yang punya — halaman produk dan ratingProduk()
   menggabungkan keduanya. */
function getUlasanAwal(productId) {
  return ULASAN.filter(u => u.productId === productId && !u.orderId);
}

/**
 * Daftar jenis dalam satu kategori, urut menurun berdasarkan jumlah produk.
 * Dipakai sidebar Belanja: satu judul kategori, lalu jenisnya di bawahnya.
 */
function getJenisList(kategori) {
  const dalam = PRODUK.filter(p => p.kategori === kategori);
  const jenis = [...new Set(dalam.map(p => p.jenis))];
  return jenis
    .map(j => ({ jenis: j, jumlah: dalam.filter(p => p.jenis === j).length }))
    .sort((a, b) => b.jumlah - a.jumlah || a.jenis.localeCompare(b.jenis, 'id'));
}

/** Daftar daerah unik untuk mengisi filter, diurutkan abjad. */
function getDaerahList() {
  return [...new Set(PRODUK.map(p => p.asal))].sort((a, b) => a.localeCompare(b, 'id'));
}
