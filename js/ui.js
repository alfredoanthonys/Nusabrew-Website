/* ==========================================================================
   NusaBrew — UI Bersama
   Header, footer, mini keranjang, toast, ikon, dan pemformat.
   Header/footer dirender dari template string, BUKAN fetch() partial:
   fetch() gagal di protokol file:// dan proyek ini dibuka tanpa dev server
   (DESIGN.md §8.1).
   Butuh: data.js, storage.js, cart.js
   ========================================================================== */

/* --- Pemformat (PRD.md §6.3) -------------------------------------------- */
const BULAN = ['Januari','Februari','Maret','April','Mei','Juni',
               'Juli','Agustus','September','Oktober','November','Desember'];

/** 45000 -> "Rp45.000" */
function formatRupiah(n) {
  return 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
}

/** "2026-05-12" -> "12 Mei 2026" */
function formatTanggal(iso) {
  const d = iso instanceof Date ? iso : new Date(iso);
  if (isNaN(d)) return '';
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

/** Meloloskan teks agar aman disisipkan ke template HTML. */
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
}

/** Nilai parameter URL, mis. ?id=kopi-gayo */
function param(name) { return new URLSearchParams(location.search).get(name); }

/* --- Ikon: satu set SVG inline, mewarisi currentColor -------------------- */
const ICONS = {
  /* Set ikon Lucide — set yang dipakai shadcn/ui.
     Semua 24x24, stroke 2, ujung & sambungan bulat. Diambil apa adanya
     supaya bentuknya persis seperti di shadcn, bukan gambar sendiri. */
  cart:    '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  search:  '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  user:    '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  menu:    '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
  close:   '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  plus:    '<path d="M5 12h14"/><path d="M12 5v14"/>',
  minus:   '<path d="M5 12h14"/>',
  trash:   '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
  arrowUR: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
  arrowR:  '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  arrowL:  '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  chevR:   '<path d="m9 18 6-6-6-6"/>',
  chevD:   '<path d="m6 9 6 6 6-6"/>',
  check:   '<path d="M20 6 9 17l-5-5"/>',
  /* Ekornya menjulur ke pojok kiri-bawah, jadi kotak batas gelembungnya
     berpusat di (11.5, 12.5) — bukan (12, 12) seperti ikon lain. Digeser
     setengah satuan supaya duduk di tengah lingkaran .icon-chip. */
  chat:    '<g transform="translate(.5 -.5)"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></g>',
  mail:    '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  phone:   '<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>',
  pin:     '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  alert:   '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
  eye:     '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  eyeOff:  '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
  leaf:    '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  tag:     '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
  scale:   '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
  sprout:  '<path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>',
  box:     '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  truck:   '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  clock:   '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  shield:  '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  handHeart: '<path d="M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16"/><path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 15 6 6"/><path d="M19.5 8.5c.7-.7 1.5-1.6 1.5-2.7A2.73 2.73 0 0 0 16 4a2.78 2.78 0 0 0-5 1.8c0 1.2.8 2 1.5 2.8L16 12Z"/>',
  star:    '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  logout:  '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
  pencil:  '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
  filter:  '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>'
};

/**
 * @param {string} name kunci di ICONS
 * @param {{cls?:string, fill?:boolean}} [opt]
 */
function icon(name, opt = {}) {
  /* Nama yang salah ketik dulu menghasilkan SVG kosong tanpa keluhan —
     chip ikon jadi lingkaran polos dan tidak ketahuan. Sekarang bersuara. */
  if (!ICONS[name]) console.warn(`[NusaBrew] ikon tidak dikenal: "${name}"`);
  const body = ICONS[name] || '';
  const fill = opt.fill ? 'currentColor' : 'none';
  return `<svg viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" class="${opt.cls || ''}" aria-hidden="true">${body}</svg>`;
}

/** Logo: mark SVG inline, mewarisi currentColor. Menggantikan Logo.jpeg
 *  yang berformat JPEG dan akan jadi kotak putih di panel gelap (DESIGN.md §10.2). */
function logoMark() {
  /* Logo asli NusaBrew. Versi transparan dibuat dari assets/arsip/logo-lama.jpeg?v=294
     supaya tidak jadi kotak putih di footer espresso (DESIGN.md §10.2). */
  return `<img class="brand__mark" src="assets/logo-nusabrew.png?v=294" alt="" width="34" height="34">`;
}

/** Wordmark "nusabrew" (assets/logo-nusabrew-wordmark.png?v=294).
 *
 *  Berkas aslinya berlatar krem penuh, jadi di navbar putih ia jadi kotak krem.
 *  Latarnya ditransparankan sekali di berkasnya, bukan ditambal lewat CSS.
 *
 *  Hanya satu varian: wordmark ini cuma muncul di navbar dan di footer, dan
 *  keduanya berlatar terang — .site-footer memetakan ulang --panel ke --surface
 *  (lihat layout.css), jadi footernya putih, bukan espresso seperti namanya
 *  menyiratkan. Tinta gelap aslinya terbaca di kedua tempat. */
function logoWordmark() {
  /* alt diisi di sini, bukan di logoMark(): mark-nya dekoratif, dan wordmark
     inilah yang menjadi nama tautan berandanya. */
  return `<img class="brand__word" src="assets/logo-nusabrew-wordmark.png?v=294"
    alt="NusaBrew" width="620" height="126">`;
}

/** Wordmark "nusabrew" untuk latar GELAP (assets/logo-nusabrew-wordmark-panel.png?v=294).
 *
 *  Varian kedua, dan satu-satunya alasannya bilah konsol admin.
 *
 *  Berkas typography aslinya (logo-nusabrew-typography.png di akar) berlatar
 *  krem penuh, dan "nusa"-nya bertinta rgb(27,20,11). Bilah konsol --panel
 *  adalah #211A11 — rgb(33,26,17). Kedua warna itu praktis sama: kontrasnya
 *  1,06:1, jadi separuh kata pertamanya HILANG di sana, bahkan setelah
 *  latarnya ditransparankan. Menempelkan berkas aslinya apa adanya justru
 *  menghasilkan kotak krem, persis masalah yang sudah dicatat DESIGN.md §10.2.
 *
 *  Jadi varian ini diturunkan dari berkas typography itu: latar krem dilepas,
 *  "nusa" dibalik ke --panel-text (16,51:1 di --panel), dan "brew" beserta
 *  daunnya DIBIARKAN emas aslinya (6,81:1) — warna mereknya tidak berubah,
 *  yang berubah cuma tinta yang tidak mungkin terbaca. Ini yang dilakukan
 *  sistem merek mana pun untuk latar gelap: logo versi terbalik, bukan logo
 *  yang berbeda.
 *
 *  Dipotong pas ke kotak tintanya (616x122), jadi tidak ada bantalan kosong
 *  yang ikut dihitung saat tingginya dipatok CSS. */
