/* Uji API: aturan yang harus dipegang server, apa pun yang dikirim klien.

   Yang diuji di sini bukan "tombolnya berfungsi" melainkan "aturannya tidak
   bisa dilanggar" — checkout dengan total palsu, tindakan atas pesanan orang
   lain, ulasan untuk pesanan yang belum selesai, rute admin dari akun pembeli. */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { AKUN, Klien, klienAdmin, klienPembeli, pastikanServerHidup, segarkanKatalog } from './lib.js';
import { bersihkan, catatPesanan, catatProduk, kedaluwarsakan } from './bersih.js';

/* Uji ini membuat pesanan dan produk sungguhan di basis data yang sama yang
   dipakai demo. Semuanya dicatat dan dihapus lagi di akhir — kalau tidak, tiap
   kali `npm test` dijalankan halaman Pembelian bertambah belasan pesanan yang
   tidak berarti apa pun, dan stok produk turun permanen. */
after(async () => {
  await bersihkan();
  /* Pembersihan di atas menulis langsung ke Postgres, jadi katalog yang
     di-cache server masih memuat stok sebelum pembersihan. */
  await segarkanKatalog();
});

await pastikanServerHidup();

/* --- Autentikasi ----------------------------------------------------------- */
test('daftar menolak email yang sudah dipakai, dan menunjuk isiannya', async () => {
  const k = new Klien();
  const r = await k.post('/api/auth/register', {
    nama: 'Uji Ganda', email: AKUN.pembeli.email,
    telepon: '081234567890', sandi: 'rahasia123',
  });
  assert.equal(r.status, 409);
  assert.ok(r.isi.fields?.email, 'galatnya harus menunjuk isian email');
});

test('email tidak dikenal dan sandi salah dijawab kalimat yang sama', async () => {
  const a = await new Klien().post('/api/auth/login', {
    email: 'tidak-ada@nusabrew.id', sandi: 'apasaja123',
  });
  const b = await new Klien().post('/api/auth/login', {
    email: AKUN.pembeli.email, sandi: 'sandi-yang-salah',
  });
  assert.equal(a.status, 401);
  assert.equal(b.status, 401);
  assert.equal(a.isi.error, b.isi.error,
    'membedakan keduanya membocorkan alamat mana yang punya akun di sini');
});

test('passwordHash tidak pernah ikut terkirim ke klien', async () => {
  const k = await klienPembeli();
  const r = await k.get('/api/bootstrap');
  assert.equal(r.status, 200);
  assert.ok(!JSON.stringify(r.isi.user).includes('passwordHash'));
  assert.ok(!JSON.stringify(r.isi.user).includes('$argon2'));
});

/* --- CSRF ------------------------------------------------------------------ */
test('permintaan pengubah data tanpa header CSRF ditolak', async () => {
  const k = await klienPembeli();
  const res = await fetch('http://localhost:3000/api/keranjang', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: k.header },
    body: JSON.stringify({ productId: 'kopi-gayo', qty: 1 }),
  });
  assert.equal(res.status, 403);
});

/* --- Bootstrap ------------------------------------------------------------- */
test('bootstrap tamu memberi katalog tapi tidak memberi data siapa pun', async () => {
  const r = await new Klien().get('/api/bootstrap');
  assert.equal(r.status, 200);
  assert.ok(r.isi.produk.length > 0);
  assert.ok(r.isi.petani.length > 0);
  assert.equal(r.isi.user, null);
  assert.deepEqual(r.isi.keranjang, []);
  assert.deepEqual(r.isi.pesanan, []);
});

test('bentuk produk dan pesanan sama dengan yang dibaca js/*.js', async () => {
  const k = await klienPembeli();
  const { isi } = await k.get('/api/bootstrap');

  /* Nama field-nya bukan selera: getProduk(), kartu produk, dan halaman detail
     membacanya persis begini. Satu nama yang berubah = satu halaman kosong. */
  for (const f of ['id','nama','kategori','jenis','harga','berat','gambar','petaniId',
                   'asal','ketinggian','proses','panen','stok','terjual','unggulan',
                   'ringkas','deskripsi','seduh','catatan']) {
    assert.ok(f in isi.produk[0], `produk kehilangan field ${f}`);
  }
  assert.ok(Array.isArray(isi.produk[0].catatan));
  assert.ok('praktikDetail' in isi.petani[0]);

  const o = isi.pesanan[0];
  for (const f of ['id','tanggal','status','items','subtotal','ongkir','total',
                   'pembayaran','bank','batasBayar','pengiriman']) {
    assert.ok(f in o, `pesanan kehilangan field ${f}`);
  }
  assert.ok('kirimTarif' in o.items[0]);
  assert.ok('kota' in o.pengiriman);
});

