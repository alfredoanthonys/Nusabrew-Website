/* ==========================================================================
   NusaBrew — Panel Admin (PRD.md F7)

   Empat panel, dipilih lewat hash: Ringkasan, Pesanan, Produk, Petani.

   Kerangkanya milik konsol sendiri (.adm-topbar, .adm-layout, .adm-nav), bukan
   pinjaman dari halaman profil seperti dulu — alasannya ditulis di
   renderAdminHeader() di js/ui.js dan di css/pages/admin.css.

   Yang paling penting di sini satu tombol: "Tandai Dikirim". Di versi
   localStorage tidak ada satu baris kode pun yang pernah menulis status
   'dikirim', jadi pesanan mentok di "Dikemas" dan bersamanya tab Dikirim,
   tombol "Pesanan Diterima", status selesai, pengajuan pengembalian, serta
   SELURUH fitur ulasan tidak pernah bisa dijangkau dari peramban yang bersih.
   Tombol itulah jalan keluarnya.

   Halaman ini tidak menjaga dirinya sendiri: yang menolak bukan-admin adalah
   butuhAdmin di server, dan setiap rute /api/admin lewat sana. Penjagaan di
   bawah cuma supaya orang yang salah alamat membaca kalimat yang masuk akal,
   bukan deretan galat.

   Butuh: store.js, forms.js, orders-ui.js
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  await NB.bootstrap();
  /* Kerangka konsol: bilah gelapnya sendiri, tanpa navigasi toko dan tanpa
     satu pun perkakas keranjang. Footernya hilang sendiri karena admin.html
     memang tidak punya #site-footer. */
  initChrome('', { admin: true });

  const $side    = document.getElementById('adm-side');
  const $content = document.getElementById('content');
  const user = Session.get();

  if (!user || user.role !== 'admin') {
    document.querySelector('.adm-layout').classList.add('adm-layout--tamu');
    $content.innerHTML = `<div class="empty">
      <span class="empty__icon">${icon('shield')}</span>
      <h1>Halaman ini hanya untuk admin</h1>
      <p>${user
        ? 'Akun yang sedang masuk bukan akun admin.'
        : 'Masuk dulu dengan akun admin untuk membuka panel ini.'}</p>
      <a class="btn btn--primary btn--lg btn--pill" href="${
        user ? 'index.html' : 'login.html?next=admin.html'}">${
        user ? 'Kembali ke Beranda' : 'Masuk'}</a>
    </div>`;
    return;
  }

  const MENU = [
    { hash: '#ringkasan', label: 'Ringkasan', ikon: 'box' },
    { hash: '#pesanan',   label: 'Pesanan',   ikon: 'truck' },
    { hash: '#produk',    label: 'Produk',    ikon: 'tag' },
    { hash: '#petani',    label: 'Petani',    ikon: 'sprout' }
  ];

  /* Data panel disimpan di sini supaya berpindah tab tidak menarik ulang
     semuanya dari server tiap kali. Yang menulis memanggil muat() lagi. */
  let ringkasan = null;
  let pesanan = [];
  let produk = [];
  let petani = [];
  let tabPesanan = 'dikemas';   /* yang paling butuh tindakan dibuka lebih dulu */
  let cari = '';

  function halaman() {
    const h = location.hash;
    return MENU.some(m => m.hash === h) ? h : '#ringkasan';
  }

  /* --- Bilah samping -------------------------------------------------------
     Navigasi saja. Blok foto-dan-nama yang dulu ada di sini datang dari
     halaman profil, tempat ia masuk akal: di sana yang dilihat pembeli memang
     akunnya sendiri. Di konsol, identitas sudah tertulis di bilah atas, jadi
     mengulangnya di samping cuma memakan ruang di atas menu — dan avatar bulat
     adalah idiom halaman profil, persis yang membuat konsol ini terbaca seperti
     halaman toko. Konsol penjual mana pun menaruh identitas di bilah atas dan
     menyisakan sisi kiri untuk navigasi saja.

     "Profil Saya" juga pindah ke bilah atas: ia jalan keluar dari konsol, dan
     jalan keluar tidak duduk di antara tujuan-tujuan di dalamnya. */
  function renderSide() {
    const aktif = halaman();
    const antre = ringkasan ? ringkasan.perluDikirim : 0;

    $side.className = 'adm-side';
    $side.innerHTML = `
      <nav class="adm-nav" aria-label="Menu konsol admin">
        <p class="adm-nav__judul">Kelola</p>
        ${MENU.map(m => `
          <a class="adm-nav__item ${m.hash === aktif ? 'is-active' : ''}" href="${m.hash}">
            ${icon(m.ikon)} <span>${m.label}</span>
            ${m.hash === '#pesanan' && antre
              ? `<span class="adm-nav__antre">${antre}</span>` : ''}
          </a>`).join('')}
      </nav>`;
  }

  /* --- Ringkasan ---------------------------------------------------------- */
  function renderRingkasan() {
    if (!ringkasan) { $content.innerHTML = memuat(); return; }
    const s = ringkasan.status || {};
    const kartu = (num, label, aksen) => `
      <div class="stat-card ${aksen ? 'stat-card--accent' : ''}">
        <span class="stat-card__num t-num">${num}</span>
        <span class="stat-card__label">${label}</span>
      </div>`;

    $content.innerHTML = `
      <h1 class="adm-judul">Ringkasan</h1>
      <p class="adm-sub">Keadaan toko hari ini, dan apa yang sedang menunggu ditangani.</p>

      <div class="stat-strip adm-stats">
        ${kartu(ringkasan.perluDikirim || 0, 'Menunggu dikirim', ringkasan.perluDikirim > 0)}
        ${kartu(ringkasan.perluDitinjau || 0, 'Pengembalian ditinjau')}
        ${kartu(ringkasan.produkAktif || 0, 'Produk aktif')}
        ${kartu(ringkasan.pembeli || 0, 'Pembeli terdaftar')}
      </div>

      <div class="stat-strip adm-stats">
        ${kartu(formatRupiah(ringkasan.omzet || 0), 'Omzet berjalan')}
        ${kartu(s['belum-bayar'] || 0, 'Belum bayar')}
        ${kartu(s['dikirim'] || 0, 'Dalam perjalanan')}
        ${kartu(s['selesai'] || 0, 'Selesai')}
      </div>

      <p class="t-sm t-muted">Omzet menghitung pesanan yang sedang berjalan dan yang
      sudah selesai. Pesanan yang dibatalkan tidak pernah jadi uang, jadi tidak
      ikut dihitung.</p>`;
  }

  /* --- Pesanan ------------------------------------------------------------ */
  const TAB_PESANAN = [
    { kunci: 'dikemas',      label: 'Perlu Dikirim' },
    { kunci: 'pengembalian', label: 'Pengembalian' },
    { kunci: 'belum-bayar',  label: 'Belum Bayar' },
    { kunci: 'dikirim',      label: 'Dikirim' },
    { kunci: 'selesai',      label: 'Selesai' },
    { kunci: 'dibatalkan',   label: 'Dibatalkan' },
    { kunci: '',             label: 'Semua' }
  ];

  /* Tombol yang muncul per status. Tabel, bukan rangkaian if: aturan yang
     terkumpul di satu tempat bisa dibaca sekaligus. Server tetap memeriksa
     ulang semuanya — tombol yang salah tampil paling jauh menghasilkan pesan
     galat, bukan data yang salah. */
  const AKSI_PESANAN = {
    'dikemas': [
      { aksi: 'kirim', label: 'Tandai Dikirim', gaya: 'btn--primary',
        judul: 'Tandai Dikirim',
        pesan: 'Pesanan ini akan berpindah ke status Dikirim, dan pembeli bisa menekan "Pesanan Diterima" setelah paketnya sampai.' },
      { aksi: 'batal', label: 'Batalkan', gaya: 'btn--ghost',
        judul: 'Batalkan Pesanan', gayaYa: 'btn--danger',
        pesan: 'Barangnya dikembalikan ke stok dan pesanannya tidak bisa dipulihkan lagi.' }
    ],
    'belum-bayar': [
      { aksi: 'batal', label: 'Batalkan', gaya: 'btn--ghost',
        judul: 'Batalkan Pesanan', gayaYa: 'btn--danger',
        pesan: 'Barangnya dikembalikan ke stok dan pesanannya tidak bisa dipulihkan lagi.' }
    ],
    'dikirim': [
      { aksi: 'selesai', label: 'Tandai Selesai', gaya: 'btn--secondary',
        judul: 'Tandai Selesai',
        pesan: 'Biasanya pembeli sendiri yang menekan "Pesanan Diterima". Pakai ini kalau ia tidak melakukannya.' }
    ],
    'pengembalian': [
      { aksi: 'terima-pengembalian', label: 'Setujui', gaya: 'btn--primary',
        judul: 'Setujui Pengembalian',
        pesan: 'Pesanan ditandai dibatalkan dan barangnya kembali ke stok.' },
      { aksi: 'tolak-pengembalian', label: 'Tolak', gaya: 'btn--ghost',
        judul: 'Tolak Pengembalian', gayaYa: 'btn--danger',
        pesan: 'Pesanan kembali berstatus selesai. Kabari pembelinya lewat email, ya.' }
    ]
  };

  function barisPesananHTML(o) {
    const barang = o.items.reduce((n, i) => n + i.qty, 0);
    const aksi = (AKSI_PESANAN[o.status] || []).map(a =>
      `<button type="button" class="btn ${a.gaya} btn--sm js-aksi"
        data-id="${esc(o.id)}" data-aksi="${esc(a.aksi)}">${esc(a.label)}</button>`).join('');

    return `<tr>
      <td><a href="order-detail.html?id=${encodeURIComponent(o.id)}"><b>${esc(o.id)}</b></a>
        <span class="adm-sel__sub">${formatTanggal(o.tanggal)}</span></td>
      <td class="adm-tabel__lebar">
        <div class="adm-sel">
          <img src="${esc(o.items[0] ? o.items[0].gambar : '')}" alt="" width="40" height="40">
          <div>${esc(o.pembeli ? o.pembeli.nama : o.pengiriman.nama)}
            <span class="adm-sel__sub">${barang} barang · ${esc(o.pengiriman.kota)}</span></div>
        </div>
      </td>
      <td>${esc(labelBayar(o))}</td>
      <td class="adm-tabel__num t-num">${formatRupiah(o.total)}</td>
      <td>${statusBadge(o.status)}</td>
      <td class="adm-tabel__aksi">${aksi ||
        `<a class="btn btn--secondary btn--sm" href="order-detail.html?id=${encodeURIComponent(o.id)}">Lihat</a>`}</td>
    </tr>`;
  }

  function renderPesanan() {
    const kunci = cari.trim().toLowerCase();
    const list = pesanan.filter(o => !kunci
      || o.id.toLowerCase().includes(kunci)
      || (o.pembeli && o.pembeli.nama.toLowerCase().includes(kunci))
      || (o.pembeli && o.pembeli.email.toLowerCase().includes(kunci)));

    $content.innerHTML = `
      <h1 class="adm-judul">Pesanan</h1>
      <p class="adm-sub">Pesanan yang sudah dibayar menunggu ditandai dikirim di sini.</p>

      <div class="tabs beli-tabs" role="tablist">
        ${TAB_PESANAN.map(t => `<button type="button" role="tab" data-tab="${t.kunci}"
          aria-selected="${t.kunci === tabPesanan}">${t.label}</button>`).join('')}
      </div>

      <div class="adm-bar">
        <div class="search">
          <span class="search__icon">${icon('search')}</span>
          <input class="search__input" type="search" id="adm-cari"
            placeholder="Cari nomor pesanan, nama, atau email pembeli" value="${esc(cari)}">
        </div>
      </div>

      ${list.length ? `<div class="adm-tabel-bungkus">
        <table class="adm-tabel">
          <thead><tr>
            <th>Pesanan</th><th>Pembeli</th><th>Pembayaran</th>
            <th class="adm-tabel__num">Total</th><th>Status</th>
            <th class="adm-tabel__aksi">Tindakan</th>
          </tr></thead>
          <tbody>${list.map(barisPesananHTML).join('')}</tbody>
        </table>
      </div>` : `<div class="empty">
        <span class="empty__icon">${icon('box')}</span>
        <h2>${cari ? 'Tidak ada pesanan yang cocok' : 'Tidak ada pesanan di tab ini'}</h2>
      </div>`}`;

    $content.querySelectorAll('.beli-tabs button').forEach(b =>
      b.addEventListener('click', () => { tabPesanan = b.dataset.tab; muat(true); }));

    const $cari = document.getElementById('adm-cari');
    $cari.addEventListener('input', () => {
      cari = $cari.value;
      /* Hanya tabelnya yang digambar ulang; kalau seluruh panel ikut, kotak
         pencariannya dibuat ulang dan fokus keyboardnya hilang tiap ketikan. */
      renderPesanan();
      const el = document.getElementById('adm-cari');
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
  }

  /* --- Produk ------------------------------------------------------------- */
  function renderProduk() {
    const kunci = cari.trim().toLowerCase();
    const list = produk.filter(p => !kunci
      || p.nama.toLowerCase().includes(kunci)
      || p.id.toLowerCase().includes(kunci));

    $content.innerHTML = `
      <h1 class="adm-judul">Produk</h1>
      <p class="adm-sub">Produk yang dinonaktifkan hilang dari halaman Belanja, tapi
      tetap terbaca di riwayat pesanan lama.</p>

      <div class="adm-bar">
        <div class="search">
          <span class="search__icon">${icon('search')}</span>
          <input class="search__input" type="search" id="adm-cari"
            placeholder="Cari nama atau id produk" value="${esc(cari)}">
        </div>
        <button type="button" class="btn btn--primary js-produk-baru">${icon('plus')} Tambah Produk</button>
      </div>

      ${list.length ? `<div class="adm-tabel-bungkus">
        <table class="adm-tabel">
          <thead><tr>
            <th>Produk</th><th>Petani</th>
            <th class="adm-tabel__num">Harga</th>
            <th class="adm-tabel__num">Stok</th>
            <th class="adm-tabel__num">Terjual</th>
            <th>Status</th><th class="adm-tabel__aksi">Tindakan</th>
          </tr></thead>
          <tbody>${list.map(p => {
            const f = getPetani(p.petaniId);
            return `<tr>
              <td class="adm-tabel__lebar">
                <div class="adm-sel">
                  <img src="${esc(p.gambar)}" alt="" width="40" height="40">
                  <div><a href="product.html?id=${encodeURIComponent(p.id)}">${esc(p.nama)}</a>
                    <span class="adm-sel__sub">${esc(p.id)} · ${esc(p.jenis)} · ${esc(p.berat)}</span></div>
                </div>
              </td>
              <td>${esc(f ? f.nama : p.petaniId)}</td>
              <td class="adm-tabel__num t-num">${formatRupiah(p.harga)}</td>
              <td class="adm-tabel__num t-num">${p.stok}</td>
              <td class="adm-tabel__num t-num">${p.terjual}</td>
              <td>${p.aktif === false
                ? '<span class="badge badge--neutral">Nonaktif</span>'
                : p.stok === 0
                  ? '<span class="badge badge--low">Stok habis</span>'
                  : '<span class="badge badge--success">Aktif</span>'}</td>
              <td class="adm-tabel__aksi">
                <button type="button" class="btn btn--secondary btn--sm js-produk-ubah"
                  data-id="${esc(p.id)}">Ubah</button>
                ${p.aktif === false
                  ? `<button type="button" class="btn btn--ghost btn--sm js-produk-aktif"
                      data-id="${esc(p.id)}">Aktifkan</button>`
                  : `<button type="button" class="btn btn--ghost btn--sm js-produk-hapus"
                      data-id="${esc(p.id)}">Nonaktifkan</button>`}
              </td>
            </tr>`;
          }).join('')}</tbody>
        </table>
      </div>` : `<div class="empty">
        <span class="empty__icon">${icon('tag')}</span>
        <h2>Tidak ada produk yang cocok</h2>
      </div>`}`;

    pasangCari(renderProduk);
  }

  /* --- Petani ------------------------------------------------------------- */
  function renderPetani() {
    const kunci = cari.trim().toLowerCase();
    const list = petani.filter(f => !kunci
      || f.nama.toLowerCase().includes(kunci)
      || f.daerah.toLowerCase().includes(kunci));

    $content.innerHTML = `
      <h1 class="adm-judul">Petani</h1>
      <p class="adm-sub">Tiap produk wajib menunjuk satu petani, jadi petani yang masih
      menaungi produk tidak bisa dihapus.</p>

      <div class="adm-bar">
        <div class="search">
          <span class="search__icon">${icon('search')}</span>
          <input class="search__input" type="search" id="adm-cari"
            placeholder="Cari nama atau daerah petani" value="${esc(cari)}">
        </div>
        <button type="button" class="btn btn--primary js-petani-baru">${icon('plus')} Tambah Petani</button>
      </div>

      ${list.length ? `<div class="adm-tabel-bungkus">
        <table class="adm-tabel">
          <thead><tr>
            <th>Petani</th><th>Daerah</th><th>Praktik</th>
            <th class="adm-tabel__num">Sejak</th>
            <th class="adm-tabel__num">Produk</th>
            <th class="adm-tabel__aksi">Tindakan</th>
          </tr></thead>
          <tbody>${list.map(f => `<tr>
            <td class="adm-tabel__lebar">
              <div class="adm-sel">
                <img src="${esc(f.foto)}" alt="" width="40" height="40">
                <div><a href="mitra.html">${esc(f.nama)}</a>
                  <span class="adm-sel__sub">${esc(f.id)}</span></div>
              </div>
            </td>
            <td>${esc(f.daerah)}</td>
            <td>${esc(f.praktik)}</td>
            <td class="adm-tabel__num t-num">${f.sejakTahun}</td>
            <td class="adm-tabel__num t-num">${f.jumlahProduk ?? getPetaniProduk(f.id).length}</td>
            <td class="adm-tabel__aksi">
              <button type="button" class="btn btn--secondary btn--sm js-petani-ubah"
                data-id="${esc(f.id)}">Ubah</button>
              <button type="button" class="btn btn--ghost btn--sm js-petani-hapus"
                data-id="${esc(f.id)}">Hapus</button>
            </td>
          </tr>`).join('')}</tbody>
        </table>
      </div>` : `<div class="empty">
        <span class="empty__icon">${icon('sprout')}</span>
        <h2>Tidak ada petani yang cocok</h2>
      </div>`}`;

    pasangCari(renderPetani);
  }

  /* Kotak pencarian dipasang dengan cara yang sama di tiga panel: gambar ulang
     panelnya, lalu kembalikan fokus dan posisi kursornya. */
  function pasangCari(gambarUlang) {
    const $cari = document.getElementById('adm-cari');
    if (!$cari) return;
    $cari.addEventListener('input', () => {
      cari = $cari.value;
      gambarUlang();
      const el = document.getElementById('adm-cari');
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
  }

  function memuat() {
    return `<div class="empty"><span class="empty__icon">${icon('clock')}</span>
      <h2>Memuat...</h2></div>`;
  }

  /* --- Dialog konfirmasi -------------------------------------------------- */
  function konfirmasi({ judul, pesan, tombol, gaya }, saatYa) {
    const el = Modal.buka({
      judul,
      isi: `<p>${esc(pesan)}</p>
        <div class="modal__aksi">
          <button type="button" class="btn btn--secondary" data-tutup>Batal</button>
          <button type="button" class="btn ${gaya || 'btn--primary'} js-ya">${esc(tombol)}</button>
        </div>`
    });
    el.querySelector('.js-ya').addEventListener('click', () => { Modal.tutup(); saatYa(); });
  }

  /* --- Formulir produk ---------------------------------------------------- */
  function formProdukHTML(p) {
    const v = k => esc(p ? (p[k] ?? '') : '');
    const pilihanPetani = petani.map(f =>
      `<option value="${esc(f.id)}" ${p && p.petaniId === f.id ? 'selected' : ''}>${esc(f.nama)}</option>`).join('');

    return `<form id="produk-form" class="adm-form" novalidate>
      <div class="field">
        <label for="pf-id">Id (slug) <span class="req">*</span></label>
        <input class="input" type="text" id="pf-id" name="id" value="${v('id')}"
          placeholder="kopi-gayo" data-rules="wajib" ${p ? 'readonly' : ''}>
        <p class="field__hint">Dipakai di alamat halaman produknya. ${
          p ? 'Tidak bisa diubah — tautan lama akan patah.' : 'Huruf kecil, angka, dan tanda hubung.'}</p>
      </div>
      <div class="field">
        <label for="pf-petani">Petani <span class="req">*</span></label>
        <select class="select" id="pf-petani" name="petaniId">${pilihanPetani}</select>
      </div>
      <div class="field adm-form__penuh">
        <label for="pf-nama">Nama Produk <span class="req">*</span></label>
        <input class="input" type="text" id="pf-nama" name="nama" value="${v('nama')}" data-rules="wajib">
      </div>
      <div class="field">
        <label for="pf-kategori">Kategori <span class="req">*</span></label>
        <select class="select" id="pf-kategori" name="kategori">
          <option value="kopi" ${!p || p.kategori === 'kopi' ? 'selected' : ''}>Kopi</option>
          <option value="teh" ${p && p.kategori === 'teh' ? 'selected' : ''}>Teh</option>
        </select>
      </div>
      <div class="field">
        <label for="pf-jenis">Jenis <span class="req">*</span></label>
        <input class="input" type="text" id="pf-jenis" name="jenis" value="${v('jenis')}"
          placeholder="Arabika" data-rules="wajib">
        <p class="field__hint">Mengisi daftar filter di halaman Belanja.</p>
      </div>
      <div class="field">
        <label for="pf-harga">Harga (Rp) <span class="req">*</span></label>
        <input class="input" type="number" id="pf-harga" name="harga" value="${v('harga')}"
          min="0" step="1000" data-rules="wajib">
      </div>
      <div class="field">
        <label for="pf-berat">Berat <span class="req">*</span></label>
        <input class="input" type="text" id="pf-berat" name="berat" value="${v('berat')}"
          placeholder="100 gr" data-rules="wajib">
      </div>
      <div class="field">
        <label for="pf-stok">Stok <span class="req">*</span></label>
        <input class="input" type="number" id="pf-stok" name="stok" value="${p ? p.stok : 0}"
          min="0" data-rules="wajib">
      </div>
      <div class="field">
        <label for="pf-panen">Panen</label>
        <input class="input" type="text" id="pf-panen" name="panen" value="${v('panen')}"
          placeholder="Juni 2026">
      </div>
      <div class="field adm-form__penuh">
        <label for="pf-gambar">Jalur Gambar <span class="req">*</span></label>
        <input class="input" type="text" id="pf-gambar" name="gambar" value="${v('gambar')}"
          placeholder="assets/produk/kopi-gayo.jpg?v=273" data-rules="wajib">
        <p class="field__hint">Tanpa <code>?v=</code> di ujungnya — versinya ditempelkan server saat menyajikan.</p>
      </div>
      <div class="field">
        <label for="pf-asal">Asal <span class="req">*</span></label>
        <input class="input" type="text" id="pf-asal" name="asal" value="${v('asal')}"
          placeholder="Aceh Tengah, Aceh" data-rules="wajib">
      </div>
      <div class="field">
        <label for="pf-ketinggian">Ketinggian</label>
        <input class="input" type="text" id="pf-ketinggian" name="ketinggian" value="${v('ketinggian')}"
          placeholder="1.400 mdpl">
      </div>
      <div class="field">
        <label for="pf-proses">Proses</label>
        <input class="input" type="text" id="pf-proses" name="proses" value="${v('proses')}"
          placeholder="Semi-washed">
      </div>
      <div class="field">
        <label for="pf-catatan">Catatan Rasa</label>
        <input class="input" type="text" id="pf-catatan" name="catatan"
          value="${p ? esc((p.catatan || []).join(', ')) : ''}" placeholder="Rempah, Cokelat">
        <p class="field__hint">Pisahkan dengan koma.</p>
      </div>
      <div class="field adm-form__penuh">
        <label for="pf-ringkas">Ringkasan <span class="req">*</span></label>
        <input class="input" type="text" id="pf-ringkas" name="ringkas" value="${v('ringkas')}"
          data-rules="wajib">
        <p class="field__hint">Satu kalimat di kartu produk.</p>
      </div>
      <div class="field adm-form__penuh">
        <label for="pf-deskripsi">Deskripsi <span class="req">*</span></label>
        <textarea class="textarea" id="pf-deskripsi" name="deskripsi" rows="4"
          data-rules="wajib">${v('deskripsi')}</textarea>
      </div>
      <div class="field adm-form__penuh">
        <label for="pf-seduh">Saran Seduh</label>
        <textarea class="textarea" id="pf-seduh" name="seduh" rows="2">${v('seduh')}</textarea>
      </div>
      <div class="field adm-form__penuh">
        <label class="cart-pick">
          <input type="checkbox" name="unggulan" ${p && p.unggulan ? 'checked' : ''}>
          <span>Tampilkan di bagian unggulan beranda</span>
        </label>
      </div>
      <div class="modal__aksi adm-form__penuh">
        <button type="button" class="btn btn--secondary" data-tutup>Batal</button>
        <button type="submit" class="btn btn--primary">${p ? 'Simpan Perubahan' : 'Tambah Produk'}</button>
      </div>
    </form>`;
  }

  function bukaFormProduk(p) {
    const el = Modal.buka({
      judul: p ? 'Ubah Produk' : 'Tambah Produk',
      isi: formProdukHTML(p),
      lebar: true
    });
    const form = el.querySelector('#produk-form');
    Validator.hidup(form);
    initSelectKustom(el);

    kirimForm(form, async () => {
      const d = Object.fromEntries(new FormData(form).entries());
      const badan = {
        nama: d.nama.trim(),
        kategori: d.kategori,
        jenis: d.jenis.trim(),
        harga: Number(d.harga),
        berat: d.berat.trim(),
        gambar: d.gambar.trim(),
        petaniId: d.petaniId,
        asal: d.asal.trim(),
        ketinggian: (d.ketinggian || '').trim(),
        proses: (d.proses || '').trim(),
        panen: (d.panen || '').trim(),
        stok: Number(d.stok),
        unggulan: form.elements.unggulan.checked,
        ringkas: d.ringkas.trim(),
        deskripsi: d.deskripsi.trim(),
        seduh: (d.seduh || '').trim(),
        catatan: (d.catatan || '').split(',').map(s => s.trim()).filter(Boolean)
      };
      if (p) await API.patch('/admin/produk/' + encodeURIComponent(p.id), badan);
      else await API.post('/admin/produk', { ...badan, id: d.id.trim() });
      return p ? 'Produk diperbarui.' : 'Produk baru ditambahkan.';
    });
  }

  /* --- Formulir petani ---------------------------------------------------- */
  function barisPraktikHTML(pr) {
    return `<div class="adm-praktik__baris">
      <input class="input" type="text" name="praktikJudul" value="${esc(pr ? pr.judul : '')}"
        placeholder="Naungan Alami" aria-label="Judul praktik">
      <textarea class="textarea" name="praktikTeks" rows="2"
        placeholder="Satu kalimat penjelasan" aria-label="Penjelasan praktik">${esc(pr ? pr.teks : '')}</textarea>
      <button type="button" class="btn btn--ghost btn--sm js-praktik-hapus"
        aria-label="Hapus baris praktik">${icon('trash')}</button>
    </div>`;
  }

  function formPetaniHTML(f) {
    const v = k => esc(f ? (f[k] ?? '') : '');
    return `<form id="petani-form" class="adm-form" novalidate>
      <div class="field">
        <label for="ff-id">Id (slug) <span class="req">*</span></label>
        <input class="input" type="text" id="ff-id" name="id" value="${v('id')}"
          placeholder="ridwan" data-rules="wajib" ${f ? 'readonly' : ''}>
      </div>
      <div class="field">
        <label for="ff-nama">Nama <span class="req">*</span></label>
        <input class="input" type="text" id="ff-nama" name="nama" value="${v('nama')}"
          placeholder="Pak Ridwan Saputra" data-rules="wajib">
      </div>
      <div class="field adm-form__penuh">
        <label for="ff-foto">Jalur Foto <span class="req">*</span></label>
        <input class="input" type="text" id="ff-foto" name="foto" value="${v('foto')}"
          placeholder="assets/kebun/petani-kopi.jpg?v=273" data-rules="wajib">
      </div>
      <div class="field">
        <label for="ff-daerah">Daerah <span class="req">*</span></label>
        <input class="input" type="text" id="ff-daerah" name="daerah" value="${v('daerah')}"
          placeholder="Aceh Tengah, Aceh" data-rules="wajib">
      </div>
      <div class="field">
        <label for="ff-provinsi">Provinsi <span class="req">*</span></label>
        <input class="input" type="text" id="ff-provinsi" name="provinsi" value="${v('provinsi')}"
          placeholder="Aceh" data-rules="wajib">
      </div>
      <div class="field">
        <label for="ff-tahun">Bergabung Sejak <span class="req">*</span></label>
        <input class="input" type="number" id="ff-tahun" name="sejakTahun"
          value="${f ? f.sejakTahun : new Date().getFullYear()}" min="1900"
          max="${new Date().getFullYear()}" data-rules="wajib">
      </div>
      <div class="field">
        <label for="ff-praktik">Praktik Singkat <span class="req">*</span></label>
        <input class="input" type="text" id="ff-praktik" name="praktik" value="${v('praktik')}"
          placeholder="Organik, naungan alami" data-rules="wajib">
      </div>
      <div class="field adm-form__penuh">
        <label for="ff-kutipan">Kutipan <span class="req">*</span></label>
        <input class="input" type="text" id="ff-kutipan" name="kutipan" value="${v('kutipan')}"
          data-rules="wajib">
      </div>
      <div class="field adm-form__penuh">
        <label for="ff-cerita">Cerita <span class="req">*</span></label>
        <textarea class="textarea" id="ff-cerita" name="cerita" rows="5"
          data-rules="wajib">${v('cerita')}</textarea>
      </div>
      <div class="field adm-form__penuh">
        <span class="label">Kartu Cara Bertani</span>
        <div class="adm-praktik" id="ff-praktik-list">
          ${(f && f.praktikDetail && f.praktikDetail.length
            ? f.praktikDetail : [null]).map(barisPraktikHTML).join('')}
        </div>
        <button type="button" class="btn btn--secondary btn--sm js-praktik-tambah">${icon('plus')} Tambah Kartu</button>
        <p class="field__hint">Muncul di halaman detail produk milik petani ini.</p>
      </div>
      <div class="modal__aksi adm-form__penuh">
        <button type="button" class="btn btn--secondary" data-tutup>Batal</button>
        <button type="submit" class="btn btn--primary">${f ? 'Simpan Perubahan' : 'Tambah Petani'}</button>
      </div>
    </form>`;
  }

  function bukaFormPetani(f) {
    const el = Modal.buka({
      judul: f ? 'Ubah Petani' : 'Tambah Petani',
      isi: formPetaniHTML(f),
      lebar: true
    });
    const form = el.querySelector('#petani-form');
    Validator.hidup(form);

    const $list = el.querySelector('#ff-praktik-list');
    el.querySelector('.js-praktik-tambah').addEventListener('click', () => {
      $list.insertAdjacentHTML('beforeend', barisPraktikHTML(null));
    });
    $list.addEventListener('click', e => {
      if (!e.target.closest('.js-praktik-hapus')) return;
      /* Baris terakhir tidak boleh ikut hilang: formulir tanpa satu baris pun
         tidak menyisakan tempat untuk mulai mengetik lagi. */
      if ($list.children.length > 1) e.target.closest('.adm-praktik__baris').remove();
    });

    kirimForm(form, async () => {
      const d = Object.fromEntries(new FormData(form).entries());
      const judul = [...form.querySelectorAll('[name="praktikJudul"]')].map(i => i.value.trim());
      const teks  = [...form.querySelectorAll('[name="praktikTeks"]')].map(i => i.value.trim());
      const badan = {
        nama: d.nama.trim(),
        foto: d.foto.trim(),
        daerah: d.daerah.trim(),
        provinsi: d.provinsi.trim(),
        sejakTahun: Number(d.sejakTahun),
        praktik: d.praktik.trim(),
        kutipan: d.kutipan.trim(),
        cerita: d.cerita.trim(),
        /* Baris yang salah satu isiannya kosong dibuang: kartu tanpa judul atau
           tanpa penjelasan tidak berguna di halaman produk. */
        praktikDetail: judul
          .map((j, i) => ({ judul: j, teks: teks[i] || '' }))
          .filter(p => p.judul && p.teks)
      };
      if (f) await API.patch('/admin/petani/' + encodeURIComponent(f.id), badan);
      else await API.post('/admin/petani', { ...badan, id: d.id.trim() });
      return f ? 'Data petani diperbarui.' : 'Petani baru ditambahkan.';
    });
  }

  /* Pengiriman formulir dialog: validasi, kunci tombol, kirim, lalu tutup dan
     muat ulang. Galat per isian ditempelkan di bawah isiannya lewat jalur yang
     sama dengan galat yang ketahuan di peramban. */
  function kirimForm(form, kerja) {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!Validator.cek(form)) { Toast.error('Masih ada isian yang perlu diperbaiki.'); return; }

      const tombol = form.querySelector('button[type="submit"]');
      const semula = tombol.textContent;
      tombol.disabled = true;
      tombol.textContent = 'Menyimpan...';
      try {
        const pesan = await kerja();
        Modal.tutup();
        Toast.show(pesan);
        await muat(true);
      } catch (err) {
        tandaiGalatServer(form, err.fields);
        Toast.error(err.message || 'Perubahannya gagal disimpan.');
        tombol.disabled = false;
        tombol.textContent = semula;
      }
    });
  }

  /* --- Penangan klik ------------------------------------------------------ */
  $content.addEventListener('click', async e => {
    const aksi = e.target.closest('.js-aksi');
    if (aksi) {
      const daftar = AKSI_PESANAN[pesanan.find(o => o.id === aksi.dataset.id).status] || [];
      const a = daftar.find(x => x.aksi === aksi.dataset.aksi);
      konfirmasi({ judul: a.judul, pesan: a.pesan, tombol: a.label, gaya: a.gayaYa },
        async () => {
          try {
            await API.post(`/admin/pesanan/${encodeURIComponent(aksi.dataset.id)}/${a.aksi}`);
            Toast.show('Pesanan diperbarui.');
          } catch (err) {
            Toast.error(err.message || 'Pesanannya gagal diperbarui.');
          }
          await muat(true);
        });
      return;
    }

    if (e.target.closest('.js-produk-baru')) { bukaFormProduk(null); return; }

    const ubahP = e.target.closest('.js-produk-ubah');
    if (ubahP) { bukaFormProduk(produk.find(p => p.id === ubahP.dataset.id)); return; }

    const hapusP = e.target.closest('.js-produk-hapus');
    if (hapusP) {
      const p = produk.find(x => x.id === hapusP.dataset.id);
      konfirmasi({
        judul: 'Nonaktifkan Produk',
        pesan: `${p.nama} hilang dari halaman Belanja dan tidak bisa dipesan lagi. `
             + 'Barisnya tidak dihapus, jadi riwayat pesanan yang memuatnya tetap terbaca.',
        tombol: 'Nonaktifkan', gaya: 'btn--danger'
      }, async () => {
        try {
          await API.hapus('/admin/produk/' + encodeURIComponent(p.id));
          Toast.show('Produk dinonaktifkan.');
        } catch (err) { Toast.error(err.message || 'Gagal menonaktifkan produk.'); }
        await muat(true);
      });
      return;
    }

    const aktifP = e.target.closest('.js-produk-aktif');
    if (aktifP) {
      try {
        await API.patch('/admin/produk/' + encodeURIComponent(aktifP.dataset.id), { aktif: true });
        Toast.show('Produk diaktifkan kembali.');
      } catch (err) { Toast.error(err.message || 'Gagal mengaktifkan produk.'); }
      await muat(true);
      return;
    }

    if (e.target.closest('.js-petani-baru')) { bukaFormPetani(null); return; }

    const ubahF = e.target.closest('.js-petani-ubah');
    if (ubahF) { bukaFormPetani(petani.find(f => f.id === ubahF.dataset.id)); return; }

    const hapusF = e.target.closest('.js-petani-hapus');
    if (hapusF) {
      const f = petani.find(x => x.id === hapusF.dataset.id);
      konfirmasi({
        judul: 'Hapus Petani',
        pesan: `Profil ${f.nama} dihapus permanen. Ini hanya bisa dilakukan kalau ia sudah tidak menaungi produk mana pun.`,
        tombol: 'Hapus Petani', gaya: 'btn--danger'
      }, async () => {
        try {
          await API.hapus('/admin/petani/' + encodeURIComponent(f.id));
          Toast.show('Petani dihapus.');
        } catch (err) { Toast.error(err.message || 'Gagal menghapus petani.'); }
        await muat(true);
      });
    }
  });

  /* --- Pemuatan dan penggambaran ------------------------------------------ */
  /* Tiap panel cuma menarik data yang dipakainya. Ringkasan ikut ditarik di
     mana pun, karena lencana antrean di menu samping membacanya. */
  async function muat(paksa) {
    const h = halaman();
    try {
      const kerja = [ (!ringkasan || paksa) ? API.get('/admin/ringkasan') : null ];

      if (h === '#pesanan' && (paksa || !pesanan.length)) {
        kerja.push(API.get('/admin/pesanan' + (tabPesanan ? '?status=' + tabPesanan : '')));
      } else kerja.push(null);

      if ((h === '#produk' || h === '#petani') && (paksa || !produk.length)) {
        kerja.push(API.get('/admin/produk'), API.get('/admin/petani'));
      } else kerja.push(null, null);

      const [r, ps, pr, pt] = await Promise.all(kerja);
      if (r) ringkasan = r;
      if (ps) pesanan = ps.pesanan;
      if (pr) produk = pr.produk;
      if (pt) petani = pt.petani;
    } catch (err) {
      Toast.error(err.message || 'Gagal memuat data panel admin.');
    }
    render();
  }

  function render() {
    renderSide();
    const h = halaman();
    if (h === '#pesanan') renderPesanan();
    else if (h === '#produk') renderProduk();
    else if (h === '#petani') renderPetani();
    else renderRingkasan();
  }

  window.addEventListener('hashchange', () => { cari = ''; muat(); });

  $content.innerHTML = memuat();
  renderSide();
  /* Pesanan selalu ditarik ulang saat panelnya dibuka: tab yang aktif
     menentukan penyaringnya, dan datanya berubah tiap kali admin menekan
     tombol. Katalog cukup sekali sampai ada yang menyuntingnya. */
  muat(true);
});
