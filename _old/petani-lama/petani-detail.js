/* ==========================================================================
   NusaBrew — Profil Petani (PRD.md F4)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initChrome('petani.html');

  const $crumbs  = document.getElementById('crumbs');
  const $content = document.getElementById('content');
  const f = getPetani(param('id'));

  if (!f) {
    document.title = 'Petani tidak ditemukan — NusaBrew';
    $crumbs.innerHTML = `<a href="index.html">Beranda</a> › <a href="petani.html">Petani</a>`;
    $content.innerHTML = `<div class="empty">
      <span class="empty__icon">${icon('user')}</span>
      <h1>Petani tidak ditemukan</h1>
      <p>Profil yang kamu cari tidak ada atau tautannya salah.</p>
      <a class="btn btn--primary" href="petani.html">Lihat Semua Petani</a>
    </div>`;
    return;
  }

  const produk = getPetaniProduk(f.id);
  const kategori = [...new Set(produk.map(p => p.kategori))]
    .map(k => k === 'kopi' ? 'Kopi' : 'Teh').join(' & ');

  document.title = `${f.nama} — Petani Mitra NusaBrew`;
  $crumbs.innerHTML = `
    <a href="index.html">Beranda</a> ›
    <a href="petani.html">Petani</a> ›
    <span aria-current="page">${esc(f.nama)}</span>`;

  const media = f.foto
    ? `<img src="${esc(f.foto)}" alt="Kebun ${esc(f.nama)} di ${esc(f.daerah)}" width="1200" height="514">`
    : `<span class="avatar-initial" style="font-size:6rem" aria-hidden="true">${esc(f.nama.split(' ').slice(-1)[0][0])}</span>`;

  $content.innerHTML = `
    <section class="fp-hero">
      <div class="fp-hero__media">${media}</div>
      <div class="fp-hero__card">
        <div>
          <span class="badge badge--mitra">${icon('shield')} Petani Mitra sejak ${f.sejakTahun}</span>
          <h1 class="t-display" style="margin-top:var(--space-3)">${esc(f.nama)}</h1>
          <div class="fp-hero__meta">
            <span>${icon('pin')} ${esc(f.daerah)}</span>
            <span>${icon('sprout')} ${esc(f.praktik)}</span>
            <span>${icon('box')} ${produk.length} produk ${esc(kategori)}</span>
          </div>
        </div>
        <a class="btn btn--primary btn--lg btn--pill" href="#produk-petani">Lihat Produknya</a>
      </div>
    </section>

    <section class="container--narrow" style="padding-inline:0">
      <span class="eyebrow">Ceritanya</span>
      <h2 style="margin-bottom:var(--space-6)">Dari Kebun ${esc(f.daerah.split(',')[0])}</h2>
      <p>${esc(f.cerita)}</p>
      <blockquote class="fp-quote">"${esc(f.kutipan)}"</blockquote>
    </section>

    <section class="section">
      <span class="eyebrow">Cara Bertani</span>
      <h2 style="margin-bottom:var(--space-10)">Yang Membuat Hasilnya Berbeda</h2>
      <div class="praktik-grid">
        ${f.praktikDetail.map(p => `<article class="praktik-card">
          <span class="icon-chip">${icon('sprout')}</span>
          <h3>${esc(p.judul)}</h3>
          <p>${esc(p.teks)}</p>
        </article>`).join('')}
      </div>
    </section>

    <section class="section" id="produk-petani" style="padding-top:0;padding-bottom:var(--space-16)">
      <div class="section-head">
        <div>
          <span class="eyebrow">Produknya</span>
          <h2 class="section-head__title">Produk dari ${esc(f.nama)}</h2>
        </div>
        <p class="section-head__aside">Semua produk di bawah berasal dari kebun yang sama,
        dengan proses dan standar yang sama.</p>
      </div>
      <div class="product-grid">${produk.map(productCardHTML).join('')}</div>
    </section>`;
});
