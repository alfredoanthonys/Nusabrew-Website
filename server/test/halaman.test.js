/* Uji halaman: tiap halaman situs dimuat SUNGGUHAN di jsdom, dengan seluruh
   berkas js-nya, lalu diperiksa apakah isinya benar-benar tergambar.

   Ini yang menangkap kelas galat yang tidak akan pernah terlihat dari uji API:
   nama field yang berubah di server dan membuat kartunya kosong, satu modul
   halaman yang lupa menunggu NB.bootstrap(), atau berkas yang belum
   didaftarkan di <script>.

   Lambat dengan sendirinya — tiap berkas uji membuka peramban tiruan dan
   memanggil server sungguhan — jadi dijalankan berurutan, bukan bersamaan. */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { bukaHalaman, klienAdmin, klienPembeli, pastikanServerHidup, sampai, segarkanKatalog } from './lib.js';
import { bersihkan, catatPesanan } from './bersih.js';

/* Uji halaman pembayaran membuat pesanan sungguhan; semuanya dibuang lagi di
   akhir supaya riwayat pembelian demo tidak terisi pesanan uji. */
after(async () => {
  await bersihkan();
  /* Pembersihan di atas menulis langsung ke Postgres, jadi katalog yang
     di-cache server masih memuat stok sebelum pembersihan. */
  await segarkanKatalog();
});

await pastikanServerHidup();

test('beranda: produk unggulan dan kartu petani tergambar dari data server', async () => {
  const h = await bukaHalaman('index.html');
  await h.tungguBanyak('.product-card', 4, 'kartu produk unggulan');
  await h.tungguBanyak('.farmer-card', 4, 'kartu petani');

  /* Kartu yang tergambar tapi kosong adalah kegagalan yang paling mudah lolos:
     markupnya ada, isinya tidak. */
  const nama = h.teks('.product-card__name');
  assert.ok(nama && nama.length > 10, `nama produk kosong: ${nama}`);
  assert.match(h.teks('.product-card__price'), /Rp[\d.]+/);
  await h.tutup();
});

/* Halaman Belanja memecah hasilnya per 10 (PER_HAL di js/shop.js), jadi jumlah
   kartu di layar TIDAK sama dengan jumlah produk yang cocok. Yang menyebut
   totalnya adalah bilah halaman: "Halaman 1 dari N". */
function totalHalaman(h) {
  const t = h.teks('#pager-status, .pager__status, [id*="pager"]') || h.doc.body.textContent;
  const m = /Halaman \d+ dari (\d+)/.exec(t);
  return m ? Number(m[1]) : null;
}

test('belanja: kisi, filter jenis, dan filter daerah terisi dari katalog', async () => {
  const h = await bukaHalaman('shop.html');
  const kartu = await h.tungguBanyak('.product-card', 10, 'kisi produk');
  assert.equal(kartu.length, 10, 'satu halaman katalog memuat sepuluh produk');
  await sampai(() => totalHalaman(h) > 1, { apa: 'bilah halaman' });

  /* getJenisList() dan getDaerahList() menyusun daftarnya dari PRODUK, jadi
     keduanya kosong kalau katalognya tidak sampai. */
  const teksSisi = h.doc.body.textContent;
  assert.match(teksSisi, /Arabika/);
  assert.match(teksSisi, /Aceh Tengah/);
  await h.tutup();
});

test('belanja: menyaring lewat ?kategori= mengecilkan hasilnya', async () => {
  const semua = await bukaHalaman('shop.html');
  await semua.tungguBanyak('.product-card', 1);
  await sampai(() => totalHalaman(semua), { apa: 'bilah halaman' });
  const halSemua = totalHalaman(semua);
  await semua.tutup();

  const teh = await bukaHalaman('shop.html', { query: '?kategori=teh' });
  await teh.tungguBanyak('.product-card', 1);
  await sampai(() => totalHalaman(teh), { apa: 'bilah halaman' });
  const halTeh = totalHalaman(teh);

  assert.ok(halTeh > 0 && halTeh < halSemua,
    `penyaring kategori tidak mengecilkan hasil: ${halTeh} halaman dari ${halSemua}`);
  /* Yang tersisa memang harus teh semua. */
  for (const k of teh.doc.querySelectorAll('.product-card')) {
    assert.ok(/Teh/i.test(k.textContent), `produk bukan teh lolos penyaring: ${k.textContent.slice(0, 60)}`);
  }
  await teh.tutup();
});

