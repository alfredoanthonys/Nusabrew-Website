/* ==========================================================================
   NusaBrew — Detail Produk
   Satu berkas melayani semua produk lewat parameter ?id= (PRD.md F3).
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  /* Katalog dan keadaan akun datang dari server dalam satu permintaan. Ditunggu
     di sini, sekali, supaya semua pembacaan di bawahnya tetap bisa sinkron. */
  await NB.bootstrap();

  initChrome('shop.html');

  const $crumbs  = document.getElementById('crumbs');
  const $content = document.getElementById('content');
  const p = getProduk(param('id'));

  /* --- Produk tidak ditemukan --- */
  if (!p) {
    document.title = 'Produk tidak ditemukan · NusaBrew';
    $crumbs.innerHTML = `<a href="index.html">Beranda</a> › <a href="shop.html">Belanja</a>`;
    $content.innerHTML = `<div class="empty">
      <span class="empty__icon">${icon('search')}</span>
      <h1>Produk tidak ditemukan</h1>
      <p>Produk yang kamu cari sudah tidak tersedia atau tautannya salah.</p>
      <a class="btn btn--primary" href="shop.html">Lihat Semua Produk</a>
    </div>`;
    return;
  }

  const petani  = getPetani(p.petaniId);
  const kategori = p.kategori === 'kopi' ? 'Kopi' : 'Teh';
  const { rata, jumlah } = ratingProduk(p.id);
  const lain = getPetaniProduk(petani.id).filter(x => x.id !== p.id);

  /* Produk serupa: kategori yang sama, tapi dari petani lain — produk petani
     ini sudah punya bagiannya sendiri, jadi tidak diulang di sini. Yang
     jenisnya persis sama (Arabika dengan Arabika, Teh Melati dengan Teh
     Melati) naik lebih dulu, sisanya diurutkan dari yang paling laku. */
  const serupa = PRODUK
    .filter(x => x.id !== p.id && x.petaniId !== p.petaniId && x.kategori === p.kategori)
    .sort((a, b) => (b.jenis === p.jenis) - (a.jenis === p.jenis) || b.terjual - a.terjual);

  /* Yang tampil pertama hanya satu baris penuh; sisanya menunggu tombol "Muat
     Lebih Banyak". Daftar lengkapnya tetap dipegang di sini supaya tombolnya
     tidak perlu menghitung ulang urutannya. */
  const SERUPA_AWAL = 4;

  document.title = `${p.nama} · NusaBrew`;
  $crumbs.innerHTML = `
    <a href="index.html">Beranda</a> ›
    <a href="shop.html">Belanja</a> ›
    <a href="shop.html?kategori=${p.kategori}">${kategori}</a> ›
    <span aria-current="page">${esc(p.nama)}</span>`;

  /* --- Ulasan: gabungan ulasan awal dan ulasan pengguna, terbaru dulu --- */
  const ulasan = getUlasanAwal(p.id).concat(Reviews.forProduct(p.id))
    .sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));

  /* Sebaran bintang untuk batang ringkasan ulasan: indeks 0 = bintang 5. */
  const sebaran = [5, 4, 3, 2, 1].map(b => ({
    bintang: b,
    jumlah: ulasan.filter(u => Math.round(Number(u.rating)) === b).length
  }));

  

  $content.innerHTML = `
  <!-- Blok beli: galeri di kiri, keterangan dan tombol di kanan -->
  <section class="pd">
    <div class="pd__galeri">
      <!-- Satu foto saja: tidak ada foto sudut lain untuk produk ini, dan
           carousel berisi satu gambar cuma menambah kendali yang tidak berguna. -->
      <div class="pd__media">
        <img id="pd-utama" src="${esc(p.gambar)}" alt="${esc(p.nama)} dari ${esc(p.asal)}"
          width="700" height="525">
      </div>
    </div>

    <div class="pd__info">
      <h1 class="pd__title">${esc(p.nama)}</h1>

      ${jumlah ? `<a class="rating-line" href="#ulasan">${starsHTML(rata)}
          <span class="t-num">${String(rata).replace('.', ',')}</span>
          <span class="t-muted">(${jumlah} ulasan)</span></a>`
        : `<span class="rating-line t-muted">Belum ada ulasan</span>`}

      <div class="pd__harga-baris">
        <span class="pd__price">${formatRupiah(p.harga)}</span>
        <span class="pd__weight">per ${esc(p.berat)}</span>
      </div>


      <div class="pd__opsi">
        <span class="pd__opsi-label">Ukuran</span>
        <span class="pd__chip is-active">${esc(p.berat)}</span>
      </div>

      <div class="pd__buy">
        <span class="pd__opsi-label pd__qty-label">Jumlah</span>
        ${qtyHTML(p.id, 1, p.stok)}
        <!-- Di desktop pembungkus ini tidak berkotak (display: contents), jadi
             tombolnya tetap sebaris dengan stepper. Di ponsel ia jadi bar yang
             menempel di bawah layar. -->
        <div class="pd__aksi">
          <button class="btn btn--primary btn--lg js-buy"
            aria-label="Tambah ke Keranjang">${icon('plus')} Keranjang</button>
          <button class="btn btn--secondary btn--lg js-buy-now">Beli Sekarang</button>
        </div>
      </div>
      <p class="pd__stock">
        <span>${p.stok <= 20
          ? `<span class="badge badge--low">Sisa ${p.stok}</span> Segera habis.`
          : `Stok tersedia: ${p.stok}`}</span>
        <span>${icon('truck')} Gratis ongkir di atas ${formatRupiah(ONGKIR_GRATIS)}.</span></p>

      <dl class="pd__meta">
        <div><dt>SKU</dt><dd class="t-num">${esc(p.id.toUpperCase())}</dd></div>
        <!-- Jenis pindah ke sini setelah badge di atas judul dilepas: namanya
             tidak selalu memuat jenisnya ("Biji Kopi Gayo" itu Arabika). -->
        <div><dt>Jenis</dt><dd>${esc(p.jenis)}</dd></div>
        <div><dt>Catatan Rasa</dt><dd>${(p.catatan || []).map(esc).join(', ')}</dd></div>
        <!-- Bukan tautan lagi: profil petaninya sudah ada di kolom kanan tab
             di bawah, jadi tidak perlu melempar pembeli ke halaman lain. -->
        <div><dt>Petani</dt><dd>${esc(petani.nama)}</dd></div>
        <div class="pd__bagikan"><dt>Bagikan</dt><dd>
          <a class="pd__share" id="pd-wa" target="_blank" rel="noopener noreferrer"
            aria-label="Bagikan lewat WhatsApp">${icon('chat')}</a>
          <a class="pd__share" id="pd-mail" aria-label="Bagikan lewat email">${icon('mail')}</a>
          <button type="button" class="pd__share" id="pd-salin" aria-label="Salin tautan">${icon('tag')}</button>
        </dd></div>
      </dl>
    </div>
  </section>

  <!-- Tab: deskripsi, keterangan teknis, dan ulasan -->
  <section class="section pd-tabs" id="ulasan">
    <div class="tabs" role="tablist" id="pd-tablist">
      <button role="tab" aria-selected="true"  data-tab="deskripsi">Deskripsi</button>
      <button role="tab" aria-selected="false" data-tab="info">Informasi Tambahan</button>
      <button role="tab" aria-selected="false" data-tab="ulasan">Ulasan (${jumlah})</button>
    </div>

    <div class="pd-panel" data-panel="deskripsi">
      <p class="t-measure">${esc(p.deskripsi)}</p>
      <h3 class="pd-panel__judul">Cara Menyeduh</h3>
      <p class="t-measure">${esc(p.seduh)}</p>

      <!-- Cerita petaninya menutup deskripsi, bukan jadi bagian sendiri:
           yang dibaca pembeli di sini soal asal-usul produknya. Foto, kutipan,
           dan kartu cara bertani sengaja tidak ikut — cukup ceritanya. -->
      <h3 class="pd-panel__judul">Di Balik Produk Ini</h3>
      <p class="t-measure">${esc(petani.cerita)}</p>
    </div>

    <div class="pd-panel" data-panel="info" hidden>
      <dl class="pd-info">
        <div><dt>Daerah</dt><dd>${esc(p.asal)}</dd></div>
        <div><dt>Ketinggian</dt><dd>${esc(p.ketinggian)}</dd></div>
        <div><dt>Proses</dt><dd>${esc(p.proses)}</dd></div>
        <div><dt>Masa Panen</dt><dd>${esc(p.panen)}</dd></div>
        <div><dt>Berat Bersih</dt><dd>${esc(p.berat)}</dd></div>
        <div><dt>Jenis</dt><dd>${esc(p.jenis)}</dd></div>
        <div><dt>Petani</dt><dd>${esc(petani.nama)}</dd></div>
        <div><dt>Cara Bertani</dt><dd>${esc(petani.praktik)}</dd></div>
      </dl>
    </div>

    <div class="pd-panel" data-panel="ulasan" hidden>
      ${jumlah ? `
      <div class="rv">
        <div class="rv__summary">
          <div class="rv__avg">${String(rata).replace('.', ',')}</div>
          <p class="t-sm t-muted">dari 5</p>
          <div class="rv__stars">${starsHTML(rata)}</div>
          <p class="t-sm t-muted">${jumlah} ulasan</p>
        </div>

        <!-- Sebaran bintang: panjang batang = bagian dari seluruh ulasan. -->
        <ul class="rv__bars">
          ${sebaran.map(b => `
            <li>
              <span class="rv__bars-label">${b.bintang} bintang</span>
              <span class="rv__bar"><span style="width:${jumlah ? (b.jumlah / jumlah * 100) : 0}%"></span></span>
              <span class="rv__bars-num t-num">${b.jumlah}</span>
            </li>`).join('')}
        </ul>
      </div>

      <div class="rv__bar-atas">
        <h3>Daftar Ulasan</h3>
        <label class="rv__sort" id="rv-sort-label">Urutkan
          <select class="select" id="rv-sort">
            <option value="baru">Terbaru</option>
            <option value="tinggi">Rating tertinggi</option>
            <option value="rendah">Rating terendah</option>
          </select>
        </label>
      </div>
      <ul class="rv__list" id="rv-list"></ul>`
      : `<p class="t-muted">Belum ada ulasan untuk produk ini. Jadi yang pertama
         memberi ulasan setelah pesananmu tiba.</p>`}
    </div>
  </section>

  ${lain.length ? `
  <!-- Produk lain dari petani ini -->
  <section class="section section--rapat">
    <div class="section-head section-head--ringkas">
      <div>
        <h2 class="section-head__title">Dari Petani yang Sama</h2>
      </div>
    </div>
    <div class="product-grid">${lain.map(productCardHTML).join('')}</div>
  </section>` : ''}

  ${serupa.length ? `
  <!-- Produk serupa dari petani lain. Beda dengan bagian di atasnya, jarak
       atasnya tidak dinolkan: bagian ini berdiri sendiri, jadi napas di atas
       dan di bawahnya dibuat sama besar. -->
  <section class="section">
    <div class="section-head section-head--ringkas">
      <div>
        <h2 class="section-head__title">Produk Serupa</h2>
      </div>
    </div>
    <div class="product-grid" id="serupa-grid">
      ${serupa.slice(0, SERUPA_AWAL).map(productCardHTML).join('')}
    </div>
    ${serupa.length > SERUPA_AWAL ? `
    <div class="section-more">
      <button class="btn btn--gold" type="button" id="serupa-more">Muat Lebih Banyak</button>
    </div>` : ''}
  </section>` : ''}
  `;

  /* Penanda untuk CSS: halaman ini punya bar beli yang menempel di bawah
     layar ponsel, jadi kaki halaman dan toast perlu bergeser ke atasnya. */
  document.body.classList.add('pd-ada-bar');

  /* "Muat Lebih Banyak" di bagian Produk Serupa: menempelkan satu baris
     berikutnya tiap kali ditekan, lalu tombolnya menghilang begitu daftarnya
     habis. Kartunya disisipkan, bukan digambar ulang semua, supaya kartu yang
     sudah terlihat tidak berkedip. */
  const $more = $content.querySelector('#serupa-more');
  if ($more) {
    const $grid = $content.querySelector('#serupa-grid');
    let tampil = SERUPA_AWAL;
    $more.addEventListener('click', () => {
      $grid.insertAdjacentHTML('beforeend',
        serupa.slice(tampil, tampil + SERUPA_AWAL).map(productCardHTML).join(''));
      tampil += SERUPA_AWAL;
      if (tampil >= serupa.length) $more.closest('.section-more').remove();
    });
  }

  /* Tombol beli memakai kuantitas dari stepper di halaman ini.
     Stepper detail produk tidak terikat ke keranjang, jadi nilainya dibaca
     langsung saat tombol ditekan. */
  const box   = $content.querySelector('.pd__buy .qty');
  const input = box.querySelector('.js-qty-input');
  const dec   = box.querySelector('.js-qty-dec');
  const inc   = box.querySelector('.js-qty-inc');

  function sinkron() {
    const n = Math.max(1, Math.min(p.stok, Number(input.value) || 1));
    input.value = n;
    dec.disabled = n <= 1;
    inc.disabled = n >= p.stok;
  }
  /* Menghentikan penanganan stepper global agar tidak menulis ke keranjang */
  box.removeAttribute('data-id');
  dec.addEventListener('click', () => { input.value = Number(input.value) - 1; sinkron(); });
  inc.addEventListener('click', () => { input.value = Number(input.value) + 1; sinkron(); });
  input.addEventListener('change', sinkron);
  sinkron();

  function tambahKeKeranjang() {
    const hasil = Cart.add(p.id, Number(input.value));
    if (hasil === 'masuk') { mintaMasuk(); return false; }
    if (hasil === 'stok') { Toast.error(`Stok ${p.nama} tinggal ${p.stok}.`); return false; }
    return true;
  }

  $content.querySelector('.js-buy').addEventListener('click', () => {
    if (!tambahKeKeranjang()) return;
    Toast.show(`${p.nama} ditambahkan ke keranjang.`);
    MiniCart.open();
  });

  /* Beli Sekarang: sama seperti tambah ke keranjang, lalu langsung ke checkout
     tanpa membuka mini keranjang. */
  $content.querySelector('.js-buy-now').addEventListener('click', () => {
    if (!tambahKeKeranjang()) return;
    location.href = 'checkout.html';
  });

  /* --- Tab ------------------------------------------------------------- */
  const $tablist = document.getElementById('pd-tablist');
  $tablist.addEventListener('click', e => {
    const tombol = e.target.closest('[data-tab]');
    if (!tombol) return;
    $tablist.querySelectorAll('[data-tab]').forEach(b =>
      b.setAttribute('aria-selected', String(b === tombol)));
    $content.querySelectorAll('.pd-panel').forEach(panel =>
      panel.hidden = panel.dataset.panel !== tombol.dataset.tab);
  });

  /* Tautan rating di atas membuka tab ulasan, bukan cuma menggulir ke sana. */
  const $tautanRating = $content.querySelector('a.rating-line');
  if ($tautanRating) $tautanRating.addEventListener('click', () =>
    $tablist.querySelector('[data-tab="ulasan"]').click());

  /* --- Daftar ulasan: urutan bisa diganti ------------------------------ */
  const $rvList = document.getElementById('rv-list');
  if ($rvList) {
    const $sort = document.getElementById('rv-sort');

    function gambarUlasan() {
      const urut = [...ulasan];
      if ($sort.value === 'tinggi') urut.sort((a, b) => b.rating - a.rating);
      else if ($sort.value === 'rendah') urut.sort((a, b) => a.rating - b.rating);
      else urut.sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));

      $rvList.innerHTML = urut.map(u => `
        <li class="rv__item">
          <div class="rv__head">
            <span class="avatar-initial rv__avatar" aria-hidden="true">${esc(u.nama.trim()[0])}</span>
            <div>
              <span class="rv__name">${esc(u.nama)}</span>
              ${u.orderId ? `<span class="rv__verif">${icon('check')} Pembeli terverifikasi</span>` : ''}
            </div>
            <span class="rv__date">${formatTanggal(u.tanggal)}</span>
          </div>
          ${starsHTML(u.rating)}
          <p>${esc(u.teks)}</p>
        </li>`).join('');
    }
    $sort.addEventListener('change', gambarUlasan);
    gambarUlasan();
    /* Dropdown ini dirender belakangan, jadi versi kustomnya dipasang di sini. */
    initSelectKustom($content);
  }

  /* --- Bagikan --------------------------------------------------------- */
  const tautan = location.href;
  const judulBagi = `${p.nama} di NusaBrew`;
  document.getElementById('pd-wa').href =
    `https://wa.me/?text=${encodeURIComponent(judulBagi + ' ' + tautan)}`;
  document.getElementById('pd-mail').href =
    `mailto:?subject=${encodeURIComponent(judulBagi)}&body=${encodeURIComponent(tautan)}`;
  document.getElementById('pd-salin').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(tautan);
      Toast.show('Tautan produk disalin.');
    } catch {
      Toast.error('Tautan gagal disalin. Salin dari bilah alamat, ya.');
    }
  });
});
