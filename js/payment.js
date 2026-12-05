/* ==========================================================================
   NusaBrew — Halaman Pembayaran (PRD.md F7)

   Dibuka dari tombol "Bayar Sekarang" di halaman Pembelian dan di detail
   pesanan. Sebelum ada halaman ini, tombol itu langsung membuka dialog
   konfirmasi — pembeli diminta menyatakan sudah membayar tanpa pernah
   diperlihatkan apa yang harus dibayar, ke mana, dan sampai kapan.

   Isinya tiga hal, dan tidak lebih: cara membayarnya (kode QRIS atau nomor
   virtual account), jumlah tagihannya, dan sisa waktunya. Dua tombol di
   bawahnya sama-sama sah — bayar sekarang, atau kembali dan bayar nanti.

   Hitungan mundurnya membaca `batasBayar` milik pesanan itu sendiri, yang
   ditetapkan server saat pesanan dibuat. Begitu habis, server yang
   membatalkan pesanannya (tugas terjadwal tiap menit); halaman ini cuma
   berhenti menawarkan tombol bayar dan mengatakan apa yang terjadi.

   Butuh: store.js, orders-ui.js
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  await NB.bootstrap();
  initChrome('profile.html');

  const $content = document.getElementById('content');
  const id = param('id');
  /* Dibuka langsung sesudah checkout, atau dari riwayat pembelian? Yang
     membedakan bukan tampilannya saja: dari alur checkout, halaman ini satu
     tahap di tengah jalan, jadi ia memakai bilah langkah dan berakhir di
     halaman konfirmasi. Dibuka dari riwayat, ia berdiri sendiri — remah roti,
     dan berakhir di detail pesanannya. */
  const dariCheckout = param('dari') === 'checkout';
  let pesanan = Orders.get(id);
  let jam = null;

  /* --- Keadaan yang bukan "siap dibayar" ---------------------------------- */
  function berhenti(judul, teks, tautan, labelTautan) {
    clearInterval(jam);
    $content.innerHTML = `<div class="empty">
      <span class="empty__icon">${icon('alert')}</span>
      <h1>${esc(judul)}</h1>
      <p>${esc(teks)}</p>
      <a class="btn btn--primary btn--lg btn--pill" href="${tautan}">${esc(labelTautan)}</a>
    </div>`;
  }

  if (!Session.isIn()) {
    berhenti('Kamu belum masuk',
      'Masuk dulu untuk melanjutkan pembayaran pesananmu.',
      `login.html?next=payment.html%3Fid%3D${encodeURIComponent(id || '')}`, 'Masuk');
    return;
  }
  if (!pesanan) {
    berhenti('Pesanan tidak ditemukan',
      'Pesanan yang ingin kamu bayar tidak ada di riwayatmu.',
      'profile.html#pembelian', 'Lihat Riwayat Pesanan');
    return;
  }
  if (pesanan.status !== 'belum-bayar') {
    berhenti('Pesanan ini tidak menunggu pembayaran',
      pesanan.status === 'dibatalkan'
        ? 'Pesanan ini sudah dibatalkan, jadi tidak ada yang perlu dibayar.'
        : 'Pembayaran pesanan ini sudah kami terima.',
      `order-detail.html?id=${encodeURIComponent(pesanan.id)}`, 'Lihat Detail Pesanan');
    return;
  }

  document.title = `Pembayaran ${pesanan.id} · NusaBrew`;

  /* --- Panel cara membayar ------------------------------------------------
     Hanya QRIS dan transfer bank yang bisa sampai ke halaman ini: kartu kredit
     tertagih saat pesanan dibuat, dan COD dibayar ke kurir — keduanya tidak
     pernah berstatus "belum bayar". */
  function panelQris() {
    return `
      <h2 class="order-card__judul">Scan Kode QRIS</h2>
      <div class="bayar-qr">
        <img class="bayar-qr__kode" src="assets/pembayaran/qris-kode.png?v=274"
          alt="Kode QRIS untuk pembayaran pesanan ${esc(pesanan.id)}" width="320" height="320">
        <span class="bayar-qr__logo">
          <img src="assets/pembayaran/qris.svg?v=274" alt="QRIS">
        </span>
      </div>
      <ol class="bayar-cara">
        <li>Buka aplikasi bank atau dompet digitalmu.</li>
        <li>Pilih menu <b>Scan QRIS</b>, lalu arahkan ke kode di atas.</li>
        <li>Pastikan nama penerima <b>NusaBrew</b> dan jumlahnya
            <b class="t-num">${formatRupiah(pesanan.total)}</b>.</li>
        <li>Selesaikan pembayaran sebelum waktunya habis.</li>
      </ol>`;
  }

  function panelBank() {
    const bank = pesanan.bank || 'BCA';
    const berkas = { BCA: 'bca', Mandiri: 'mandiri', BRI: 'bri', BNI: 'bni' }[bank] || 'bca';
    return `
      <h2 class="order-card__judul">Transfer ke Virtual Account</h2>
      <div class="bayar-va__bank">
        <img src="assets/pembayaran/${berkas}.svg" alt="${esc(bank)}">
        <span class="t-sm t-muted">${esc(bank)} Virtual Account</span>
      </div>
      <div class="bayar-va">
        <span class="bayar-va__nomor t-num" id="va-nomor">${esc(nomorVA(pesanan))}</span>
        <button type="button" class="btn btn--secondary btn--sm" id="salin-va">Salin</button>
      </div>
      <ol class="bayar-cara">
        <li>Buka aplikasi ${esc(bank)} atau ATM terdekat.</li>
        <li>Pilih menu <b>Transfer</b> lalu <b>Virtual Account</b>.</li>
        <li>Masukkan nomor di atas, lalu periksa nama penerimanya.</li>
        <li>Bayar tepat <b class="t-num">${formatRupiah(pesanan.total)}</b> sebelum waktunya habis.</li>
      </ol>`;
  }

  /* --- Gambar halaman ------------------------------------------------------ */
  function render() {
    const sisa = sisaBayar(pesanan);
    const habis = sisa <= 0;

    $content.innerHTML = `
      ${dariCheckout
        ? `<div class="steps-bar">${stepsBarHTML(2, false)}</div>`
        : `<nav class="crumbs" aria-label="Breadcrumb">
             <a href="index.html">Beranda</a> ›
             <a href="profile.html">Profil</a> ›
             <a href="order-detail.html?id=${encodeURIComponent(pesanan.id)}">${esc(pesanan.id)}</a> ›
             <span aria-current="page">Pembayaran</span>
           </nav>`}

      <section class="page-head page-head--rapat">
        <div class="order-judul">
          <h1 class="t-display">Selesaikan Pembayaran</h1>
          ${statusBadge(pesanan.status)}
        </div>
        <p class="t-lead">Pesanan ${esc(pesanan.id)} menunggu pembayaran lewat
          ${esc(labelBayar(pesanan))}.</p>
      </section>

      <div class="split bayar-grid">
        <div class="order-card order-card--flush">
          ${pesanan.pembayaran === 'transfer-bank' ? panelBank() : panelQris()}
        </div>

        <aside class="summary" aria-label="Rincian pembayaran">
          <div class="bayar-mundur ${habis ? 'is-habis' : sisa < 60000 ? 'is-genting' : ''}" id="mundur-box">
            <span class="bayar-mundur__label">${habis ? 'Waktu pembayaran habis' : 'Bayar dalam'}</span>
            <span class="bayar-mundur__jam" id="mundur">${jamMundur(sisa)}</span>
          </div>

          <div class="bayar-total">
            <span class="bayar-total__label">Total Tagihan</span>
            <strong class="bayar-total__nilai t-num">${formatRupiah(pesanan.total)}</strong>
          </div>

          <div class="summary__row"><span>Nomor Pesanan</span>
            <span class="t-num">${esc(pesanan.id)}</span></div>
          <div class="summary__row"><span>Metode</span>
            <span>${esc(labelBayar(pesanan))}</span></div>
          <div class="summary__row"><span>Jumlah Barang</span>
            <span class="t-num">${pesanan.items.reduce((n, i) => n + i.qty, 0)}</span></div>

          <div class="bayar-aksi">
            ${habis
              ? `<a class="btn btn--primary btn--lg btn--block"
                   href="order-detail.html?id=${encodeURIComponent(pesanan.id)}">Lihat Detail Pesanan</a>`
              : `<button type="button" class="btn btn--primary btn--lg btn--block" id="sudah-bayar">Saya Sudah Bayar</button>
                 <a class="btn btn--secondary btn--lg btn--block" href="profile.html#pembelian">Bayar Nanti</a>`}
          </div>

          <p class="bayar-nota">${habis
            ? 'Pesanan ini dibatalkan otomatis karena lewat tenggat. Barangnya masih bisa kamu pesan ulang kapan saja.'
            : 'Status pesanan diperbarui setelah pembayaranmu kami terima.'}</p>
        </aside>
      </div>`;

    pasang();
    mulaiJam();
  }

  /* --- Penangan tombol ----------------------------------------------------- */
  function pasang() {
    const salin = document.getElementById('salin-va');
    if (salin) salin.addEventListener('click', async () => {
      const nomor = document.getElementById('va-nomor').textContent.trim();
      try {
        await navigator.clipboard.writeText(nomor);
        Toast.show('Nomor virtual account disalin.');
      } catch {
        /* clipboard ditolak peramban (mis. bukan konteks aman). Nomornya
           diseleksi supaya pembeli tinggal menekan salin sendiri. */
        const r = document.createRange();
        r.selectNodeContents(document.getElementById('va-nomor'));
        const s = getSelection();
        s.removeAllRanges(); s.addRange(r);
        Toast.error('Salin otomatis tidak diizinkan peramban. Nomornya sudah disorot.');
      }
    });

    const bayar = document.getElementById('sudah-bayar');
    if (bayar) bayar.addEventListener('click', async () => {
      bayar.disabled = true;
      bayar.textContent = 'Memeriksa pembayaran...';
      try {
        pesanan = await Orders.bayar(pesanan.id);
        clearInterval(jam);
        Toast.show('Pembayaran diterima. Pesananmu masuk antrean kemas.');
        setTimeout(() => {
          /* Dari alur checkout, tahap berikutnya adalah "Selesai" — halaman
             konfirmasi. Dari riwayat, pesanannya sudah lama dibuat dan
             "Pesanan Berhasil Dibuat" akan terbaca aneh; yang dicari di sana
             detailnya. */
          const tujuan = dariCheckout ? 'order-success.html' : 'order-detail.html';
          location.href = `${tujuan}?id=${encodeURIComponent(pesanan.id)}`;
        }, 900);
      } catch (e) {
        /* Yang paling mungkin: tenggatnya baru saja lewat dan server sudah
           membatalkan pesanannya. Halamannya digambar ulang supaya yang
           tampil sesuai keadaan sebenarnya, bukan tombol yang sudah mati. */
        Toast.error(e.message || 'Pembayaran gagal dicatat. Coba lagi, ya.');
        await NB.tarikUlang('pesanan');
        pesanan = Orders.get(id) || pesanan;
        render();
      }
    });
  }

  /* Satu penghitung untuk halaman ini. Begitu habis, halamannya digambar ulang
     sekali — tombol bayarnya hilang dan keterangannya berganti. */
  function mulaiJam() {
    clearInterval(jam);
    const $jam = document.getElementById('mundur');
    const $box = document.getElementById('mundur-box');
    if (!$jam || sisaBayar(pesanan) <= 0) return;

    jam = setInterval(() => {
      const sisa = sisaBayar(pesanan);
      $jam.textContent = jamMundur(sisa);
      $box.classList.toggle('is-genting', sisa > 0 && sisa < 60000);
      if (sisa > 0) return;

      clearInterval(jam);
      /* Server yang benar-benar membatalkannya, jadi keadaannya ditarik ulang
         dulu sebelum digambar — supaya alasan pembatalannya ikut benar. */
      NB.tarikUlang('pesanan').then(() => {
        pesanan = Orders.get(id) || { ...pesanan, status: 'dibatalkan' };
        if (pesanan.status !== 'belum-bayar') {
          berhenti('Waktu pembayaran habis',
            'Pesanan ini dibatalkan otomatis karena lewat tenggat. Barangnya masih bisa kamu pesan ulang kapan saja.',
            `order-detail.html?id=${encodeURIComponent(id)}`, 'Lihat Detail Pesanan');
        } else {
          render();
        }
      });
    }, 1000);
  }

  render();
});