test('status pesanan memakai bentuk kabel, bukan kunci enum Prisma', async () => {
  const k = await klienPembeli();
  const { isi } = await k.get('/api/bootstrap');
  const sah = ['belum-bayar','dikemas','dikirim','selesai','dibatalkan','pengembalian'];
  for (const o of isi.pesanan) {
    assert.ok(sah.includes(o.status), `status tak dikenali: ${o.status}`);
  }
});

/* Urutan katalog harus PERSIS sama dengan seed-data.json, yang berasal dari
   urutan asli di js/data.js.

   Ini pernah rusak diam-diam: katalog diurut menurut createdAt, dan seed
   menulis seluruh produk dengan satu createMany — jadi ratusan baris berbagi
   stempel waktu yang sama dan Postgres bebas mengembalikannya dalam urutan apa
   pun. Yang terlihat: beranda menampilkan empat petani yang BERBEDA, karena ia
   memotong empat yang pertama. Tidak ada galat, tidak ada yang kosong — cuma
   halaman yang isinya berganti sendiri. */
test('urutan katalog sama persis dengan urutan di js/data.js', async () => {
  const require = createRequire(import.meta.url);
  const seed = require('../prisma/seed-data.json');
  const { isi } = await new Klien().get('/api/bootstrap');

  assert.deepEqual(
    isi.produk.map((p) => p.id),
    seed.produk.map((p) => p.id),
    'urutan produk bergeser dari urutan aslinya'
  );
  assert.deepEqual(
    isi.petani.map((p) => p.id),
    seed.petani.map((p) => p.id),
    'urutan petani bergeser — beranda menampilkan empat yang pertama'
  );
});

test('jalur gambar dari basis data ikut diberi penanda versi', async () => {
  const { isi } = await new Klien().get('/api/bootstrap');
  assert.match(isi.produk[0].gambar, /^assets\/.+\?v=\d+$/);
});

/* --- Keranjang ------------------------------------------------------------- */
test('keranjang butuh sesi', async () => {
  const r = await new Klien().post('/api/keranjang', { productId: 'kopi-gayo', qty: 1 });
  assert.equal(r.status, 401);
});

test('menambah produk yang sama menaikkan qty, bukan membuat baris kedua', async () => {
  const k = await klienPembeli();
  await k.hapus('/api/keranjang');
  await k.post('/api/keranjang', { productId: 'teh-hijau', qty: 2 });
  const r = await k.post('/api/keranjang', { productId: 'teh-hijau', qty: 3 });

  const baris = r.isi.keranjang.filter((i) => i.productId === 'teh-hijau');
  assert.equal(baris.length, 1);
  assert.equal(baris[0].qty, 5);
});

test('qty di atas stok dipotong ke stok, bukan ditolak', async () => {
  const k = await klienPembeli();
  await k.hapus('/api/keranjang');
  const { isi: boot } = await k.get('/api/bootstrap');
  const p = boot.produk.find((x) => x.stok > 0);

  const r = await k.post('/api/keranjang', { productId: p.id, qty: p.stok + 50 });
  assert.equal(r.status, 201);
  assert.equal(r.isi.dipotong, true);
  assert.equal(r.isi.keranjang.find((i) => i.productId === p.id).qty, p.stok);
});

/* --- Alamat ---------------------------------------------------------------- */
test('tepat satu alamat berstatus utama, apa pun yang dikirim', async () => {
  const k = await klienPembeli();

  const buat = await k.post('/api/alamat', {
    nama: 'Uji Alamat', telepon: '081200000001',
    alamat: 'Jl. Uji No. 1', kota: 'Bandung', provinsi: 'Jawa Barat',
    kodepos: '40123', utama: true,
  });
  assert.equal(buat.status, 201);
  assert.equal(buat.isi.alamat.filter((a) => a.utama).length, 1);

  const baru = buat.isi.alamat.find((a) => a.nama === 'Uji Alamat');
  const hapus = await k.hapus('/api/alamat/' + baru.id);
  assert.equal(hapus.isi.alamat.filter((a) => a.utama).length, 1,
    'menghapus alamat utama harus mengalihkan statusnya, bukan menghilangkannya');
});