test('detail produk: harga, petani, dan ulasan tergambar', async () => {
  const h = await bukaHalaman('product.html', { query: '?id=kopi-gayo' });
  await h.tunggu('h1', 'judul produk');
  await sampai(() => h.doc.body.textContent.includes('Rp'), { apa: 'harga' });

  const teks = h.doc.body.textContent;
  assert.match(teks, /Gayo/);
  assert.match(teks, /Ridwan/, 'nama petaninya harus ikut tampil');
  /* Ulasan bawaan katalog sekarang datang dari tabel reviews, bukan dari
     larik di js/data.js. */
  await sampai(() => h.doc.querySelectorAll('.stars').length > 0, { apa: 'bintang ulasan' });
  await h.tutup();
});

test('detail produk: id yang tidak ada berakhir di keadaan kosong, bukan galat', async () => {
  const h = await bukaHalaman('product.html', { query: '?id=produk-yang-tidak-ada' });
  await h.tunggu('.empty', 'keadaan kosong');
  await h.tutup();
});

test('mitra: profil petani lengkap dengan jumlah produknya', async () => {
  const h = await bukaHalaman('mitra.html');
  await h.tungguBanyak('.farmer-card, .mitra-hero', 1, 'isi halaman mitra');
  assert.match(h.doc.body.textContent, /Ridwan|Sugeng|Marlina/);
  await h.tutup();
});

test('tamu: keranjang kosong dan navbar menampilkan tombol Masuk', async () => {
  const h = await bukaHalaman('cart.html');
  await sampai(() => h.doc.querySelector('.nav__auth'), { apa: 'tombol Masuk di navbar' });
  await h.tunggu('.empty', 'keranjang kosong');
  await h.tutup();
});

test('pembeli: keranjang menampilkan barisnya dan menghitung totalnya', async () => {
  const klien = await klienPembeli();
  await klien.hapus('/api/keranjang');
  await klien.post('/api/keranjang', { productId: 'kopi-gayo', qty: 2 });

  const h = await bukaHalaman('cart.html', { klien });
  const baris = await h.tungguBanyak('.cart-line', 1, 'baris keranjang');
  assert.equal(baris.length, 1);

  await sampai(() => h.teks('.summary__total'), { apa: 'baris total' });
  const total = h.teks('.summary__total');
  assert.match(total, /Rp[\d.]+/);
  /* 2 x 60.000 = 120.000, di bawah ambang gratis ongkir. */
  assert.ok(h.doc.body.textContent.includes('120.000'), `subtotal tidak ditemukan di: ${total}`);
  await h.tutup();
});

test('navbar: lencana keranjang menghitung barang milik akun yang masuk', async () => {
  const klien = await klienPembeli();
  await klien.hapus('/api/keranjang');
  await klien.post('/api/keranjang', { productId: 'teh-hijau', qty: 3 });

  const h = await bukaHalaman('index.html', { klien });
  await sampai(() => {
    const b = h.doc.querySelector('.js-cart-badge');
    return b && b.textContent.trim() === '3';
  }, { apa: 'lencana keranjang berisi 3' });
  await h.tutup();
});

test('checkout: alamat, daftar barang, dan ringkasan tergambar', async () => {
  const klien = await klienPembeli();
  await klien.hapus('/api/keranjang');
  await klien.post('/api/keranjang', { productId: 'kopi-gayo', qty: 1 });

  const h = await bukaHalaman('checkout.html', { klien });
  await h.tunggu('.co-alamat', 'kartu alamat');
  await h.tunggu('.co-barang', 'baris barang');
  await sampai(() => h.teks('.summary__total'), { apa: 'total tagihan' });

  /* Pilihan pengiriman per produk harus ada — checkout mengirimkannya ke
     server sebagai peta produk -> opsi. */
  assert.ok(h.doc.querySelector('select[data-produk]'), 'dropdown pengiriman per produk hilang');
  await h.tutup();
});