function logoWordmarkPanel() {
  return `<img class="adm-topbar__word" src="assets/logo-nusabrew-wordmark-panel.png?v=294"
    alt="NusaBrew" width="616" height="122">`;
}

/* --- Bintang rating (DESIGN.md §6.19) ------------------------------------ */
function starsHTML(rating) {
  let out = '';
  for (let i = 1; i <= 5; i++) {
    const on = rating >= i - 0.25;
    out += `<svg viewBox="0 0 24 24" class="${on ? 'is-filled' : ''}" fill="currentColor" aria-hidden="true">${ICONS.star}</svg>`;
  }
  return `<span class="stars">${out}</span>`;
}

/** Rata-rata rating produk, menggabungkan ulasan awal dan ulasan pengguna. */
function ratingProduk(productId) {
  const semua = getUlasanAwal(productId).concat(Reviews.forProduct(productId));
  if (!semua.length) return { rata: 0, jumlah: 0 };
  const total = semua.reduce((n, u) => n + Number(u.rating || 0), 0);
  return { rata: Math.round((total / semua.length) * 10) / 10, jumlah: semua.length };
}

/* --- Kartu produk (DESIGN.md §6.15) -------------------------------------- */
/**
 * Kartu produk untuk kisi katalog dan beranda. Kartunya memajang saja: yang
 * memilih jumlah dan menambah ke keranjang adalah halaman detail produk.
 * @param {object} p produk
 * @param {{aksi?: boolean}} [opt] aksi: true menambahkan tombol "Tambah ke
 *   Keranjang" di kaki kartu. Dipakai kisi rekomendasi di halaman keranjang,
 *   tempat pembeli memang sedang menambah barang — bukan di katalog, supaya
 *   kartunya di sana tetap memajang saja.
 */
function productCardHTML(p, opt = {}) {
  const petani = getPetani(p.petaniId);
  const { rata, jumlah } = ratingProduk(p.id);
  const menipis = p.stok <= 20;
  const tautan = `product.html?id=${encodeURIComponent(p.id)}`;

  /* Tata letak kartu produk gaya Tokopedia:
     1. Gambar persegi (1:1)
     2. Nama produk (maksimal 2 baris)
     3. Harga (tebal, langsung di bawah nama)
     4. Petani & Lokasi (ikon pin + nama petani / daerah)
     5. Penilaian & Penjualan (bintang tunggal emas + rating + terjual) */
  const stats = jumlah
    ? `<div class="product-card__stats">
        <span class="product-card__rating">
          <svg class="product-card__star" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICONS.star}</svg>
          <span class="t-num">${String(rata).replace('.', ',')}</span>
        </span>
        <span class="product-card__separator">·</span>
        <span class="product-card__terjual t-num">${p.terjual ? `${p.terjual} terjual` : `${jumlah} ulasan`}</span>
      </div>`
    : `<div class="product-card__stats product-card__stats--kosong">
        <span class="product-card__rating">Belum ada ulasan</span>
        ${p.terjual ? `<span class="product-card__separator">·</span><span class="product-card__terjual t-num">${p.terjual} terjual</span>` : ''}
      </div>`;

  return `<article class="product-card">
    <a class="product-card__media" href="${tautan}" tabindex="-1" aria-hidden="true">
      <img src="${esc(p.gambar)}" alt="" loading="lazy" width="400" height="400">
    </a>
    ${menipis ? `<span class="badge badge--low product-card__stok">Sisa ${p.stok}</span>` : ''}
    <div class="product-card__body">
      <h3 class="product-card__name"><a href="${tautan}">${esc(p.nama)}</a></h3>
      <p class="product-card__price t-num">${formatRupiah(p.harga)}
        <span class="product-card__weight">${esc(p.berat)}</span></p>
      <p class="product-card__farmer">${icon('pin')}
        <span>${esc(petani.nama)} · ${esc(petani.daerah.split(',')[0])}</span></p>
      ${stats}
      ${opt.aksi ? `
        <button type="button" class="btn btn--gold btn--sm btn--block product-card__aksi js-add-cart"
          data-id="${esc(p.id)}" aria-label="Tambah ke Keranjang">${icon('plus')} Keranjang</button>` : ''}
    </div>
  </article>`;
}

/* --- Kartu petani (DESIGN.md §6.16) -------------------------------------- */
function farmerCardHTML(f) {
  const jumlah = getPetaniProduk(f.id).length;
  /* Gambar kebun, bukan potret orang — alt-nya menyebut kebun, bukan wajah.
     Petani tanpa gambar memakai avatar berinisial (DESIGN.md §10.3). */
  const media = f.foto
    ? `<img src="${esc(f.foto)}" alt="Kebun ${esc(f.nama)} di ${esc(f.daerah)}" loading="lazy" width="400" height="500">`
    : `<span class="avatar-initial" aria-hidden="true">${esc(f.nama.split(' ').slice(-1)[0][0])}</span>`;
  /* Kartu ini sengaja bukan tautan: seluruh keterangannya sudah tampil di bawah
     gambar, jadi tidak ada halaman lain yang perlu dituju saat kartu diklik. */
  return `<article class="farmer-card">
    <div class="farmer-card__media">${media}</div>
    <h3>${esc(f.nama)}</h3>
    <span class="farmer-card__region">${icon('pin')} ${esc(f.daerah)}</span>
    <p class="farmer-card__quote">${esc(f.kutipan)}</p>
    <p class="t-caption t-muted farmer-card__meta">${jumlah} produk · Mitra sejak ${f.sejakTahun}</p>
  </article>`;
}