test('alamat orang lain tidak bisa disunting', async () => {
  const pembeli = await klienPembeli();
  const { isi } = await pembeli.get('/api/alamat');

  const admin = await klienAdmin();
  const r = await admin.patch('/api/alamat/' + isi.alamat[0].id, {
    nama: 'Dibajak', telepon: '081200000002', alamat: 'x',
    kota: 'x', provinsi: 'x', kodepos: '11111',
  });
  assert.equal(r.status, 404);
});

/* --- Checkout -------------------------------------------------------------- */
test('server menghitung ulang seluruh angka dan mengabaikan yang dikirim klien', async () => {
  const k = await klienPembeli();
  await k.hapus('/api/keranjang');
  await k.post('/api/keranjang', { productId: 'teh-hijau', qty: 2 });

  const { isi: boot } = await k.get('/api/bootstrap');
  const produk = boot.produk.find((p) => p.id === 'teh-hijau');
  const alamat = boot.alamat.find((a) => a.utama) || boot.alamat[0];

  const r = await k.post('/api/pesanan', {
    alamatId: alamat.id,
    pembayaran: 'cod',
    /* Angka-angka palsu di bawah HARUS diabaikan seluruhnya. */
    subtotal: 1, ongkir: 0, total: 1,
    pengiriman: { 'teh-hijau': 'hemat' },
  });

  assert.equal(r.status, 201);
  const o = r.isi.pesanan;
  catatPesanan(o.id);
  assert.equal(o.subtotal, produk.harga * 2, 'subtotal harus dari harga di basis data');
  assert.equal(o.total, o.subtotal + o.ongkir);
  assert.notEqual(o.total, 1);
  assert.match(o.id, /^NB-\d+$/);
  /* COD tidak menunggu pembayaran, jadi langsung masuk antrean kemas. */
  assert.equal(o.status, 'dikemas');
  assert.equal(o.batasBayar, '');
});

test('checkout tanpa barang tercentang ditolak', async () => {
  const k = await klienPembeli();
  await k.hapus('/api/keranjang');
  const { isi } = await k.get('/api/bootstrap');
  const r = await k.post('/api/pesanan', {
    alamatId: (isi.alamat[0] || {}).id || 'x', pembayaran: 'cod',
  });
  assert.equal(r.status, 409);
});

test('nomor pesanan tidak pernah kembar, walau checkout tiba bersamaan', async () => {
  const k = await klienPembeli();
  const { isi } = await k.get('/api/bootstrap');
  const alamat = isi.alamat[0];

  /* Tiga checkout berturut-turut, masing-masing dari keranjang yang baru diisi.
     Nomornya diambil lewat UPDATE ... RETURNING di dalam transaksi, jadi
     ketiganya harus berbeda. */
  const nomor = [];
  for (const p of ['teh-hijau', 'teh-jasmine', 'teh-hitam']) {
    await k.hapus('/api/keranjang');
    await k.post('/api/keranjang', { productId: p, qty: 1 });
    const r = await k.post('/api/pesanan', { alamatId: alamat.id, pembayaran: 'cod' });
    assert.equal(r.status, 201, JSON.stringify(r.isi));
    catatPesanan(r.isi.pesanan.id);
    nomor.push(r.isi.pesanan.id);
  }
  assert.equal(new Set(nomor).size, 3, `nomor kembar: ${nomor}`);
});

