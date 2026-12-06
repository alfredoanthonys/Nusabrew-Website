/* ==========================================================================
   NusaBrew — Tentang Kami
   ========================================================================== */

const MISI = [
  { ikon: 'tag',    judul: 'Harga yang Adil',
    teks: 'Petani menetapkan harganya sendiri dan menerima bagian terbesar dari setiap penjualan, bukan sisa setelah dipotong rantai perantara.' },
  { ikon: 'sprout', judul: 'Asal-Usul yang Jelas',
    teks: 'Setiap produk membawa nama petani, daerah, ketinggian kebun, dan proses pascapanennya. Tidak ada produk anonim di katalog kami.' },
  { ikon: 'shield', judul: 'Bertani yang Lestari',
    teks: 'Kami mengutamakan petani yang bertani tanpa pestisida sintetis, menjaga naungan alami, dan merawat sumber air di sekitar kebunnya.' }
];

/* Empat tahap kerja. Daftar teks di kiri dan kisi foto di kanan dirender dari
   larik yang sama, jadi urutan dan jumlahnya tidak mungkin berbeda. */
const KERJA = [
  { judul: 'Memilih Mitra',      teks: 'Kami mendatangi kebunnya, bukan menunggu sampel dikirim.',
    foto: 'assets/kebun/petani-kunjungan-kebun.jpg?v=294',
    alt:  'Dua petani berbincang di sela pohon kopi saat kunjungan kebun' },
  { judul: 'Mengawasi Panen',    teks: 'Hanya buah matang yang dipetik, satu per satu dengan tangan.',
    foto: 'assets/kebun/petik-ceri-kopi.jpg?v=294',
    alt:  'Tangan petani memetik ceri kopi merah ke dalam ember panen' },
  { judul: 'Menjaga Pascapanen', teks: 'Penyortiran dan penjemuran dilakukan di kebun sendiri.',
    foto: 'assets/kebun/sortir-ceri-kopi.jpg?v=294',
    alt:  'Petani menyortir ceri kopi hasil panen sebelum diolah' },
  { judul: 'Mencicipi Tiap Lot', teks: 'Tidak ada lot yang masuk katalog sebelum dicicipi.',
    foto: 'assets/kebun/cicip-lot-kopi.jpg?v=294',
    alt:  'Penyeduh mencicipi contoh kopi dari deretan mangkuk cupping' }
];

const STATS = [
  { num: '800+',    label: 'Petani Mitra',   note: 'Dari Aceh sampai Kintamani.' },
  { num: '6',       label: 'Daerah Asal',    note: 'Enam sentra kopi dan teh Indonesia.' },
  { num: '3 Juta+', label: 'Cangkir Tersaji', note: 'Sejak platform ini berjalan.', aksen: true },
  { num: '50 Rb+',  label: 'Pelanggan',      note: 'Tersebar di seluruh Indonesia.' }
];

/* Sumbernya KONTAK di data.js supaya tidak ada nomor yang ditulis dua kali */
/* Pesan pembuka WhatsApp diisi di muka, sama seperti di halaman Jadi Mitra,
   supaya pengunjung tidak perlu memikirkan kalimat pertamanya. */
const PESAN_WA = encodeURIComponent('Halo NusaBrew, saya mau bertanya soal ');

const KONTAK_BARIS = [
  { ikon: 'chat',  judul: 'WhatsApp', isi: KONTAK.telepon,
    href: `https://wa.me/${KONTAK.waNomor}?text=${PESAN_WA}`, luar: true },
  { ikon: 'mail',  judul: 'Email',   isi: KONTAK.email,   href: 'mailto:' + KONTAK.email },
  { ikon: 'phone', judul: 'Telepon', isi: KONTAK.telepon, href: 'tel:' + KONTAK.telHref },
  { ikon: 'pin',   judul: 'Alamat',  isi: KONTAK.alamat }
];

