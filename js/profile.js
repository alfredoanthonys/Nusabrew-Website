/* ==========================================================================
   NusaBrew — Profil Pengguna
   Dua menu saja: Akun Saya (biodata dan kontak) dan Pembelian (riwayat pesanan
   dengan tab per status). Panelnya dipilih lewat hash, jadi tautan seperti
   profile.html#pembelian bisa dibagikan dan tombol kembali peramban bekerja
   (PRD.md F7, F8). Butuh: orders-ui.js
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  /* Katalog dan keadaan akun datang dari server dalam satu permintaan. Ditunggu
     di sini, sekali, supaya semua pembacaan di bawahnya tetap bisa sinkron. */
  await NB.bootstrap();

  initChrome('profile.html');
  const $side    = document.getElementById('pf-side');
  const $content = document.getElementById('content');
  const user = Session.get();

  /* Belum masuk: arahkan ke halaman masuk, jangan tampilkan data palsu. Menu
     sampingnya ikut pergi — tidak ada akun yang bisa dijelajahi. */
  if (!user) {
    document.querySelector('.pf-layout').classList.add('pf-layout--tamu');
    $content.innerHTML = `<div class="empty">
      <span class="empty__icon">${icon('user')}</span>
      <h1>Kamu belum masuk</h1>
      <p>Masuk dulu untuk melihat profil dan riwayat pesananmu.</p>
      <a class="btn btn--primary btn--lg btn--pill" href="login.html?next=profile.html">Masuk</a>
    </div>`;
    return;
  }

  const MENU = [
    { hash: '#akun',      label: 'Akun Saya', ikon: 'user' },
    { hash: '#pembelian', label: 'Pembelian', ikon: 'box' }
  ];

  /* Tab pembelian: kuncinya cocok dengan status pesanan, kecuali 'semua'. */
  const TAB_BELI = [
    { kunci: 'semua',        label: 'Semua' },
    { kunci: 'belum-bayar',  label: 'Belum Bayar' },
    { kunci: 'dikemas',      label: 'Dikemas' },
    { kunci: 'dikirim',      label: 'Dikirim' },
    { kunci: 'selesai',      label: 'Selesai' },
    { kunci: 'dibatalkan',   label: 'Dibatalkan' },
    { kunci: 'pengembalian', label: 'Pengembalian' }
  ];

  let tabAktif = 'semua';
  let cari = '';
  let jam = null;            /* penghitung mundur batas bayar */

  function halaman() { return location.hash === '#pembelian' ? '#pembelian' : '#akun'; }
  function segarUser() { return Session.get() || user; }

  /* --- Bilah samping ------------------------------------------------------ */
  function renderSide() {
    const u = segarUser();
    const aktif = halaman();
    $side.innerHTML = `
      <div class="pf-side__akun">
        <img class="pf-side__avatar" src="${esc(u.foto || 'assets/orang/avatar-pengguna.jpg?v=268')}"
          alt="Foto profil ${esc(u.nama)}" width="56" height="56">
        <p class="pf-side__nama">${esc(u.nama)}</p>
      </div>
      <nav class="pf-menu" aria-label="Menu profil">
        ${MENU.map(m => `
          <a class="pf-menu__item ${m.hash === aktif ? 'is-active' : ''}" href="${m.hash}">
            ${icon(m.ikon)} <span>${m.label}</span>
          </a>`).join('')}
        ${/* Satu-satunya jalan masuk ke panel admin dari dalam situs. Hanya
             tampil untuk akun admin — pembeli tidak pernah melihat barisnya,
             dan kalaupun ia mengetik alamatnya sendiri, setiap rute /api/admin
             tetap menolaknya. */ ''}
        ${u.role === 'admin'
          ? `<a class="pf-menu__item" href="admin.html">${icon('shield')} <span>Panel Admin</span></a>`
          : ''}
        <button type="button" class="pf-menu__item pf-menu__keluar" id="logout">
          ${icon('logout')} <span>Keluar</span>
        </button>
      </nav>`;

    document.getElementById('logout').addEventListener('click', async () => {
      await Session.keluar();
      Toast.show('Kamu sudah keluar.');
      setTimeout(() => { location.href = 'index.html'; }, 700);
    });
  }

  /* --- Panel akun --------------------------------------------------------- */
  const LABEL_KELAMIN = { pria: 'Pria', wanita: 'Wanita', lainnya: 'Lainnya' };

  function barisAkunHTML(label, isi, kunci, tombol) {
    return `<div class="akun-baris">
      <dt>${label}</dt>
      <dd>${isi}</dd>
      <dd class="akun-baris__aksi">
        <button type="button" class="tautan js-ubah" data-field="${kunci}">${tombol}</button>
      </dd>
    </div>`;
  }

  function renderAkun() {
    const u = segarUser();
    const kosong = '<span class="t-muted">Belum diisi</span>';

    $content.innerHTML = `
      <h1 class="pf-judul">Profil Saya</h1>
      <p class="pf-sub">Kelola informasi akunmu supaya pesanan sampai ke orang yang tepat.</p>

      <div class="akun-grid">
        <div class="akun-foto">
          <img class="akun-foto__img" src="${esc(u.foto || 'assets/orang/avatar-pengguna.jpg?v=268')}"
            alt="Foto profil ${esc(u.nama)}" width="220" height="220">
          <button type="button" class="btn btn--secondary btn--block" id="pilih-foto">Pilih Foto</button>
          <input type="file" id="berkas-foto" accept=".jpg,.jpeg,.png" hidden>
          <p class="akun-foto__nota">Besar file: maksimum 1 MB.<br>
            Ekstensi yang diperbolehkan: .JPG .JPEG .PNG</p>
        </div>

        <div class="akun-data">
          <h2 class="akun-judul">Ubah Biodata Diri</h2>
          <dl class="akun-list">
            ${barisAkunHTML('Nama', esc(u.nama), 'nama', 'Ubah')}
            ${barisAkunHTML('Tanggal Lahir', u.lahir ? formatTanggal(u.lahir) : kosong,
              'lahir', u.lahir ? 'Ubah' : 'Tambah Tanggal Lahir')}
            ${barisAkunHTML('Jenis Kelamin', u.kelamin ? LABEL_KELAMIN[u.kelamin] : kosong,
              'kelamin', u.kelamin ? 'Ubah' : 'Tambah Jenis Kelamin')}
          </dl>

          <h2 class="akun-judul">Ubah Kontak</h2>
          <dl class="akun-list">
            ${barisAkunHTML('Email',
              `${esc(u.email)} <span class="badge badge--success">Terverifikasi</span>`,
              'email', 'Ubah')}
            ${barisAkunHTML('Nomor HP', u.telepon ? `<span class="t-num">${esc(u.telepon)}</span>` : kosong,
              'telepon', u.telepon ? 'Ubah' : 'Tambah Nomor HP')}
          </dl>
        </div>
      </div>`;

    pasangFoto();
    $content.querySelectorAll('.js-ubah').forEach(b =>
      b.addEventListener('click', () => bukaUbah(b.dataset.field)));
  }

  /* Foto diunggah ke server dan yang tersimpan di basis data cuma jalurnya.
     Versi lama menyimpan seluruh gambar sebagai data URL di dalam objek sesi
     di localStorage — kuotanya beberapa MB untuk SELURUH situs, jadi satu foto
     saja bisa menghabiskannya dan menjatuhkan sesinya sekalian.

     Jenis dan ukuran berkas diperiksa dua kali: di sini supaya pembeli tahu
     sebelum menunggu unggahannya, dan di server karena pemeriksaan di peramban
     bisa dilewati. */
  function pasangFoto() {
    const tombol = document.getElementById('pilih-foto');
    const berkas = document.getElementById('berkas-foto');
    tombol.addEventListener('click', () => berkas.click());

    berkas.addEventListener('change', async () => {
      const f = berkas.files[0];
      if (!f) return;
      if (!/\.(jpe?g|png)$/i.test(f.name)) {
        Toast.error('Fotonya harus berkas .JPG, .JPEG, atau .PNG.');
        return;
      }
      if (f.size > 1024 * 1024) {
        Toast.error('Fotonya lebih dari 1 MB. Perkecil dulu, ya.');
        return;
      }

      tombol.disabled = true;
      const semula = tombol.textContent;
      tombol.textContent = 'Mengunggah...';
      try {
        await Session.unggahFoto(f);
        Toast.show('Foto profil diperbarui.');
        renderSide(); renderAkun();
      } catch (e) {
        Toast.error(e.message || 'Fotonya gagal diunggah.');
        tombol.disabled = false;
        tombol.textContent = semula;
        /* Tanpa ini, memilih berkas yang sama sekali lagi tidak memicu
           'change' dan percobaan ulangnya diam saja. */
        berkas.value = '';
      }
    });
  }

  /* --- Dialog ubah satu data --------------------------------------------- */
  const FIELD = {
    nama:    { judul: 'Ubah Nama', label: 'Nama Lengkap',
               isi: u => `<input class="input" type="text" id="f-nilai" name="nilai"
                 value="${esc(u.nama || '')}" data-rules="wajib">` },
    lahir:   { judul: 'Tanggal Lahir', label: 'Tanggal Lahir',
               isi: u => `<input class="input" type="date" id="f-nilai" name="nilai"
                 value="${esc(u.lahir || '')}" max="${new Date().toISOString().slice(0, 10)}"
                 data-rules="wajib">` },
    kelamin: { judul: 'Jenis Kelamin', label: 'Jenis Kelamin',
               isi: u => ['pria', 'wanita', 'lainnya'].map(k => `
                 <label class="radio-row">
                   <input type="radio" name="nilai" value="${k}" ${u.kelamin === k ? 'checked' : ''}>
                   <span>${LABEL_KELAMIN[k]}</span>
                 </label>`).join('') },
    email:   { judul: 'Ubah Email', label: 'Email',
               isi: u => `<input class="input" type="email" id="f-nilai" name="nilai"
                 value="${esc(u.email || '')}" data-rules="wajib|email">` },
    telepon: { judul: 'Nomor HP', label: 'Nomor HP',
               isi: u => `<input class="input" type="tel" id="f-nilai" name="nilai"
                 value="${esc(u.telepon || '')}" placeholder="0812 3456 7890"
                 data-rules="wajib|telepon">` }
  };

  function bukaUbah(kunci) {
    const f = FIELD[kunci];
    if (!f) return;
    const u = segarUser();

    const el = Modal.buka({
      judul: f.judul,
      isi: `<form id="ubah-form" novalidate>
        <div class="field">
          <label for="f-nilai">${f.label}</label>
          ${f.isi(u)}
        </div>
        <div class="modal__aksi">
          <button type="button" class="btn btn--secondary" data-tutup>Batal</button>
          <button type="submit" class="btn btn--primary">Simpan</button>
        </div>
      </form>`
    });

    const form = el.querySelector('#ubah-form');
    Validator.hidup(form);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!Validator.cek(form)) { Toast.error('Isiannya belum benar.'); return; }

      const data = new FormData(form);
      const nilai = (data.get('nilai') || '').toString().trim();
      if (!nilai) { Toast.error('Pilih dulu salah satu.'); return; }

      const tombol = form.querySelector('button[type="submit"]');
      const semula = tombol.textContent;
      tombol.disabled = true;
      tombol.textContent = 'Menyimpan...';

      try {
        await Session.ubah({ [kunci]: nilai });
        Modal.tutup();
        Toast.show('Perubahan tersimpan.');
        renderSide(); renderAkun();
      } catch (err) {
        /* Server memberi nama isiannya sebagai 'nilai' — nama input di dialog
           ini — jadi galat seperti "email sudah dipakai akun lain" muncul tepat
           di bawah kotaknya, bukan cuma sebagai toast yang lewat. */
        tandaiGalatServer(form, err.fields);
        Toast.error(err.message || 'Perubahannya gagal disimpan.');
        tombol.disabled = false;
        tombol.textContent = semula;
      }
    });
  }

  /* --- Panel pembelian ---------------------------------------------------- */
  /* Keterangan pengiriman di kepala kartu, sejajar dengan status pesanannya. */
  const TEKS_STATUS = {
    'belum-bayar':  'Menunggu pembayaranmu',
    'dikemas':      'Pesanan sedang disiapkan petani',
    'dikirim':      'Paket sedang dalam perjalanan',
    'selesai':      'Paket sudah sampai di alamat tujuan',
    'dibatalkan':   'Pesanan ini dibatalkan',
    'pengembalian': 'Pengajuan pengembalian sedang ditinjau'
  };

  /* sisaBayar() dan jamMundur() ada di orders-ui.js: halaman Pembayaran
     memakai hitungan yang sama persis, dan dua salinan hitungan mundur adalah
     dua tempat untuk berbeda. */

  function aksiHTML(o) {
    const detail = `<a class="btn btn--primary btn--sm" href="order-detail.html?id=${encodeURIComponent(o.id)}">Lihat Detail</a>`;
    const lagi   = `<button type="button" class="btn btn--secondary btn--sm js-beli-lagi" data-id="${esc(o.id)}">Beli Lagi</button>`;

    if (o.status === 'belum-bayar') {
      return `<button type="button" class="btn btn--secondary btn--sm js-batal" data-id="${esc(o.id)}">Batalkan Pesanan</button>
        <button type="button" class="btn btn--primary btn--sm js-bayar" data-id="${esc(o.id)}">Bayar Sekarang</button>`;
    }
    if (o.status === 'dikemas') {
      return `${detail}
        <button type="button" class="btn btn--secondary btn--sm js-batal" data-id="${esc(o.id)}">Batalkan Pesanan</button>`;
    }
    if (o.status === 'dikirim') {
      return `${detail}
        <button type="button" class="btn btn--primary btn--sm js-terima" data-id="${esc(o.id)}">Pesanan Diterima</button>`;
    }
    if (o.status === 'selesai') {
      const belumUlas = o.items.find(i => !Reviews.exists(o.id, i.productId));
      return `<button type="button" class="btn btn--ghost btn--sm js-kembali" data-id="${esc(o.id)}">Ajukan Pengembalian</button>
        ${lagi}
        ${belumUlas
          ? `<a class="btn btn--primary btn--sm" href="review.html?order=${encodeURIComponent(o.id)}&product=${encodeURIComponent(belumUlas.productId)}">Beri Ulasan</a>`
          : detail}`;
    }
    if (o.status === 'dibatalkan') return `${detail} ${lagi}`;
    return detail;
  }

  function kartuPesananHTML(o) {
    const sisa = o.status === 'belum-bayar' ? sisaBayar(o) : 0;
    const catatan = o.status === 'belum-bayar'
      ? `<p class="beli-card__nota">Bayar dalam
           <b class="t-num js-mundur" data-id="${esc(o.id)}">${jamMundur(sisa)}</b>
           lewat ${esc(labelBayar(o))}, atau pesanan batal sendiri.</p>`
      : o.status === 'dibatalkan' && o.alasanBatal
        ? `<p class="beli-card__nota">${esc(o.alasanBatal)}</p>`
        : o.status === 'selesai'
          ? '<p class="beli-card__nota">Ulasanmu membantu petani dipercaya pembeli berikutnya.</p>'
          : '';

    return `<article class="beli-card" data-id="${esc(o.id)}">
      <header class="beli-card__head">
        <div class="beli-card__id">
          ${icon('box')}
          <a href="order-detail.html?id=${encodeURIComponent(o.id)}">${esc(o.id)}</a>
          <span class="beli-card__tanggal">${formatTanggal(o.tanggal)}</span>
        </div>
        <div class="beli-card__status">
          <span class="beli-card__kirim">${icon('truck')} ${esc(TEKS_STATUS[o.status] || '')}</span>
          ${statusBadge(o.status)}
        </div>
      </header>

      <div class="beli-card__items">
        ${o.items.map(it => {
          const petani = getPetani(it.petaniId);
          return `<div class="beli-item">
            <img src="${esc(it.gambar)}" alt="" width="72" height="72">
            <div class="beli-item__info">
              <a href="product.html?id=${encodeURIComponent(it.productId)}">${esc(it.nama)}</a>
              <p class="beli-item__meta">${petani ? esc(petani.nama) : ''}${
                it.kirim ? ' · ' + esc(it.kirim) : ''}</p>
              <p class="beli-item__meta">x${it.qty}</p>
            </div>
            <span class="beli-item__harga t-num">${formatRupiah(it.harga * it.qty)}</span>
          </div>`;
        }).join('')}
      </div>

      <footer class="beli-card__kaki">
        <div>${catatan}</div>
        <p class="beli-card__total">Total Pesanan:
          <b class="t-num">${formatRupiah(o.total)}</b></p>
        <div class="beli-card__aksi">${aksiHTML(o)}</div>
      </footer>
    </article>`;
  }

  function daftarPesanan() {
    const cocokTab = o => tabAktif === 'semua' || o.status === tabAktif;
    const kunci = cari.trim().toLowerCase();
    const cocokCari = o => !kunci
      || o.id.toLowerCase().includes(kunci)
      || o.items.some(i => i.nama.toLowerCase().includes(kunci));
    return Orders.all().filter(o => cocokTab(o) && cocokCari(o));
  }

  function renderDaftar() {
    const list = daftarPesanan();
    const $list = document.getElementById('beli-list');

    $list.innerHTML = list.length
      ? list.map(kartuPesananHTML).join('')
      /* Ikon dan satu kalimat saja: tab kosong itu keadaan biasa, bukan jalan
         buntu yang perlu dijelaskan panjang lebar. Bedanya cuma satu — tidak
         ada pesanan sama sekali, atau pencariannya yang tidak menemukan apa-apa. */
      : `<div class="empty">
          <span class="empty__icon">${icon('box')}</span>
          <h2>${cari ? 'Tidak ada pesanan yang cocok' : 'Belum ada pesanan'}</h2>
        </div>`;

    mulaiJam();
  }

  /* Satu penghitung untuk seluruh kartu: tiap detik ia menulis ulang sisa
     waktunya, dan begitu ada yang habis daftarnya dirender ulang — Orders.all()
     sudah membatalkan pesanannya, jadi kartunya pindah tab sendiri. */
  function mulaiJam() {
    clearInterval(jam);
    const $mundur = [...document.querySelectorAll('.js-mundur')];
    if (!$mundur.length) return;

    jam = setInterval(() => {
      let habis = false;
      $mundur.forEach(el => {
        const o = Orders.get(el.dataset.id);
        if (!o || o.status !== 'belum-bayar') { habis = true; return; }
        const sisa = sisaBayar(o);
        if (sisa <= 0) habis = true;
        el.textContent = jamMundur(sisa);
      });
      if (habis) { clearInterval(jam); renderDaftar(); }
    }, 1000);
  }

  function renderPembelian() {
    $content.innerHTML = `
      <h1 class="pf-judul">Pembelian</h1>
      <p class="pf-sub">Semua pesananmu, dari yang menunggu dibayar sampai yang sudah sampai.</p>

      <div class="tabs beli-tabs" role="tablist">
        ${TAB_BELI.map(t => `<button type="button" role="tab" data-tab="${t.kunci}"
          aria-selected="${t.kunci === tabAktif}">${t.label}</button>`).join('')}
      </div>

      <div class="search beli-cari">
        <span class="search__icon">${icon('search')}</span>
        <input class="search__input" type="search" id="beli-cari"
          placeholder="Cari nomor pesanan atau nama produk" value="${esc(cari)}">
      </div>

      <div id="beli-list"></div>`;

    $content.querySelectorAll('.beli-tabs button').forEach(b =>
      b.addEventListener('click', () => {
        tabAktif = b.dataset.tab;
        $content.querySelectorAll('.beli-tabs button').forEach(x =>
          x.setAttribute('aria-selected', String(x === b)));
        renderDaftar();
      }));

    const $cari = document.getElementById('beli-cari');
    $cari.addEventListener('input', () => { cari = $cari.value; renderDaftar(); });

    renderDaftar();
  }

  /* --- Tindakan pada pesanan ---------------------------------------------- */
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

  /* Tindakan pesanan semuanya berbentuk sama: kirim ke server, tunggu, lalu
     gambar ulang daftarnya. Yang memutuskan boleh-tidaknya adalah server —
     status DAN kepemilikan diperiksa di sana — jadi di sini cukup meneruskan
     jawabannya. Kalau ditolak (mis. tenggat bayarnya baru saja lewat), daftar
     tetap digambar ulang: statusnya sudah berubah, dan kartunya harus ikut. */
  async function jalankan(kerja, pesanSukses) {
    try {
      await kerja();
      Toast.show(pesanSukses);
    } catch (e) {
      Toast.error(e.message || 'Tindakannya gagal. Coba lagi sebentar lagi.');
    }
    renderDaftar();
  }

  $content.addEventListener('click', e => {
    const btn = e.target.closest('[data-id]');
    if (!btn || !btn.matches('button')) return;
    const id = btn.dataset.id;

    /* Membayar bukan lagi urusan satu dialog. Halaman Pembayaran yang
       memperlihatkan kode QRIS atau nomor virtual account-nya, jumlah yang
       harus dibayar, dan sisa waktunya — hal-hal yang justru dibutuhkan
       pembeli sebelum bisa membayar apa pun. */
    if (btn.classList.contains('js-bayar')) {
      location.href = 'payment.html?id=' + encodeURIComponent(id);
    }

    if (btn.classList.contains('js-batal')) {
      konfirmasi({
        judul: 'Batalkan Pesanan',
        pesan: 'Pesanan yang dibatalkan tidak bisa dikembalikan lagi. Barangnya tetap bisa kamu pesan ulang kapan saja.',
        tombol: 'Batalkan Pesanan', gaya: 'btn--danger'
      }, () => jalankan(() => Orders.batal(id), 'Pesanan dibatalkan.'));
    }

    if (btn.classList.contains('js-terima')) {
      konfirmasi({
        judul: 'Pesanan Diterima',
        pesan: 'Pastikan barangnya sudah kamu terima dan sesuai. Setelah ini pesanan ditandai selesai dan kamu bisa menulis ulasan.',
        tombol: 'Ya, Sudah Diterima'
      }, () => jalankan(() => Orders.terima(id), 'Pesanan selesai. Terima kasih sudah belanja!'));
    }

    if (btn.classList.contains('js-kembali')) {
      konfirmasi({
        judul: 'Ajukan Pengembalian',
        pesan: 'Pengajuanmu akan ditinjau tim NusaBrew. Kami mengabari hasilnya lewat email dalam 2×24 jam.',
        tombol: 'Ajukan Pengembalian'
      }, () => jalankan(() => Orders.ajukanPengembalian(id), 'Pengajuan pengembalian dikirim.'));
    }

    if (btn.classList.contains('js-beli-lagi')) {
      const o = Orders.get(id);
      btn.disabled = true;
      /* Ditunggu sampai semuanya benar-benar tersimpan sebelum berpindah:
         halaman yang berpindah di tengah permintaan membuat peramban
         membatalkannya, dan sebagian barang tidak pernah sampai. */
      Cart.tambahBanyak(o.items.map(i => ({ productId: i.productId, qty: i.qty })))
        .then(({ ok, adaYangDipotong }) => {
          if (!ok) Toast.error('Sebagian barang gagal dimasukkan ke keranjang.');
          else if (adaYangDipotong) Toast.error('Sebagian barang stoknya tidak cukup; yang tersedia sudah masuk keranjang.');
          else Toast.show('Barangnya masuk keranjang lagi.');
          setTimeout(() => { location.href = 'cart.html'; }, 700);
        });
    }
  });

  /* --- Pemasangan --------------------------------------------------------- */
  function render() {
    clearInterval(jam);
    renderSide();
    if (halaman() === '#pembelian') renderPembelian();
    else renderAkun();
  }

  window.addEventListener('hashchange', render);
  render();
});