/* --- Toast (DESIGN.md §6.25) --------------------------------------------- */
const Toast = {
  wrap: null,
  ensure() {
    if (!this.wrap) {
      this.wrap = document.createElement('div');
      this.wrap.className = 'toast-wrap';
      this.wrap.setAttribute('role', 'status');
      this.wrap.setAttribute('aria-live', 'polite');
      document.body.appendChild(this.wrap);
    }
    return this.wrap;
  },
  show(pesan, tipe = 'success') {
    const el = document.createElement('div');
    el.className = `toast toast--${tipe}`;
    el.innerHTML = `${icon(tipe === 'error' ? 'alert' : 'check')}<span>${esc(pesan)}</span>`;
    this.ensure().appendChild(el);
    setTimeout(() => {
      el.classList.add('is-out');
      el.addEventListener('animationend', () => el.remove(), { once: true });
    }, 3000);
  },
  error(pesan) { this.show(pesan, 'error'); }
};

/* --- Header (DESIGN.md §6.14) -------------------------------------------- */
const NAV_LINKS = [
  { href: 'index.html',  label: 'Beranda' },
  { href: 'shop.html',   label: 'Belanja' },
  { href: 'about.html',  label: 'Tentang Kami' },
  { href: 'mitra.html',  label: 'Jadi Mitra' }
];

/**
 * @param {string} active berkas halaman yang sedang dibuka, untuk aria-current
 */
function renderHeader(active) {
  const user = Session.get();
  const links = NAV_LINKS.map(l => {
    const cur = l.href === active ? ' aria-current="page"' : '';
    return `<li><a class="nav__link" href="${l.href}"${cur}>${l.label}</a></li>`;
  }).join('');

  /* Sudah masuk: ikon saja, namanya pindah ke aria-label supaya pembaca layar
     tetap tahu konteksnya. Belum masuk: sepasang tombol bertulisan, karena ikon
     orang tidak memberi tahu pengunjung baru bahwa ia belum punya sesi. Masuk
     bergaris emas, Daftar terisi penuh — pendaftaran yang jadi ajakan utamanya. */
  const akun = user
    ? `<a class="nav__account" href="profile.html"
         aria-label="Profil ${esc(user.nama || '')}">${icon('user')}</a>`
    : `<span class="nav__sep" aria-hidden="true"></span>
       <a class="btn btn--gold btn--sm nav__auth" href="login.html">Masuk</a>
       <a class="btn btn--primary btn--sm nav__auth nav__auth--daftar"
          href="register.html">Daftar</a>`;

  return `<nav class="nav" aria-label="Navigasi utama">
    <div class="container nav__inner">
      <button class="icon-btn nav__toggle js-nav-toggle" aria-expanded="false"
        aria-controls="nav-links" aria-label="Buka menu">${icon('menu')}</button>

      <a class="brand" href="index.html">${logoMark()}${logoWordmark()}</a>

      <ul class="nav__links" id="nav-links">${links}</ul>

      <div class="nav__actions">
        <div class="nav__cart js-mini-cart">
          <button class="icon-btn js-cart-open" aria-label="Buka keranjang"
            aria-expanded="false" aria-haspopup="true">
            ${icon('cart')}
            <span class="cart-badge js-cart-badge" aria-live="polite"></span>
          </button>
          <div class="mini-cart js-mini-cart-panel" hidden></div>
        </div>
        ${akun}
      </div>
    </div>
  </nav>`;
}

/* --- Bilah konsol admin --------------------------------------------------
   Bilah tersendiri, bukan navbar toko dengan keranjangnya dilepas.

   Sebelumnya panel admin memakai navbar yang sama persis dengan etalase —
   putih, wordmark yang sama, dan keempat tautan belanja (Beranda, Belanja,
   Tentang Kami, Jadi Mitra) masih di tengahnya — hanya keranjangnya yang
   diganti lencana. Hasilnya: konsol yang tidak bisa dibedakan sekilas dari
   toko, karena satu lencana kecil bukan tanda yang cukup.

   Yang dipakai di sini pola yang sama di semua konsol penjual — Seller
   Centre, Seller Hub, Seller Central, admin Shopify: bilah gelap yang jelas
   bukan warna pemasaran, nama modenya tertulis penuh, NOL navigasi toko, dan
   satu jalan keluar yang diberi nama. Yang sedang menandai pesanan dikirim
   tidak sedang berbelanja; ia tidak butuh Beranda, Jadi Mitra, atau keranjang.

   "Lihat Toko" membuka tab baru dengan sengaja: admin sering perlu memeriksa
   bagaimana produk yang baru disuntingnya terlihat oleh pembeli, dan itu tidak
   boleh berarti kehilangan tempatnya di konsol.

   Warnanya --panel, token panel espresso yang sudah dipakai footer dan blok
   gelap di situs — bukan palet kedua yang harus ikut dirawat.

   Dipanggil initChrome() lewat opsi { admin: true }; tidak ada halaman lain
   yang memakainya. */
function renderAdminHeader() {
  const user = Session.get();

  /* Bilah ini digambar SEBELUM admin.js memeriksa perannya, jadi ia juga
     terlihat oleh tamu yang salah alamat. Untuk mereka tidak ada nama akun
     dan tidak ada tombol Keluar — cuma jalan masuk. */
  const akun = user
    ? `<a class="adm-topbar__akun" href="profile.html">
         ${icon('user')}<span>${esc(user.nama || 'Admin')}</span>
       </a>
       <button type="button" class="adm-topbar__keluar js-adm-keluar">
         ${icon('logout')}<span class="adm-topbar__keluar-teks">Keluar</span>
       </button>`
    : `<a class="adm-topbar__akun" href="login.html?next=admin.html">
         ${icon('user')}<span>Masuk</span>
       </a>`;

  return `<div class="adm-topbar">
    <div class="container adm-topbar__inner">
      <a class="adm-topbar__brand" href="admin.html">
        ${logoMark()}
        ${logoWordmarkPanel()}
        <span class="adm-topbar__mode">Konsol Admin</span>
      </a>
      <div class="adm-topbar__aksi">
        ${/* rel="noopener": tab yang dibuka tidak boleh bisa menyentuh
             window.opener milik konsol yang masih memegang sesi admin. */ ''}
        <a class="adm-topbar__toko" href="index.html" target="_blank" rel="noopener">
          <span>Lihat Toko</span>${icon('arrowUR')}
        </a>
        <span class="adm-topbar__pisah" aria-hidden="true"></span>
        ${akun}
      </div>
    </div>
  </div>`;
}