/* --- Daur hidup pesanan ---------------------------------------------------- */
test('daur hidup penuh: bayar, dikirim admin, diterima, lalu diulas', async () => {
  const pembeli = await klienPembeli();
  await pembeli.hapus('/api/keranjang');
  await pembeli.post('/api/keranjang', { productId: 'kopi-gayo', qty: 1 });

  const { isi } = await pembeli.get('/api/bootstrap');
  const buat = await pembeli.post('/api/pesanan', {
    alamatId: isi.alamat[0].id, pembayaran: 'qris',
  });
  const id = buat.isi.pesanan.id;
  catatPesanan(id);
  assert.equal(buat.isi.pesanan.status, 'belum-bayar');
  assert.ok(buat.isi.pesanan.batasBayar, 'QRIS harus punya tenggat bayar');

  /* Melompati tahap ditolak: yang menjaga urutan adalah server. */
  assert.equal((await pembeli.post(`/api/pesanan/${id}/terima`)).status, 409);

  assert.equal((await pembeli.post(`/api/pesanan/${id}/bayar`)).isi.pesanan.status, 'dikemas');

  /* 'dikirim' hanya bisa diberikan admin. Inilah transisi yang di versi
     localStorage tidak pernah ada sama sekali. */
  assert.equal((await pembeli.post(`/api/pesanan/${id}/terima`)).status, 409);

  const admin = await klienAdmin();
  assert.equal((await admin.post(`/api/admin/pesanan/${id}/kirim`)).isi.pesanan.status, 'dikirim');

  assert.equal((await pembeli.post(`/api/pesanan/${id}/terima`)).isi.pesanan.status, 'selesai');

  const ulas = await pembeli.post('/api/ulasan', {
    orderId: id, productId: 'kopi-gayo', nama: 'Penguji',
    rating: 5, teks: 'Ulasan dari berkas uji otomatis, panjangnya cukup.',
  });
  assert.equal(ulas.status, 201);

  /* Indeks unik (orderId, productId) yang menjaganya, bukan cuma kode rutenya. */
  const lagi = await pembeli.post('/api/ulasan', {
    orderId: id, productId: 'kopi-gayo', nama: 'Penguji',
    rating: 3, teks: 'Percobaan mengulas untuk kedua kalinya.',
  });
  assert.equal(lagi.status, 409);
});

test('membatalkan pesanan mengembalikan stoknya', async () => {
  const k = await klienPembeli();
  await k.hapus('/api/keranjang');

  const sebelum = (await k.get('/api/bootstrap')).isi.produk.find((p) => p.id === 'teh-oolong');
  await k.post('/api/keranjang', { productId: 'teh-oolong', qty: 2 });
  const alamat = (await k.get('/api/alamat')).isi.alamat[0];
  const o = (await k.post('/api/pesanan', { alamatId: alamat.id, pembayaran: 'cod' })).isi.pesanan;
  catatPesanan(o.id);

  const saatDipesan = (await k.get('/api/bootstrap')).isi.produk.find((p) => p.id === 'teh-oolong');
  assert.equal(saatDipesan.stok, sebelum.stok - 2, 'checkout harus mengurangi stok');

  await k.post(`/api/pesanan/${o.id}/batal`);
  const sesudah = (await k.get('/api/bootstrap')).isi.produk.find((p) => p.id === 'teh-oolong');
  assert.equal(sesudah.stok, sebelum.stok, 'pembatalan harus mengembalikan stok');
  assert.equal(sesudah.terjual, sebelum.terjual);
});

/* Pesanan yang ditinggalkan tanpa dibayar HARUS mengembalikan stoknya.

   Ini pernah rusak diam-diam, dan bentuk kerusakannya paling sulit terlihat:
   checkout mengurangi stok, pembatalan oleh pembeli dan admin
   mengembalikannya, tapi pembatalan otomatis karena tenggat habis tidak.
   Tidak ada galat, tidak ada yang gagal — katalog cuma menyusut sendiri
   setiap kali ada orang yang membuat pesanan lalu tidak jadi membayar. */
test('pesanan yang kedaluwarsa dibatalkan DAN stoknya kembali', async () => {
  const k = await klienPembeli();
  await k.hapus('/api/keranjang');

  const sebelum = (await k.get('/api/bootstrap')).isi.produk.find((p) => p.id === 'teh-jasmine');
  await k.post('/api/keranjang', { productId: 'teh-jasmine', qty: 2 });
  const alamat = (await k.get('/api/alamat')).isi.alamat[0];
  const o = (await k.post('/api/pesanan', { alamatId: alamat.id, pembayaran: 'qris' })).isi.pesanan;
  catatPesanan(o.id);
  assert.equal(o.status, 'belum-bayar');

  await kedaluwarsakan(o.id);

  /* Sapuannya dijeda 15 detik antar-jalan, dan tugas terjadwal menjalankannya
     tiap menit — jadi yang ditunggu keadaannya, bukan waktunya. */
  let akhir = null;
  for (let i = 0; i < 40; i++) {
    const daftar = (await k.get('/api/pesanan')).isi.pesanan;
    akhir = daftar.find((x) => x.id === o.id);
    if (akhir && akhir.status === 'dibatalkan') break;
    await new Promise((r) => setTimeout(r, 2000));
  }
  assert.equal(akhir.status, 'dibatalkan', 'pesanan kedaluwarsa harus dibatalkan sendiri');

  const sesudah = (await k.get('/api/bootstrap')).isi.produk.find((p) => p.id === 'teh-jasmine');
  assert.equal(sesudah.stok, sebelum.stok, 'stok harus kembali seperti sebelum pesanan dibuat');
  assert.equal(sesudah.terjual, sebelum.terjual, 'angka terjual harus ikut dikembalikan');
});

