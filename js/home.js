/* ==========================================================================
   NusaBrew — Beranda
   Mengisi bagian yang berbasis data: produk pilihan, kisi alasan, langkah,
   katalog, petani, dan testimoni. Acuan: DESIGN.md §7.1
   ========================================================================== */

const ALASAN = [
  { ikon: 'tag',       judul: 'Harga Adil',       teks: 'Petani menetapkan harganya sendiri dan menerima bagian terbesar dari setiap penjualan.' },
  { ikon: 'sprout',    judul: 'Ketertelusuran',   teks: 'Setiap produk mencantumkan petani, daerah, ketinggian kebun, dan proses pascapanennya.' },
  { ikon: 'shield',    judul: 'Kualitas Terjaga', teks: 'Setiap lot panen dikurasi dan dicicipi sebelum masuk ke katalog kami.' },
  { ikon: 'handHeart', judul: 'Dampak Langsung',  teks: 'Uangmu sampai ke keluarga petani, bukan ke rantai perantara yang panjang.' }
];

const LANGKAH = [
  { judul: 'Dipetik Saat Matang',           teks: 'Hanya buah merah yang dipetik, satu per satu dengan tangan.' },
  { judul: 'Diolah di Kebun Sendiri',       teks: 'Petani mengupas, memfermentasi, dan menjemur panennya sendiri.' },
  { judul: 'Disangrai dalam Lot Kecil',     teks: 'Setiap lot dicicipi lebih dulu sebelum masuk ke katalog kami.' },
  { judul: 'Dikirim Setelah Disangrai',     teks: 'Dikemas kedap udara dan dikirim dalam hitungan hari, bukan bulan.' }
];

document.addEventListener('DOMContentLoaded', async () => {
  /* Katalog dan keadaan akun datang dari server dalam satu permintaan. Ditunggu
     di sini, sekali, supaya semua pembacaan di bawahnya tetap bisa sinkron. */
  await NB.bootstrap();

  initChrome('index.html');

  /* --- 3 · Katalog: empat produk unggulan saja --- */
  /* Sisanya ada di halaman Belanja, ditautkan lewat CTA di kepala bagian. */
  document.getElementById('katalog-grid').innerHTML =
    PRODUK.filter(p => p.unggulan).slice(0, 4)
      .map(productCardHTML).join('');

  /* --- 4 · Kisi alasan, kartu pertama beraksen emas --- */
  document.getElementById('why-grid').innerHTML = ALASAN.map((a, i) => `
    <article class="feature-card${i === 0 ? ' feature-card--accent' : ''}">
      <span class="icon-chip">${icon(a.ikon)}</span>
      <h3>${a.judul}</h3>
      <p>${a.teks}</p>
    </article>`).join('');

  /* --- Baris tahapan dari kebun ke cangkir --- */
  /* Bagiannya sedang dilepas dari beranda; markup-nya disimpan di
     _old/beranda-perjalanan.html. Perenderannya sengaja ditinggal di sini dan
     dijaga null: begitu markup-nya ditempel kembali, langkahnya langsung
     terisi tanpa perlu menyentuh berkas ini lagi. */
  const howSteps = document.getElementById('how-steps');
  if (howSteps) howSteps.innerHTML = LANGKAH.map((s, i) => `
    <li class="step">
      <div class="step__body">
        <h3>${i + 1}. ${s.judul}</h3>
        <p>${s.teks}</p>
      </div>
    </li>`).join('');

  /* --- 7 · Empat petani --- */
  document.getElementById('featured-farmers').innerHTML =
    PETANI.slice(0, 4).map(farmerCardHTML).join('');

  /* --- 8 · Carousel testimoni --- */
  const quote   = document.getElementById('tm-quote');
  const counter = document.getElementById('tm-counter');
  const faces   = document.getElementById('tm-faces');
  const prev    = document.getElementById('tm-prev');
  const next    = document.getElementById('tm-next');
  let aktif = 0;

  prev.innerHTML = icon('arrowL');
  next.innerHTML = icon('arrowR');
  /* Nama & peran menempel di bawah tiap potret, bukan di satu tempat terpisah,
     supaya terlihat testimoni mana yang sedang dibuka. */
  faces.innerHTML = TESTIMONI.map((t, i) => `
    <button type="button" class="tm__face" data-i="${i}" aria-label="Tampilkan testimoni ${esc(t.nama)}">
      <img src="${esc(t.foto)}" alt="Potret ${esc(t.nama)}" loading="lazy" width="240" height="240">
      <span class="tm__face-name">${esc(t.nama)}</span>
      <span class="tm__face-role">${esc(t.peran)}</span>
    </button>`).join('');

  /* Pergantian testimoni: kutipannya bergeser masuk dari arah yang dituju
     sambil memudar. Di ponsel hanya satu potret yang tampil, jadi potret itu
     ikut bergeser; di desktop deretan potretnya diam, cukup warnanya yang
     berpindah. Dilewati kalau pengunjung meminta gerakan dikurangi. */
  const gerakDikurangi = matchMedia('(prefers-reduced-motion: reduce)');
  const satuPotret = matchMedia('(max-width: 640px)');
  function animasikan(el, arah) {
    if (!el || gerakDikurangi.matches || !el.animate) return;
    el.animate(
      [{ opacity: 0, transform: `translateX(${arah * 16}px)` }, { opacity: 1, transform: 'none' }],
      { duration: 320, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' }
    );
  }

  function tampilkan(i, arah = 0) {
    aktif = (i + TESTIMONI.length) % TESTIMONI.length;
    const t = TESTIMONI[aktif];
    quote.textContent = `"${t.teks}"`;
    counter.textContent = `[ ${aktif + 1} / ${TESTIMONI.length} ]`;
    faces.querySelectorAll('.tm__face').forEach((f, n) => {
      const on = n === aktif;
      f.classList.toggle('is-active', on);
      f.setAttribute('aria-current', on ? 'true' : 'false');
    });
    if (arah) {
      animasikan(quote, arah);
      if (satuPotret.matches) animasikan(faces.querySelector('.tm__face.is-active'), arah);
    }
  }
  prev.addEventListener('click', () => tampilkan(aktif - 1, -1));
  next.addEventListener('click', () => tampilkan(aktif + 1, 1));
  faces.addEventListener('click', e => {
    const f = e.target.closest('.tm__face');
    const ke = f ? Number(f.dataset.i) : aktif;
    if (ke !== aktif) tampilkan(ke, Math.sign(ke - aktif));
  });
  tampilkan(0);
});