/* --- Footer (DESIGN.md §6.13) -------------------------------------------- */
function renderFooter() {
  return `<div class="container">
    <div class="footer__grid">
      <div class="footer__brand">
        <span class="brand">${logoMark()}${logoWordmark()}</span>
        <p class="footer__blurb">Marketplace yang menghubungkan kamu langsung
        dengan petani kopi dan teh lokal Indonesia, tanpa perantara.</p>
      </div>
      <div class="footer__col">
        <h3>Jelajahi</h3>
        <ul>
          <li><a href="shop.html">Semua Produk</a></li>
          <li><a href="shop.html?kategori=kopi">Kopi</a></li>
          <li><a href="shop.html?kategori=teh">Teh</a></li>
          <li><a href="mitra.html">Jadi Mitra Petani</a></li>
        </ul>
      </div>
      <div class="footer__col">
        <h3>Akun</h3>
        <ul>
          <li><a href="profile.html#akun">Profil Saya</a></li>
          <li><a href="profile.html#pembelian">Riwayat Pesanan</a></li>
          <li><a href="cart.html">Keranjang</a></li>
          <li><a href="login.html">Masuk</a></li>
        </ul>
      </div>
      <div class="footer__col">
        <h3>Perusahaan</h3>
        <ul>
          <li><a href="about.html">Tentang Kami</a></li>
          <li><a href="about.html#kontak">Hubungi Kami</a></li>
        </ul>
      </div>
    </div>
    <div class="footer__bar">
      <p>© 2026 NusaBrew. Seluruh hak cipta dilindungi.</p>
      <p>${esc(KONTAK.alamat)} · ${esc(KONTAK.email)}</p>
    </div>
  </div>`;
}

/* --- Mini keranjang di header (menggantikan drawer samping) --------------- */
/* Panel kecil yang turun dari ikon keranjang saat disentuh kursor. Isinya
   ringkasan saja — untuk mengubah jumlah atau menghapus barang, pembeli masuk
   ke halaman keranjang lewat tautan "Lihat".

   Hover saja tidak cukup: di layar sentuh tidak ada hover sama sekali, dan
   pengguna papan ketik tidak pernah "menyentuh" apa pun. Jadi panel ini juga
   terbuka lewat klik dan lewat fokus, serta tertutup oleh Escape dan klik di
   luar. */