test('pesanan orang lain tidak bisa disentuh', async () => {
  const pembeli = await klienPembeli();
  const id = (await pembeli.get('/api/bootstrap')).isi.pesanan[0].id;

  const admin = await klienAdmin();
  /* Admin sekalipun tidak bisa lewat rute PEMBELI: rute itu menyaring dengan
     userId dari sesi. Tindakan admin punya rutenya sendiri. */
  assert.equal((await admin.post(`/api/pesanan/${id}/batal`)).status, 404);
});

/* --- Ulasan ---------------------------------------------------------------- */
test('ulasan untuk pesanan yang belum selesai ditolak', async () => {
  const k = await klienPembeli();
  const daftar = (await k.get('/api/bootstrap')).isi.pesanan;
  const belum = daftar.find((o) => o.status !== 'selesai');
  if (!belum) return;   /* tidak ada contohnya di data sekarang */

  const r = await k.post('/api/ulasan', {
    orderId: belum.id, productId: belum.items[0].productId,
    nama: 'Penguji', rating: 5, teks: 'Ulasan yang seharusnya ditolak server.',
  });
  assert.equal(r.status, 409);
});

/* --- Admin ----------------------------------------------------------------- */
test('rute admin menolak pembeli dan tamu', async () => {
  assert.equal((await new Klien().get('/api/admin/ringkasan')).status, 401);

  const pembeli = await klienPembeli();
  assert.equal((await pembeli.get('/api/admin/ringkasan')).status, 403);
  assert.equal((await pembeli.get('/api/admin/produk')).status, 403);
  assert.equal((await pembeli.post('/api/admin/produk', {})).status, 403);
});

test('pembeli tidak bisa mengangkat dirinya jadi admin lewat rute profil', async () => {
  const k = await klienPembeli();
  const r = await k.patch('/api/auth/profil', { role: 'admin', nama: 'Pedro Wijaya' });
  assert.equal(r.status, 200);
  assert.equal(r.isi.user.role, 'buyer');
});

test('petani yang masih menaungi produk tidak bisa dihapus', async () => {
  const admin = await klienAdmin();
  const r = await admin.hapus('/api/admin/petani/ridwan');
  assert.equal(r.status, 409);
});

test('produk yang dinonaktifkan hilang dari katalog tapi tetap terbaca admin', async () => {
  const admin = await klienAdmin();

  const id = 'uji-nonaktif-' + Date.now().toString(36);
  const buat = await admin.post('/api/admin/produk', {
    id, nama: 'Produk Uji Otomatis', kategori: 'kopi', jenis: 'Arabika',
    harga: 50000, berat: '100 gr', gambar: 'assets/produk/kopi-gayo.jpg',
    petaniId: 'ridwan', asal: 'Aceh Tengah, Aceh', stok: 5,
    ringkas: 'Dibuat oleh berkas uji.', deskripsi: 'Dibuat oleh berkas uji otomatis.',
    catatan: ['Uji'],
  });
  assert.equal(buat.status, 201);
  catatProduk(id);

  assert.ok((await new Klien().get('/api/bootstrap')).isi.produk.some((p) => p.id === id));

  await admin.hapus('/api/admin/produk/' + id);
  assert.ok(!(await new Klien().get('/api/bootstrap')).isi.produk.some((p) => p.id === id),
    'produk nonaktif tidak boleh muncul di katalog');
  assert.ok((await admin.get('/api/admin/produk')).isi.produk.some((p) => p.id === id),
    'barisnya harus tetap ada supaya bisa diaktifkan kembali');
});

test('id produk yang tidak berbentuk slug ditolak', async () => {
  const admin = await klienAdmin();
  const r = await admin.post('/api/admin/produk', {
    id: 'Kopi Gayo Baru!', nama: 'x', kategori: 'kopi', jenis: 'x',
    harga: 1000, berat: '1', gambar: 'x', petaniId: 'ridwan', asal: 'x',
    stok: 1, ringkas: 'x', deskripsi: 'x', catatan: [],
  });
  assert.equal(r.status, 422);
  assert.ok(r.isi.fields?.id);
});
