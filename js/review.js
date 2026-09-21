/* ==========================================================================
   NusaBrew — Tulis Ulasan (PRD.md F9)
   Rating berupa lima bintang yang bisa diklik dan dioperasikan keyboard —
   bukan <select> seperti versi lama.
   ========================================================================== */

const LABEL_RATING = ['', 'Buruk', 'Cukup', 'Baik', 'Bagus', 'Luar Biasa'];

document.addEventListener('DOMContentLoaded', async () => {
  /* Katalog dan keadaan akun datang dari server dalam satu permintaan. Ditunggu
     di sini, sekali, supaya semua pembacaan di bawahnya tetap bisa sinkron. */
  await NB.bootstrap();

  initChrome('profile.html');
  const $content = document.getElementById('content');

  const orderId   = param('order');
  const productId = param('product');
  const pesanan   = Orders.get(orderId);
  const produk    = getProduk(productId);

  function gagal(judul, teks, tautan, labelTautan) {
    $content.innerHTML = `<div class="empty">
      <span class="empty__icon">${icon('alert')}</span>
      <h1>${esc(judul)}</h1>
      <p>${esc(teks)}</p>
      <a class="btn btn--primary btn--pill" href="${tautan}">${esc(labelTautan)}</a>
    </div>`;
  }

  if (!pesanan || !produk) {
    gagal('Ulasan tidak bisa dibuka',
      'Pesanan atau produk yang ingin kamu ulas tidak ditemukan.',
      'profile.html#pembelian', 'Lihat Riwayat Pesanan');
    return;
  }
  if (pesanan.status !== 'selesai') {
    gagal('Pesanan belum selesai',
      'Kamu bisa menulis ulasan setelah pesanan ini berstatus selesai.',
      `order-detail.html?id=${encodeURIComponent(pesanan.id)}`, 'Lihat Detail Pesanan');
    return;
  }
  if (Reviews.exists(pesanan.id, productId)) {
    gagal('Kamu sudah mengulas produk ini',
      'Setiap produk dalam satu pesanan bisa diulas sekali.',
      `product.html?id=${encodeURIComponent(productId)}`, 'Lihat Halaman Produk');
    return;
  }

  const user = Session.get();
  const petani = getPetani(produk.petaniId);
  /* Nama pengulas: dari sesi kalau sudah masuk, kalau tidak dari nama
     penerima di pesanan. Checkout memang mewajibkan sesi, tapi halaman ini
     tidak memaksanya sendiri, jadi nama penerima tetap jadi cadangan. */
  const namaAwal = (user && user.nama) || pesanan.pengiriman.nama || '';

  $content.innerHTML = `
    <nav class="crumbs" aria-label="Breadcrumb">
      <a href="index.html">Beranda</a> ›
      <a href="profile.html">Profil</a> ›
      <a href="order-detail.html?id=${encodeURIComponent(pesanan.id)}">${esc(pesanan.id)}</a> ›
      <span aria-current="page">Tulis Ulasan</span>
    </nav>

    <section class="page-head page-head--rapat">
      <h1 class="t-display">Tulis Ulasan</h1>
      <p class="t-lead">Ulasanmu membantu pembeli lain dan jadi masukan langsung
      untuk ${esc(petani.nama)}.</p>
    </section>

    <div class="container--narrow rvf-form">
      <div class="rvf-product">
        <img src="${esc(produk.gambar)}" alt="" width="88" height="88">
        <div>
          <h2>${esc(produk.nama)}</h2>
          <p class="t-sm t-muted">${esc(petani.nama)} · ${esc(produk.asal)}</p>
          <p class="t-sm t-muted">Pesanan ${esc(pesanan.id)} · ${formatTanggal(pesanan.tanggal)}</p>
        </div>
      </div>

      <form id="review-form" novalidate>
        <div class="field">
          <span class="label" id="rating-label">Rating <span class="req">*</span></span>
          <div class="stars-input rvf-stars" role="radiogroup" aria-labelledby="rating-label" id="stars">
            ${[1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" aria-checked="false"
              data-n="${n}" aria-label="${n} bintang, ${LABEL_RATING[n]}">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICONS.star}</svg>
            </button>`).join('')}
          </div>
          <p class="rvf-hint" id="rating-hint">Pilih rating</p>
          <input type="hidden" id="rating" name="rating" value="">
          <p class="field__error" id="rating-err"></p>
        </div>

        <div class="field">
          <label for="teks">Ulasan Kamu <span class="req">*</span></label>
          <textarea class="textarea" id="teks" name="teks" rows="6"
            placeholder="Bagaimana rasanya? Bagaimana pengirimannya? Apa yang bikin kamu puas atau kurang puas?"
            data-rules="wajib|minTeks:10"></textarea>
          <p class="char-count"><span id="chars">0</span> karakter</p>
        </div>

        <div class="field">
          <label for="nama">Nama yang Ditampilkan <span class="req">*</span></label>
          <input class="input" type="text" id="nama" name="nama"
            value="${esc(namaAwal)}" placeholder="Nama kamu" data-rules="wajib">
        </div>

        <div class="form-actions">
          <button class="btn btn--primary btn--lg" type="submit">Kirim Ulasan</button>
          <a class="btn btn--secondary btn--lg"
             href="order-detail.html?id=${encodeURIComponent(pesanan.id)}">Batal</a>
        </div>
      </form>
    </div>`;

  /* --- Bintang: klik, hover, dan panah kiri/kanan --- */
  const $stars  = document.getElementById('stars');
  const $rating = document.getElementById('rating');
  const $hint   = document.getElementById('rating-hint');
  const tombol  = [...$stars.querySelectorAll('button')];
  let nilai = 0;

  function lukis(n) {
    tombol.forEach((b, i) => b.classList.toggle('is-on', i < n));
  }
  function pilih(n) {
    nilai = n;
    $rating.value = n;
    tombol.forEach((b, i) => b.setAttribute('aria-checked', String(i + 1 === n)));
    $hint.textContent = `${n} dari 5 · ${LABEL_RATING[n]}`;
    lukis(n);
    document.getElementById('rating-err').classList.remove('is-visible');
  }

  tombol.forEach((b, i) => {
    b.addEventListener('click', () => pilih(i + 1));
    b.addEventListener('mouseenter', () => lukis(i + 1));
    b.addEventListener('focus', () => lukis(i + 1));
  });
  $stars.addEventListener('mouseleave', () => lukis(nilai));
  $stars.addEventListener('blur', () => lukis(nilai), true);
  $stars.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next = Math.min(5, Math.max(1, (nilai || 0) + (e.key === 'ArrowRight' ? 1 : -1)));
    pilih(next);
    tombol[next - 1].focus();
  });

  /* --- Penghitung karakter --- */
  const $teks = document.getElementById('teks');
  const $chars = document.getElementById('chars');
  $teks.addEventListener('input', () => { $chars.textContent = $teks.value.trim().length; });

  /* --- Pengiriman --- */
  const form = document.getElementById('review-form');
  Validator.hidup(form);

  form.addEventListener('submit', async e => {
    e.preventDefault();
    let ok = Validator.cek(form);

    if (!nilai) {
      const box = document.getElementById('rating-err');
      box.innerHTML = `${icon('alert')}<span>Pilih rating bintang dulu.</span>`;
      box.classList.add('is-visible');
      if (ok) tombol[0].focus();
      ok = false;
    }
    if (!ok) { Toast.error('Masih ada isian yang perlu dilengkapi.'); return; }

    /* Tombol dikunci selagi permintaannya berjalan. Tanpa ini, klik ganda
       mengirim dua ulasan; yang kedua ditolak indeks unik di basis data dan
       pembeli membaca galat untuk ulasan yang sebenarnya berhasil ia kirim. */
    const tombol = form.querySelector('button[type="submit"]');
    const semula = tombol.textContent;
    tombol.disabled = true;
    tombol.textContent = 'Mengirim...';

    try {
      /* id dan tanggalnya ditentukan server. Kelayakan mengulas juga diperiksa
         di sana — pesanannya harus milik pengirim, statusnya harus selesai,
         produknya harus benar-benar ada di pesanan itu, dan belum pernah
         diulas. Halaman ini memeriksa hal yang sama di atas, tapi itu untuk
         memilih tampilan, bukan untuk menjaga datanya. */
      await Reviews.add({
        productId,
        orderId: pesanan.id,
        nama: form.elements.nama.value.trim(),
        rating: nilai,
        teks: $teks.value.trim()
      });
    } catch (err) {
      tandaiGalatServer(form, err.fields);
      Toast.error(err.message || 'Ulasanmu gagal dikirim. Coba lagi, ya.');
      tombol.disabled = false;
      tombol.textContent = semula;
      return;
    }

    Toast.show('Terima kasih! Ulasanmu sudah tersimpan.');
    setTimeout(() => {
      location.href = 'order-detail.html?id=' + encodeURIComponent(pesanan.id);
    }, 900);
  });
});