const MiniCart = {
  wrap: null, panel: null, btn: null, scrim: null, timer: null, htmlTerakhir: null,
  MAKS_BARIS: 4,

  /* Di ponsel (atau layar sentuh tanpa kursor) panel ini tidak dipakai sama
     sekali: tidak ada hover yang bisa memunculkannya, dan panel kecil di
     bawah ikon terlalu sempit untuk layar ponsel. Ikonnya langsung membawa
     ke halaman keranjang. Batas 768px sama dengan batas ponsel di CSS. */
  sentuh: matchMedia('(max-width: 768px), (hover: none)'),

  init() {
    this.wrap = document.querySelector('.js-mini-cart');
    if (!this.wrap) return;
    this.panel = this.wrap.querySelector('.js-mini-cart-panel');
    this.btn = this.wrap.querySelector('.js-cart-open');

    /* Tirai peredup dipasang sekali di <body>, di luar header: kalau ia anak
       header, ia ikut terpotong dan tidak bisa menutupi seluruh layar. */
    this.scrim = document.createElement('div');
    this.scrim.className = 'mini-cart-scrim';
    document.body.append(this.scrim);
    this.scrim.addEventListener('mouseenter', () => this.close());

    /* Jeda saat kursor keluar supaya panel tidak lenyap ketika kursor menyeberang
       celah antara ikon dan panelnya. */
    this.wrap.addEventListener('mouseenter', () => { clearTimeout(this.timer); this.open(); });
    this.wrap.addEventListener('mouseleave', () => {
      this.timer = setTimeout(() => this.close(), 180);
    });
    this.btn.addEventListener('click', e => {
      e.preventDefault();
      if (this.sentuh.matches) { location.href = 'cart.html'; return; }
      this.isOpen() ? this.close() : this.open();
    });
    this.wrap.addEventListener('focusin', () => this.open());
    this.wrap.addEventListener('focusout', e => {
      if (!this.wrap.contains(e.relatedTarget)) this.close();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') this.close(); });
    document.addEventListener('click', e => {
      if (!this.wrap.contains(e.target)) this.close();
    });
  },

  /* Menulis html ke panel hanya kalau isinya benar-benar berubah.

     Menimpa innerHTML setiap kali render() dipanggil punya dua akibat buruk:
     <img> di dalamnya dibuat ulang sehingga sempat berkedip, dan elemen yang
     sedang ditekan kursor ikut lenyap — mousedown dan mouseup jatuh di dua
     elemen berbeda, jadi peramban tidak pernah memunculkan click. Itulah yang
     membuat tautan "Lihat" tidak membawa ke halaman keranjang. */
  tulis(html) {
    if (html === this.htmlTerakhir) return;
    this.htmlTerakhir = html;
    this.panel.innerHTML = html;
  },

  render() {
    if (!this.panel) return;
    const lines = Cart.detailed();

    if (!lines.length) {
      this.tulis(`
        <div class="mini-cart__kosong">
          <h2 class="mini-cart__kosong-judul">Keranjangmu Kosong</h2>
          <p class="mini-cart__kosong-teks">Belum ada kopi atau teh yang kamu pilih.
            Yuk, lihat panen terbaru dari petani mitra kami.</p>
          <a class="btn btn--gold btn--sm" href="shop.html">Mulai Belanja</a>
        </div>`);
      return;
    }

    const tampil = lines.slice(0, this.MAKS_BARIS);
    const sisa = lines.length - tampil.length;

    this.tulis(`
      <div class="mini-cart__head">
        <h2>Keranjang <span class="mini-cart__count">(${Cart.count()})</span></h2>
        <a class="mini-cart__lihat" href="cart.html">Lihat</a>
      </div>
      <ul class="mini-cart__list">
        ${tampil.map(l => `
          <li class="mini-line">
            <img class="mini-line__img" src="${esc(l.produk.gambar)}" alt=""
              width="56" height="56" loading="lazy">
            <div class="mini-line__info">
              <p class="mini-line__nama">${esc(l.produk.nama)}</p>
              <p class="mini-line__meta">${esc(getPetani(l.produk.petaniId).nama)} · ${esc(l.produk.berat)}</p>
            </div>
            <p class="mini-line__harga t-num">${l.qty} x ${formatRupiah(l.produk.harga)}</p>
          </li>`).join('')}
      </ul>
      ${sisa ? `<p class="mini-cart__sisa">+${sisa} produk lainnya</p>` : ''}`);
  },

  open() {
    /* Juga menahan mouseenter/focusin tiruan yang dikirim peramban ponsel
       saat ikonnya disentuh, dan MiniCart.open() dari tombol Keranjang di
       detail produk — di ponsel toast-nya sudah cukup sebagai tanda. */
    if (!this.panel || this.sentuh.matches) return;
    this.render();
    this.panel.hidden = false;
    /* Kelas .is-open dipasang di kerangka berikutnya, bukan bersamaan dengan
       hidden = false: elemen yang baru saja tampil tidak punya keadaan awal
       untuk ditransisikan, jadi animasinya akan dilewati begitu saja. */
    requestAnimationFrame(() => {
      this.wrap.classList.add('is-open');
      this.scrim.classList.add('is-open');
    });
    this.btn.setAttribute('aria-expanded', 'true');
  },

  close() {
    if (!this.panel) return;
    this.wrap.classList.remove('is-open');
    this.scrim.classList.remove('is-open');
    this.btn.setAttribute('aria-expanded', 'false');
    /* Disembunyikan setelah animasi menutupnya selesai supaya tidak lenyap
       mendadak; kalau pengguna mematikan animasi, hidden langsung dipasang. */
    const diam = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (diam) { this.panel.hidden = true; return; }
    clearTimeout(this.tutupTimer);
    this.tutupTimer = setTimeout(() => {
      if (!this.wrap.classList.contains('is-open')) this.panel.hidden = true;
    }, 200);
  },

  isOpen() { return this.wrap && this.wrap.classList.contains('is-open'); }
};

/**
 * Stepper kuantitas. Nilainya tidak disimpan di sini: penangan bersama di
 * initChrome() membaca data-id dan meneruskannya ke Cart.setQty().
 * @param {string} id  id produk, dibaca penangan lewat data-id
 * @param {number} qty jumlah saat ini
 * @param {number} stok batas atas, dipakai menonaktifkan tombol tambah
 * @param {string} [cls] kelas tambahan, mis. 'qty--sm'
 */
function qtyHTML(id, qty, stok, cls = '') {
  return `<div class="qty ${cls}" data-id="${esc(id)}">
    <button type="button" class="js-qty-dec" aria-label="Kurangi jumlah" ${qty <= 1 ? 'disabled' : ''}>${icon('minus')}</button>
    <input type="number" class="js-qty-input" value="${qty}" min="1" max="${stok}" aria-label="Jumlah">
    <button type="button" class="js-qty-inc" aria-label="Tambah jumlah" ${qty >= stok ? 'disabled' : ''}>${icon('plus')}</button>
  </div>`;
}

/** Indikator langkah: Keranjang → Checkout → Selesai (dipakai juga di checkout).
    Langkah yang sudah dilewati jadi tautan supaya pembeli bisa mundur, mis. dari
    Checkout kembali ke Keranjang. Di halaman konfirmasi alurnya sudah tuntas dan
    keranjang sudah dikosongkan, jadi panggil dengan bisaMundur = false supaya
    tautannya tidak jadi jalan buntu. */
function stepsBarHTML(aktif, bisaMundur = true) {
  /* 'Bayar' adalah tahap sungguhan sejak checkout mengarah ke payment.html:
     pesanan QRIS dan transfer bank berhenti di sana sampai dibayar. Tanpa
     tahap ini, halaman pembayaran jadi tempat yang tidak ada di peta — pembeli
     melihat "Checkout" sudah lewat dan "Selesai" belum, tanpa penjelasan
     sedang berada di mana.

     Tahapnya tidak bisa ditautkan (href kosong) walau sudah lewat: kembali ke
     halaman pembayaran butuh nomor pesanannya, dan bilah ini tidak tahu nomor
     itu. Yang menyediakan jalan ke sana adalah tombol "Bayar Sekarang" di
     halaman Pembelian dan di detail pesanan. */
  const langkah = [
    ['Keranjang', 'cart.html'],
    ['Checkout', 'checkout.html'],
    ['Bayar', ''],
    ['Selesai', ''],
  ];
  return langkah.map(([l, href], i) => {
    const kelas = i < aktif ? 'is-done' : i === aktif ? 'is-current' : '';
    const item = bisaMundur && href && i < aktif
      ? `<a class="steps-bar__item ${kelas}" href="${href}">${l}</a>`
      : `<span class="steps-bar__item ${kelas}">${l}</span>`;
    return item + (i < langkah.length - 1 ? icon('chevR') : '');
  }).join('');
}

/* --- Modal (DESIGN.md §11 aksesibilitas) ---------------------------------
   Dialog kecil di tengah layar, dipakai checkout untuk menambah, mengubah,
   dan memilih alamat. Beda dari mini keranjang yang cuma panel gantung: yang
   ini mengunci — latar digelapkan, halaman di bawahnya berhenti bergulir,
   fokus papan ketik terkurung di dalam panel, dan Escape menutupnya. Fokus
   dikembalikan ke tombol pemanggil supaya urutan tab tidak melompat ke awal
   halaman setelah dialognya pergi. */
const Modal = {
  el: null, pemanggil: null, _onKey: null,

  /**
   * @param {{judul: string, isi: string, lebar?: boolean}} opsi isi berupa HTML
   *   yang sudah aman; `lebar` untuk dialog berisi formulir dua kolom
   * @returns {HTMLElement} elemen modal, supaya pemanggil bisa memasang penangan
   */
  buka({ judul, isi, lebar }) {
    this.tutup();
    this.pemanggil = document.activeElement;

    const el = document.createElement('div');
    el.className = 'modal';
    el.innerHTML = `
      <div class="modal__tirai" data-tutup></div>
      <div class="modal__panel${lebar ? ' modal__panel--lebar' : ''}" role="dialog"
           aria-modal="true" aria-labelledby="modal-judul">
        <div class="modal__head">
          <h2 id="modal-judul">${esc(judul)}</h2>
          <button type="button" class="icon-btn" data-tutup aria-label="Tutup">${icon('close')}</button>
        </div>
        <div class="modal__body">${isi}</div>
      </div>`;

    document.body.appendChild(el);
    document.body.classList.add('is-locked');
    this.el = el;

    el.addEventListener('click', e => { if (e.target.closest('[data-tutup]')) this.tutup(); });
    this._onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); this.tutup(); }
      else if (e.key === 'Tab') this._jebakFokus(e);
    };
    document.addEventListener('keydown', this._onKey);

    const awal = el.querySelector('input, select, textarea, button:not([data-tutup])')
              || el.querySelector('[data-tutup]');
    if (awal) awal.focus();
    return el;
  },

  _jebakFokus(e) {
    const bisa = [...this.el.querySelectorAll(
      'a[href], button:not([disabled]), input:not([type="hidden"]), select, textarea')]
      .filter(n => n.offsetParent !== null);
    if (!bisa.length) return;
    const awal = bisa[0], akhir = bisa[bisa.length - 1];
    if (e.shiftKey && document.activeElement === awal) { e.preventDefault(); akhir.focus(); }
    else if (!e.shiftKey && document.activeElement === akhir) { e.preventDefault(); awal.focus(); }
  },

  tutup() {
    if (!this.el) return;
    this.el.remove();
    this.el = null;
    document.removeEventListener('keydown', this._onKey);
    document.body.classList.remove('is-locked');
    if (this.pemanggil && this.pemanggil.isConnected) this.pemanggil.focus();
    this.pemanggil = null;
  }
};