document.addEventListener('DOMContentLoaded', async () => {
  /* Katalog dan keadaan akun datang dari server dalam satu permintaan. Ditunggu
     di sini, sekali, supaya semua pembacaan di bawahnya tetap bisa sinkron. */
  await NB.bootstrap();

  initChrome('about.html');

  /* Kartu pertama beraksen emas, mengikuti kisi alasan di beranda. */
  document.getElementById('misi').innerHTML = MISI.map((m, i) => `
    <article class="feature-card${i === 0 ? ' feature-card--accent' : ''}">
      <span class="icon-chip">${icon(m.ikon)}</span>
      <h3>${m.judul}</h3>
      <p>${m.teks}</p>
    </article>`).join('');

  document.getElementById('stats').innerHTML = STATS.map(s => `
    <div class="stat-cell stat-card${s.aksen ? ' stat-card--accent' : ''}">
      <div class="stat-card__num">${s.num}</div>
      <div class="stat-card__label">${s.label}</div>
      <p class="stat-card__note">${s.note}</p>
    </div>`).join('');

  document.getElementById('kontak-list').innerHTML = KONTAK_BARIS.map(k => `
    <li class="kontak-item">
      <span class="icon-chip">${icon(k.ikon)}</span>
      <div>
        <h3>${k.judul}</h3>
        ${k.href
          ? `<a href="${k.href}"${k.luar ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(k.isi)}</a>`
          : `<p>${esc(k.isi)}</p>`}
      </div>
    </li>`).join('');

  /* --- FAQ, pertanyaan pertama terbuka (PRD.md F10) --- */
  /* Bagian FAQ sedang dilepas; markup-nya disimpan di _old/tentang-faq.html.
     Perendernya ditinggal di sini dan dijaga null supaya cukup menempel markup
     itu kembali untuk menghidupkannya. */
  const $faq = document.getElementById('faq-list');
  if ($faq) $faq.innerHTML = FAQ.map((f, i) => `
    <div class="accordion__item${i === 0 ? ' is-open' : ''}">
      <button class="accordion__btn" aria-expanded="${i === 0}" aria-controls="faq-p${i}">
        <h3>${esc(f.q)}</h3>
        <span class="accordion__icon" aria-hidden="true">${i === 0 ? '−' : '+'}</span>
      </button>
      <div class="accordion__panel" id="faq-p${i}"><p>${esc(f.a)}</p></div>
    </div>`).join('');
  /* initAccordion() tidak dipanggil lagi di sini: initChrome() di atas sudah
     memanggilnya, dan memanggil dua kali memasang penangan klik rangkap —
     tiap klik akan membuka lalu langsung menutup jawabannya. */

  /* --- Cara kerja: daftar bernomor + kisi empat foto --- */
  document.getElementById('kerja-list').innerHTML = KERJA.map(k => `
    <li class="step">
      <h3>${esc(k.judul)}</h3>
      <p>${esc(k.teks)}</p>
    </li>`).join('');

  document.getElementById('kerja-grid').innerHTML = KERJA.map(k => `
    <figure class="ab-kerja__sel">
      <img src="${esc(k.foto)}" alt="${esc(k.alt)}" loading="lazy" width="600" height="600">
    </figure>`).join('');

  /* --- Tim: kartu potret + panah gulir --- */
  const $tim = document.getElementById('tim-track');
  $tim.innerHTML = TIM.map(o => `
    <article class="tim-card">
      <img src="${esc(o.foto)}" alt="Potret ${esc(o.nama)}" loading="lazy" width="640" height="800">
      <span class="tim-card__tanda" aria-hidden="true">${icon('arrowUR')}</span>
      <div class="tim-card__isi">
        <span class="tim-card__peran">${esc(o.peran)}</span>
        <h3 class="tim-card__nama">${esc(o.nama)}</h3>
      </div>
    </article>`).join('');

  /* Digulir per satu kartu: lebar kartu + jaraknya dibaca dari layout, bukan
     ditulis ulang di sini, supaya tetap benar kalau ukurannya diubah di CSS. */
  const timPrev = document.getElementById('tim-prev');
  const timNext = document.getElementById('tim-next');
  timPrev.innerHTML = icon('arrowL');
  timNext.innerHTML = icon('arrowR');

  function langkahTim() {
    const kartu = $tim.querySelector('.tim-card');
    if (!kartu) return 0;
    const jarak = parseFloat(getComputedStyle($tim).columnGap) || 0;
    return kartu.getBoundingClientRect().width + jarak;
  }
  timPrev.addEventListener('click', () => $tim.scrollBy({ left: -langkahTim(), behavior: 'smooth' }));
  timNext.addEventListener('click', () => $tim.scrollBy({ left:  langkahTim(), behavior: 'smooth' }));

  /* Panah dimatikan di ujung lintasan supaya tidak terasa rusak saat ditekan. */
  function segarkanPanahTim() {
    const maks = $tim.scrollWidth - $tim.clientWidth - 1;
    timPrev.disabled = $tim.scrollLeft <= 0;
    timNext.disabled = $tim.scrollLeft >= maks;
  }
  $tim.addEventListener('scroll', segarkanPanahTim, { passive: true });
  window.addEventListener('resize', segarkanPanahTim);
  segarkanPanahTim();
});
