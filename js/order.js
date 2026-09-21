/* ==========================================================================
   NusaBrew — Konfirmasi & Detail Pesanan
   Satu modul melayani order-success.html dan order-detail.html (PRD.md F7).
   Butuh: orders-ui.js
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  /* Katalog dan keadaan akun datang dari server dalam satu permintaan. Ditunggu
     di sini, sekali, supaya semua pembacaan di bawahnya tetap bisa sinkron. */
  await NB.bootstrap();

  initChrome('profile.html');
  const $content = document.getElementById('content');
  const pesanan = Orders.get(param('id'));
  const halaman = location.pathname.split('/').pop();

  if (!pesanan) { tidakDitemukan($content); return; }

  const kirim = pesanan.pengiriman;
  const alamatLengkap = [kirim.alamat, kirim.patokan, kirim.kota, kirim.provinsi, kirim.kodepos]
    .filter(Boolean).join(', ');

  /* ---------- Halaman konfirmasi ---------- */
  if (halaman === 'order-success.html') {
    const tiba = new Date(pesanan.tanggal);
    tiba.setDate(tiba.getDate() + 4);

    $content.innerHTML = `
      <div class="steps-bar">${stepsBarHTML(3, false)}</div>
      <section class="ok-hero">
        <span class="ok-hero__icon">${icon('check')}</span>
        <h1 class="t-display">Pesanan Berhasil Dibuat</h1>
        <p>Terima kasih! Pesanan <strong>${esc(pesanan.id)}</strong> sudah kami terima
        dan diteruskan ke petani. Perkiraan tiba <strong>${formatTanggal(tiba)}</strong>.</p>
        ${/* Pesanan yang masih menunggu pembayaran punya satu langkah lagi
             sebelum apa pun terjadi, jadi itulah ajakan utamanya di sini.
             Melacak pesanan yang belum dibayar tidak menunjukkan apa-apa. */ ''}
        <div class="ok-hero__actions">
          ${pesanan.status === 'belum-bayar'
            ? `<a class="btn btn--primary btn--lg btn--pill"
                 href="payment.html?id=${encodeURIComponent(pesanan.id)}">Bayar Sekarang</a>
               <a class="btn btn--secondary btn--lg btn--pill"
                 href="order-detail.html?id=${encodeURIComponent(pesanan.id)}">Lacak Pesanan</a>`
            : `<a class="btn btn--primary btn--lg btn--pill"
                 href="order-detail.html?id=${encodeURIComponent(pesanan.id)}">Lacak Pesanan</a>
               <a class="btn btn--secondary btn--lg btn--pill" href="shop.html">Lanjut Belanja</a>`}
        </div>
      </section>

      <section class="order-card">
        <div class="order-card__head">
          <h2>Rincian Pesanan</h2>
          ${statusBadge(pesanan.status)}
        </div>
        ${orderLinesHTML(pesanan, false)}
        <div class="order-card__biaya">${biayaHTML(pesanan)}</div>
      </section>

      <section class="order-card order-card--akhir">
        <!-- Judul yang sama dengan bagian di halaman checkout: pembeli membaca
             label yang persis sama sepanjang alurnya. -->
        <h2 class="order-card__judul">Alamat Pengiriman</h2>
        <dl class="info-grid">
          <div><dt>Penerima</dt><dd>${esc(kirim.nama)}</dd></div>
          <div><dt>Telepon</dt><dd class="t-num">${esc(kirim.telepon)}</dd></div>
          <div class="info-grid__penuh"><dt>Alamat</dt><dd>${esc(alamatLengkap)}</dd></div>
          <div><dt>Pembayaran</dt><dd>${esc(labelBayar(pesanan))}</dd></div>
          <div><dt>Tanggal Pesan</dt><dd>${formatTanggal(pesanan.tanggal)}</dd></div>
        </dl>
      </section>`;
    return;
  }

  /* ---------- Halaman detail pesanan ---------- */
  document.title = `Pesanan ${pesanan.id} · NusaBrew`;
  $content.innerHTML = `
    <nav class="crumbs" aria-label="Breadcrumb">
      <a href="index.html">Beranda</a> ›
      <a href="profile.html">Profil</a> ›
      <span aria-current="page">${esc(pesanan.id)}</span>
    </nav>

    <section class="page-head page-head--rapat">
      <div class="order-judul">
        <h1 class="t-display">${esc(pesanan.id)}</h1>
        ${statusBadge(pesanan.status)}
      </div>
      <p class="t-lead">Dipesan ${formatTanggal(pesanan.tanggal)} ·
        ${pesanan.items.reduce((n, i) => n + i.qty, 0)} barang</p>
    </section>

    <section class="order-card">
      <h2>Status Pengiriman</h2>
      <div class="tracker-wrap">${trackerHTML(pesanan)}</div>
    </section>

    <section class="order-card">
      <h2 class="order-card__judul order-card__judul--rapat">Barang</h2>
      ${orderLinesHTML(pesanan, true)}
    </section>

    <section class="split split--pesanan">
      <div class="order-card order-card--flush">
        <h2 class="order-card__judul">Pengiriman &amp; Pembayaran</h2>
        <dl class="info-grid">
          <div><dt>Penerima</dt><dd>${esc(kirim.nama)}</dd></div>
          <div><dt>Telepon</dt><dd class="t-num">${esc(kirim.telepon)}</dd></div>
          <div class="info-grid__penuh"><dt>Alamat</dt><dd>${esc(alamatLengkap)}</dd></div>
          <div><dt>Metode Pembayaran</dt><dd>${esc(labelBayar(pesanan))}</dd></div>
          <div><dt>Email</dt><dd>${esc(kirim.email)}</dd></div>
        </dl>
      </div>
      <aside class="summary" aria-label="Rincian biaya">
        <h2>Rincian Biaya</h2>
        ${biayaHTML(pesanan)}
        ${/* Tanpa ini halaman detail jadi jalan buntu untuk pesanan yang belum
             dibayar: ia menerangkan tagihannya, lalu tidak menawarkan cara
             membayarnya. */ ''}
        ${pesanan.status === 'belum-bayar'
          ? `<a class="btn btn--primary btn--lg btn--block"
               href="payment.html?id=${encodeURIComponent(pesanan.id)}">Bayar Sekarang</a>`
          : ''}
        <p class="summary__note">${icon('shield')}
          <span>${pesanan.status === 'dibatalkan'
            ? 'Pesanan dibatalkan — tidak ada tagihan yang diteruskan.'
            : pesanan.status === 'belum-bayar'
              ? 'Menunggu pembayaranmu. Dana baru diteruskan ke petani setelah pesanan diterima.'
              : 'Pembayaran terverifikasi. Dana diteruskan ke petani setelah pesanan diterima.'}</span></p>
      </aside>
    </section>`;
});