/* --- Ajakan masuk --------------------------------------------------------
   Keranjang menempel pada akun (cart.js), jadi tamu yang menekan "Tambah ke
   Keranjang" tidak diam-diam gagal: dialog ini menjelaskan kenapa, lalu
   menawarkan masuk atau daftar dan mengembalikannya ke halaman ini sesudahnya. */
function mintaMasuk(pesan) {
  const kembali = location.pathname.split('/').pop() || 'index.html';
  const next = encodeURIComponent(kembali + location.search);
  Modal.buka({
    judul: 'Masuk dulu, yuk',
    isi: `<p>${esc(pesan || 'Keranjang menempel pada akunmu, jadi kamu perlu masuk sebelum menambahkan barang.')}</p>
      <p class="t-sm t-muted">Setelah masuk kamu kembali ke halaman ini, dan barangnya tinggal ditambahkan lagi.</p>
      <div class="modal__aksi">
        <a class="btn btn--secondary" href="register.html?next=${next}">Daftar</a>
        <a class="btn btn--primary" href="login.html?next=${next}">Masuk</a>
      </div>`
  });
}

/* --- Akordeon (DESIGN.md §6.10) ------------------------------------------ */
function initAccordion(root) {
  const scope = root || document;
  scope.querySelectorAll('.accordion').forEach(acc => {
    acc.querySelectorAll('.accordion__btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.accordion__item');
        const open = item.classList.contains('is-open');
        /* Hanya satu jawaban terbuka pada satu waktu (PRD.md F10) */
        acc.querySelectorAll('.accordion__item').forEach(i => {
          i.classList.remove('is-open');
          i.querySelector('.accordion__btn').setAttribute('aria-expanded', 'false');
          i.querySelector('.accordion__icon').textContent = '+';
        });
        if (!open) {
          item.classList.add('is-open');
          btn.setAttribute('aria-expanded', 'true');
          item.querySelector('.accordion__icon').textContent = '−';
        }
      });
    });
  });
}

/* --- Pemasangan chrome --------------------------------------------------- */
function updateCartBadge() {
  const n = Cart.count();
  document.querySelectorAll('.js-cart-badge').forEach(b => {
    b.textContent = n;
    b.classList.toggle('is-visible', n > 0);
    b.setAttribute('aria-label', `${n} barang di keranjang`);
  });
}


/* --- Gerak masuk saat digulir -------------------------------------------- */
/* Bagian dan kartu naik sedikit sambil memudar masuk begitu tersentuh layar,
   sekali saja lalu berhenti diamati. Kartu yang sebaris muncul berurutan
   supaya tidak terasa seperti satu blok yang menyala serentak. */
/* .product-card sengaja TIDAK ikut di sini. Kartu produk adalah barang
   dagangan, bukan hiasan: menahannya di opacity 0 sampai tergulir membuat
   kisi yang sebagian ada di bawah lipatan terlihat kosong saat halaman baru
   dibuka — persis yang terjadi pada kisi rekomendasi di halaman keranjang.
   Kartu produk kini langsung tampil di semua halaman. Efek yang sama juga
   membuat kartu sisipan dari tombol "Muat Lebih Banyak" tidak seragam dengan
   kartu di sekitarnya, karena initReveal() sudah selesai berjalan saat kartu
   itu ditambahkan. */
/* .step ikut dikeluarkan, dengan alasan yang sama seperti .product-card di
   atas dan satu tambahan. Baris langkah di halaman Jadi Mitra adalah
   instruksi berurutan, dan efek ini memunculkannya satu per satu dengan jeda
   70ms — yang terbaca bukan sebagai halus, melainkan sebagai daftar yang
   "meletus" satu-satu saat digulir. Instruksi harus ada begitu dibaca. */
const REVEAL_SEL = [
  '.section-head', '.farmer-card', '.feature-card', '.stat-cell',
  '.accordion__item', '.why__media',
  '.tm__quote', '.closing__grid > *'
].join(',');