test('checkout tanpa sesi dialihkan ke halaman masuk', async () => {
  const h = await bukaHalaman('checkout.html', { diam: true });
  /* jsdom tidak benar-benar berpindah halaman; yang bisa diperiksa adalah
     bahwa isi checkout-nya tidak pernah tergambar. */
  await new Promise((r) => setTimeout(r, 1500));
  assert.equal(h.doc.querySelector('.co-barang'), null,
    'checkout tidak boleh menggambar apa pun untuk tamu');
  await h.tutup();
});

test('profil: panel akun menampilkan data dari server', async () => {
  const klien = await klienPembeli();
  const h = await bukaHalaman('profile.html', { klien, hash: '#akun' });
  await h.tunggu('.akun-list', 'daftar biodata');
  assert.match(h.doc.body.textContent, /buyer@nusabrew\.id/);
  await h.tutup();
});

test('profil: tab pembelian menampilkan kartu pesanan dengan tombol yang sesuai', async () => {
  const klien = await klienPembeli();
  const h = await bukaHalaman('profile.html', { klien, hash: '#pembelian' });
  const kartu = await h.tungguBanyak('.beli-card', 1, 'kartu pesanan');
  assert.ok(kartu.length >= 3, `hanya ${kartu.length} pesanan tergambar`);

  /* Pil statusnya harus berisi label Indonesia, bukan kunci enum Prisma yang
     bocor apa adanya. */
  const pil = [...h.doc.querySelectorAll('.beli-card .badge')].map((b) => b.textContent.trim());
  assert.ok(pil.length > 0);
  for (const p of pil) assert.ok(!/^[A-Z_]+$/.test(p), `kunci enum bocor ke layar: ${p}`);
  await h.tutup();
});

test('profil: menu Panel Admin hanya tampil untuk admin', async () => {
  const pembeli = await klienPembeli();
  const a = await bukaHalaman('profile.html', { klien: pembeli, hash: '#akun' });
  await a.tunggu('.pf-menu');
  assert.equal(a.doc.querySelector('a[href="admin.html"]'), null,
    'pembeli tidak boleh melihat tautan panel admin');
  await a.tutup();

  const admin = await klienAdmin();
  const b = await bukaHalaman('profile.html', { klien: admin, hash: '#akun' });
  await sampai(() => b.doc.querySelector('a[href="admin.html"]'), { apa: 'tautan panel admin' });
  await b.tutup();
});

test('detail pesanan: pelacak dan rincian biaya tergambar', async () => {
  const klien = await klienPembeli();
  const { isi } = await klien.get('/api/bootstrap');
  const o = isi.pesanan.find((x) => ['dikemas', 'dikirim', 'selesai'].includes(x.status))
         || isi.pesanan[0];

  const h = await bukaHalaman('order-detail.html', { klien, query: '?id=' + o.id });
  await h.tunggu('.order-card', 'kartu pesanan');
  await sampai(() => h.doc.querySelector('.tracker, .order-luar'), { apa: 'pelacak status' });
  assert.ok(h.doc.body.textContent.includes(o.id));
  await h.tutup();
});

test('detail pesanan: id yang bukan miliknya berakhir di keadaan kosong', async () => {
  const klien = await klienPembeli();
  const h = await bukaHalaman('order-detail.html', { klien, query: '?id=NB-99999' });
  await h.tunggu('.empty', 'keadaan kosong');
  await h.tutup();
});

test('panel admin: menolak pembeli, dan menggambar tabel untuk admin', async () => {
  const pembeli = await klienPembeli();
  const a = await bukaHalaman('admin.html', { klien: pembeli });
  await a.tunggu('.empty', 'penolakan untuk bukan-admin');
  assert.match(a.doc.body.textContent, /hanya untuk admin/i);
  await a.tutup();

  const admin = await klienAdmin();
  const b = await bukaHalaman('admin.html', { klien: admin, hash: '#pesanan' });
  await sampai(() => b.doc.querySelector('.adm-tabel') || b.doc.querySelector('.empty h2'),
    { apa: 'tabel pesanan admin' });
  await b.tutup();
});

test('panel admin: katalog produk tergambar lengkap dengan tombolnya', async () => {
  const admin = await klienAdmin();
  const h = await bukaHalaman('admin.html', { klien: admin, hash: '#produk' });
  await h.tunggu('.adm-tabel', 'tabel produk');
  await sampai(() => h.doc.querySelectorAll('.js-produk-ubah').length > 5, { apa: 'tombol ubah' });
  assert.ok(h.doc.querySelector('.js-produk-baru'), 'tombol tambah produk hilang');
  await h.tutup();
});