function initReveal() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;

  const els = [...document.querySelectorAll(REVEAL_SEL)];
  if (!els.length) return;

  const io = new IntersectionObserver((entries, obs) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const sesaudara = [...e.target.parentElement.children]
        .filter(n => n.classList.contains('reveal'));
      const urutan = Math.max(0, sesaudara.indexOf(e.target));
      e.target.style.setProperty('--reveal-delay', `${Math.min(urutan, 5) * 70}ms`);
      e.target.classList.add('is-in');
      obs.unobserve(e.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -8% 0px' });

  /* YANG SUDAH TERLIHAT SAAT HALAMAN DIBUKA TIDAK PERNAH DISEMBUNYIKAN.

     Sebelum ini .reveal dipasang ke SEMUA elemen lebih dulu — termasuk yang
     sedang berada di layar — lalu IntersectionObserver menyalakannya kembali.
     Dua akibatnya, dan keduanya terlihat:

     1. Kepala bagian di layar pertama sempat kosong sesudah halaman dimuat,
        karena pengamatnya baru menjawab satu kerangka kemudian. Di halaman
        Jadi Mitra, bagian "Prosesnya" hilang sebentar setiap kali dibuka.
     2. rootMargin '-8%' memperkecil daerah pengamatan, jadi apa pun yang
        duduk di dekat tepi bawah layar TETAP tak terlihat walau sebenarnya
        ada di layar — dan baru muncul setelah digulir sedikit.

     Karena itu yang diperiksa sekarang posisinya lebih dulu: yang sudah ada
     di layar dibiarkan apa adanya (tanpa .reveal sama sekali, jadi tanpa
     transisi dan tanpa kedipan), dan hanya yang benar-benar di bawah lipatan
     yang dianimasikan. */
  const tinggi = window.innerHeight || document.documentElement.clientHeight;
  els.forEach(el => {
    const b = el.getBoundingClientRect();
    if (b.top < tinggi && b.bottom > 0) return;
    el.classList.add('reveal');
    io.observe(el);
  });
}

/**
 * Memasang header, footer, mini keranjang, dan seluruh perilaku bersama.
 * @param {string} active nama berkas halaman aktif, mis. 'shop.html'
 */
/* --- Dropdown sendiri (DESIGN.md §6.19) ----------------------------------
   Daftar pilihan <select> digambar sistem operasi dan tidak bisa disentuh CSS:
   di macOS ia muncul sebagai panel abu-abu yang gayanya asing di halaman ini.
   Karena itu <select>-nya disembunyikan (tetap ada, jadi nilai, nama isian,
   dan Validator tetap bekerja seperti biasa) lalu diganti tombol + daftar
   sendiri yang mengikuti gaya situs. */
function initSelectKustom(scope) {
  (scope || document).querySelectorAll('select.select').forEach(sel => {
    if (sel.dataset.kustom) return;      /* jangan dipasang dua kali */
    sel.dataset.kustom = '1';

    const bungkus = document.createElement('div');
    bungkus.className = 'pilih';
    sel.parentNode.insertBefore(bungkus, sel);
    bungkus.appendChild(sel);
    sel.classList.add('sr-only');

    const tombol = document.createElement('button');
    tombol.type = 'button';
    tombol.className = 'pilih__tombol';
    tombol.setAttribute('aria-haspopup', 'listbox');
    tombol.setAttribute('aria-expanded', 'false');
    if (sel.id) tombol.setAttribute('aria-labelledby', `${sel.id}-label ${sel.id}-nilai`);

    const nilai = document.createElement('span');
    nilai.className = 'pilih__nilai';
    if (sel.id) nilai.id = `${sel.id}-nilai`;
    tombol.appendChild(nilai);
    tombol.insertAdjacentHTML('beforeend', `<span class="pilih__panah" aria-hidden="true">${icon('chevD')}</span>`);

    const menu = document.createElement('ul');
    menu.className = 'pilih__menu';
    menu.setAttribute('role', 'listbox');
    menu.hidden = true;
    /* Opsi kosong ("Pilih salah satu") tidak ikut ditawarkan di daftar: ia
       cuma placeholder di tombol, bukan pilihan yang masuk akal untuk dipilih. */
    menu.innerHTML = [...sel.options].filter(o => o.value).map((o, i) => `
      <li class="pilih__opsi" role="option" data-nilai="${esc(o.value)}"
          aria-selected="${o.selected}" tabindex="-1" id="${sel.id}-o${i}">
        ${esc(o.textContent)}
      </li>`).join('');

    bungkus.append(tombol, menu);

    const opsi = [...menu.querySelectorAll('.pilih__opsi')];

    function segarkan() {
      const terpilih = sel.options[sel.selectedIndex];
      nilai.textContent = terpilih ? terpilih.textContent : '';
      /* Pilihan kosong dibaca sebagai placeholder, seperti isian teks lain. */
      nilai.classList.toggle('is-kosong', !sel.value);
      opsi.forEach(o => o.setAttribute('aria-selected', String(o.dataset.nilai === sel.value)));
    }

    function buka(ya) {
      menu.hidden = !ya;
      bungkus.classList.toggle('is-open', ya);
      tombol.setAttribute('aria-expanded', String(ya));
      if (ya) (opsi.find(o => o.dataset.nilai === sel.value) || opsi[0]).focus();
    }

    function pilih(o) {
      sel.value = o.dataset.nilai;
      segarkan();
      /* Dua peristiwa: `change` untuk penangan biasa, `input` supaya pesan
         error dari Validator ikut hilang begitu pilihannya diperbaiki. */
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      buka(false);
      tombol.focus();
    }

    tombol.addEventListener('click', () => buka(menu.hidden));
    menu.addEventListener('click', e => {
      const o = e.target.closest('.pilih__opsi');
      if (o) pilih(o);
    });

    /* Papan ketik: panah untuk berpindah, Enter/Spasi memilih, Esc menutup. */
    menu.addEventListener('keydown', e => {
      const i = opsi.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const arah = e.key === 'ArrowDown' ? 1 : -1;
        opsi[(i + arah + opsi.length) % opsi.length].focus();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); pilih(opsi[i]);
      } else if (e.key === 'Escape') {
        buka(false); tombol.focus();
      }
    });
    tombol.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); buka(true); }
    });

    /* Klik di luar menutup daftarnya. */
    document.addEventListener('click', e => {
      if (!bungkus.contains(e.target)) buka(false);
    });

    /* Validator memfokuskan isian yang gagal; yang terlihat adalah tombolnya,
       jadi fokus diteruskan ke sana. */
    sel.addEventListener('focus', () => tombol.focus());

    segarkan();
  });
}

/* Dipisah dari initChrome() karena header bisa digambar ulang setelah sesi
   dicocokkan dengan server, dan penangan yang menempel di tombol lama ikut
   terbuang bersama markup-nya. */
function pasangMenuMobile() {
  const toggle = document.querySelector('.js-nav-toggle');
  const links = document.getElementById('nav-links');
  if (!toggle || !links) return;
  toggle.addEventListener('click', () => {
    const open = links.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
    toggle.innerHTML = icon(open ? 'close' : 'menu');
  });
}

/**
 * @param {string} active
 * @param {{admin?: boolean}} [opsi] admin: kerangka konsol admin —
 *   renderAdminHeader() menggantikan navbar toko, dan seluruh pemasangan
 *   keranjang di bawah dilewati.
 */
/* Banner mode demo: hanya tampil kalau situs berjalan tanpa server (GitHub
   Pages). Menautkan ke halaman yang sama di versi lengkap. Bisa ditutup untuk
   sisa kunjungan. */
function pasangBannerDemo() {
  if (!NB.isStaticMode || document.querySelector('.demo-banner')) return;
  try { if (sessionStorage.getItem('nusabrew.tutupBanner')) return; } catch { /* privat */ }
  const halaman = location.pathname.split('/').pop() || 'index.html';
  const tujuan = NB.URL_LIVE.replace(/\/$/, '') + '/' + halaman + location.search;
  const el = document.createElement('div');
  el.className = 'demo-banner';
  el.setAttribute('role', 'note');
  el.innerHTML = `
    <p class="demo-banner__teks">
      <strong>Versi demo statis</strong> — data hanya tersimpan di peramban ini.
      <a href="${tujuan}">Buka versi live (backend + database) →</a>
    </p>
    <button type="button" class="demo-banner__tutup" aria-label="Tutup banner">×</button>`;
  el.querySelector('.demo-banner__tutup').addEventListener('click', () => {
    try { sessionStorage.setItem('nusabrew.tutupBanner', '1'); } catch { /* privat */ }
    el.remove();
  });
  document.body.prepend(el);
}

function initChrome(active, opsi = {}) {
  pasangBannerDemo();
  const header = document.getElementById('site-header');
  /* Halaman yang tidak punya #site-footer tidak mendapat footer sama sekali —
     itulah cara konsol admin melepasnya, tanpa perlu opsi sendiri. */
  const footer = document.getElementById('site-footer');
  const gambarHeader = () => (opsi.admin ? renderAdminHeader() : renderHeader(active));
  if (header) header.innerHTML = gambarHeader();
  if (footer) { footer.className = 'site-footer'; footer.innerHTML = renderFooter(); }

  /* Konsol admin tidak punya keranjang sama sekali — bukan hanya ikonnya yang
     hilang dari bilahnya. Sebelumnya seluruh perkakas keranjang tetap dipasang
     di admin.html: MiniCart.init(), lencananya, dan empat penangan klik untuk
     tambah/hapus/ubah jumlah. Tidak satu pun bisa terpicu di sana, karena tidak
     ada satu pun tombolnya yang pernah dirender. Sekarang tidak dipasang. */
  if (!opsi.admin) {
    MiniCart.init();
    updateCartBadge();
  }
  initSelectKustom();

  /* Sesi tidak perlu dicocokkan lagi di sini: NB.bootstrap() sudah menanyakan
     keadaan sebenarnya ke server dan menimpa salinan lokalnya SEBELUM baris
     ini berjalan, jadi header digambar benar sejak gambar pertama — tidak ada
     lagi versi lama yang sempat tampil lalu diganti.

     Yang masih bisa mengubah sesi sesudah halaman jadi cuma tombol Keluar,
     dan itu memicu 'nb:session' di bawah. */
  document.addEventListener('nb:session', () => {
    const h = document.getElementById('site-header');
    if (!h) return;
    h.innerHTML = gambarHeader();
    if (!opsi.admin) { MiniCart.init(); updateCartBadge(); }
    pasangMenuMobile();
  });

  /* Bayangan navbar setelah digulir. Bilah admin ikut lewat pemilih yang sama:
     ia menempel di #site-header yang sama dan butuh pemisah yang sama. */
  const nav = document.querySelector('.nav, .adm-topbar');
  if (nav) {
    const onScroll = () => nav.classList.toggle('is-stuck', window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  pasangMenuMobile();

  if (opsi.admin) {
    /* Satu-satunya penangan yang dipasang konsol: tombol Keluar di bilahnya.
       Didelegasikan ke document, bukan ditempel ke tombolnya, supaya ia tetap
       hidup setelah bilahnya digambar ulang oleh 'nb:session' di atas. */
    document.addEventListener('click', async e => {
      if (!e.target.closest('.js-adm-keluar')) return;
      await Session.keluar();
      Toast.show('Kamu sudah keluar.');
      setTimeout(() => { location.href = 'index.html'; }, 700);
    });

    initAccordion();
    requestAnimationFrame(initReveal);
    return;
  }

  /* Hapus satu barang dari keranjang, di mana pun barisnya dirender. */
  document.addEventListener('click', e => {
    const del = e.target.closest('.js-cart-remove');
    if (del) { Cart.remove(del.dataset.id); Toast.show('Barang dihapus dari keranjang.'); }
  });

  /* Tambah ke keranjang langsung dari kartu (kisi rekomendasi). */
  document.addEventListener('click', e => {
    const btn = e.target.closest('.js-add-cart');
    if (!btn) return;
    const produk = getProduk(btn.dataset.id);
    if (!produk) return;
    const hasil = Cart.add(produk.id, 1);
    if (hasil === 'masuk') { mintaMasuk(); return; }
    if (hasil === 'stok') { Toast.error(`Stok ${produk.nama} tinggal ${produk.stok}.`); return; }
    Toast.show(`${produk.nama} ditambahkan ke keranjang.`);
  });

  /* Stepper kuantitas di halaman keranjang */
  document.addEventListener('click', e => {
    const dec = e.target.closest('.js-qty-dec');
    const inc = e.target.closest('.js-qty-inc');
    if (!dec && !inc) return;
    const box = (dec || inc).closest('.qty');
    const input = box.querySelector('.js-qty-input');
    const next = Number(input.value) + (inc ? 1 : -1);
    Cart.setQty(box.dataset.id, next);
  });
  document.addEventListener('change', e => {
    const input = e.target.closest('.js-qty-input');
    if (!input) return;
    const box = input.closest('.qty');
    if (box && box.dataset.id) Cart.setQty(box.dataset.id, Number(input.value));
  });

  /* Setiap perubahan keranjang memperbarui badge dan mini keranjang */
  document.addEventListener('nb:cart', () => {
    updateCartBadge();
    if (MiniCart.isOpen()) MiniCart.render();
  });

  initAccordion();

  /* Dijalankan lewat requestAnimationFrame, bukan langsung: penangan
     DOMContentLoaded halaman (home.js, shop.js, ...) baru mengisi kartunya
     sesudah initChrome, dan rAF menyala setelah semua penangan itu selesai
     tapi masih sebelum gambar pertama dilukis — jadi tidak ada kedipan. */
  requestAnimationFrame(initReveal);
}