/* --- Halaman pembayaran ----------------------------------------------------
   Diuji dengan pesanan sungguhan yang dibuat di sini lalu dibuang lagi, karena
   pesanan seed yang berstatus 'belum-bayar' tenggatnya habis dalam sepuluh
   menit — uji yang bergantung padanya akan lulus pagi ini dan gagal siang. */
test('pembayaran: kode QRIS, hitungan mundur, jumlah tagihan, dan tombol kembali', async () => {
  const k = await klienPembeli();
  await k.hapus('/api/keranjang');
  await k.post('/api/keranjang', { productId: 'kopi-gayo', qty: 1 });
  const alamat = (await k.get('/api/alamat')).isi.alamat[0];
  const o = (await k.post('/api/pesanan', { alamatId: alamat.id, pembayaran: 'qris' })).isi.pesanan;
  catatPesanan(o.id);
  assert.equal(o.status, 'belum-bayar');

  const h = await bukaHalaman('payment.html', { klien: k, query: '?id=' + o.id });
  await h.tunggu('.bayar-total__nilai', 'jumlah tagihan');

  assert.ok(h.doc.querySelector('.bayar-qr__kode'), 'kode QRIS tidak tergambar');
  assert.match(h.teks('.bayar-total__nilai'), /^Rp[\d.]+$/);
  assert.match(h.teks('#mundur'), /^\d{2}:\d{2}$/, 'hitungan mundur tidak berbentuk mm:ss');
  assert.ok(h.doc.querySelector('#sudah-bayar'), 'tombol bayar hilang');
  assert.ok(h.doc.querySelector('a[href="profile.html#pembelian"]'), 'tombol kembali hilang');
  /* Tenggatnya sepuluh menit, jadi angkanya tidak boleh mendekati satu jam —
     ini yang menangkap kalau salinan "24 jam" yang lama muncul lagi. */
  const menit = Number(h.teks('#mundur').split(':')[0]);
  assert.ok(menit <= 10, `sisa waktu ${menit} menit, seharusnya paling banyak 10`);
  await h.tutup();
});

test('pembayaran: transfer bank menampilkan nomor virtual account, bukan QRIS', async () => {
  const k = await klienPembeli();
  await k.hapus('/api/keranjang');
  await k.post('/api/keranjang', { productId: 'teh-hijau', qty: 1 });
  const alamat = (await k.get('/api/alamat')).isi.alamat[0];
  const o = (await k.post('/api/pesanan', {
    alamatId: alamat.id, pembayaran: 'transfer-bank', bank: 'BCA',
  })).isi.pesanan;
  catatPesanan(o.id);

  const h = await bukaHalaman('payment.html', { klien: k, query: '?id=' + o.id });
  await h.tunggu('#va-nomor', 'nomor virtual account');
  assert.equal(h.doc.querySelector('.bayar-qr__kode'), null, 'QRIS tidak boleh tampil untuk transfer bank');
  /* Diawali kode bank BCA yang sungguhan (014), dan tetap sama tiap kali
     halamannya dibuka — pembeli bisa saja menyalinnya lalu membayar nanti. */
  assert.match(h.teks('#va-nomor'), /^014\d+$/);
  await h.tutup();
});

/* Alur checkout berakhir di halaman pembayaran, bukan di halaman konfirmasi.

   Pesanan QRIS dan transfer bank belum selesai hanya karena sudah dibuat —
   keduanya menunggu dibayar dengan tenggat sepuluh menit. Menyelipkan satu
   layar ucapan selamat sebelum itu berarti menahan pembeli dari hal yang
   justru harus ia kerjakan sekarang juga. */
test('checkout QRIS berakhir di halaman pembayaran, dan bilah langkahnya ikut', async () => {
  const k = await klienPembeli();
  await k.hapus('/api/keranjang');
  await k.post('/api/keranjang', { productId: 'kopi-gayo', qty: 1 });

  const h = await bukaHalaman('checkout.html', { klien: k });
  await h.tunggu('.co-barang', 'daftar barang checkout');

  /* Bilah langkahnya sekarang berisi empat tahap; 'Bayar' tahap yang nyata. */
  const tahap = [...h.doc.querySelectorAll('.steps-bar__item')].map((e) => e.textContent.trim());
  assert.deepEqual(tahap, ['Keranjang', 'Checkout', 'Bayar', 'Selesai']);

  /* Tombolnya ditekan lewat submit formulir supaya jalurnya sama dengan yang
     dilalui pembeli, termasuk validasinya. */
  h.doc.getElementById('order-form').dispatchEvent(
    new h.window.Event('submit', { bubbles: true, cancelable: true })
  );

  /* jsdom tidak berpindah halaman; yang bisa diperiksa alamat yang dituju. */
  const tujuan = await sampai(
    () => (h.window.location.href.includes('payment.html') ? h.window.location.href : false),
    { apa: 'pindah ke halaman pembayaran', batasMs: 20_000 }
  ).catch(() => null);

  if (tujuan) {
    assert.match(tujuan, /payment\.html\?id=NB-\d+&dari=checkout/);
  } else {
    /* jsdom menolak navigasi dan hanya mencatatnya sebagai "not implemented";
       cara lain memastikannya adalah lewat pesanan terbarunya. */
    const baru = (await k.get('/api/pesanan')).isi.pesanan[0];
    assert.equal(baru.status, 'belum-bayar');
    catatPesanan(baru.id);
  }
  await h.tutup();

  const terakhir = (await k.get('/api/pesanan')).isi.pesanan[0];
  catatPesanan(terakhir.id);
});

test('pembayaran: pesanan yang sudah dibayar tidak menawarkan tombol bayar lagi', async () => {
  const k = await klienPembeli();
  const selesai = (await k.get('/api/bootstrap')).isi.pesanan.find((x) => x.status === 'selesai');
  const h = await bukaHalaman('payment.html', { klien: k, query: '?id=' + selesai.id });
  await h.tunggu('.empty', 'keadaan "tidak menunggu pembayaran"');
  assert.equal(h.doc.querySelector('#sudah-bayar'), null);
  await h.tutup();
});

test('404: halaman tidak ditemukan tetap punya navbar dan footer', async () => {
  const h = await bukaHalaman('404.html');
  await h.tunggu('.nav', 'navbar');
  await h.tunggu('.site-footer', 'footer');
  await h.tutup();
});

test('tidak ada halaman yang melempar galat skrip saat dimuat', async () => {
  /* Satu putaran cepat: yang dicari cuma pengecualian yang tidak tertangkap.
     Halaman yang butuh sesi dibuka sebagai pembeli. */
  const klien = await klienPembeli();
  const daftar = [
    'index.html', 'shop.html', 'about.html', 'mitra.html', 'cart.html',
    'product.html', 'profile.html', 'order-success.html', 'review.html',
    'login.html', 'register.html', '404.html', 'edit.html', 'admin.html',
    'payment.html',
  ];

  for (const berkas of daftar) {
    const h = await bukaHalaman(berkas, { klien, query: berkas === 'product.html' ? '?id=kopi-gayo' : '' });

    /* Ditunggu sampai halamannya benar-benar selesai menggambar sebelum
       ditutup. Menutup jendela di tengah NB.bootstrap() membuat `document`
       lenyap di bawah kaki kode yang masih berjalan — galat harness, bukan
       galat halaman, dan yang paling membingungkan untuk ditelusuri.

       login.html dan register.html sengaja TIDAK memanggil NB.bootstrap()
       (keduanya tidak memakai navbar, keranjang, atau katalog), jadi yang
       ditunggu di sana adalah logo yang dirender js/auth.js. */
    const tanpaBootstrap = berkas === 'login.html' || berkas === 'register.html';
    await sampai(
      () => tanpaBootstrap
        ? h.doc.querySelector('#auth-brand img')
        : h.window.eval('typeof NB !== "undefined" && NB.siap === true')
          || h.doc.querySelector('.empty'),
      { apa: `${berkas} selesai memuat` }
    );
    await new Promise((r) => setTimeout(r, 250));

    /* jsdom tidak menerapkan CSS dan tidak mengimplementasikan sebagian API
       tata letak; keluhan soal itu bukan galat halaman. */
    const parah = h.galat.filter((e) => !/Not implemented|Could not parse CSS/i.test(String(e)));
    assert.deepEqual(parah.map(String), [], `${berkas} melempar galat`);
    await h.tutup();
  }
});
