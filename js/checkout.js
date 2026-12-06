/* ==========================================================================
   NusaBrew — Checkout
   Halaman ini hanya untuk pembeli yang sudah masuk: data penerima diambil dari
   buku alamat, bukan diketik ulang setiap belanja. Isinya tiga bagian —
   alamat pengiriman, daftar barang dengan pilihan pengiriman per produk, dan
   metode pembayaran. Semua angka dihitung dari Cart dan pilihan pengiriman,
   tidak ada total yang ditulis manual (PRD.md F6, prinsip 2).
   ========================================================================== */

/* Metode mana yang menunggu pembayaran, dan berapa lama tenggatnya, sekarang
   diputuskan server saat pesanan dibuat — halaman ini tidak perlu tahu.
   Hitungan mundur di halaman profil membacanya dari `batasBayar` milik
   pesanannya sendiri. */

document.addEventListener('DOMContentLoaded', async () => {
  /* Katalog dan keadaan akun datang dari server dalam satu permintaan. Ditunggu
     di sini, sekali, supaya semua pembacaan di bawahnya tetap bisa sinkron. */
  await NB.bootstrap();

  initChrome('cart.html');
  document.getElementById('steps').innerHTML = stepsBarHTML(1);

  /* Belum masuk: checkout tidak punya penerima, jadi pembeli dikirim ke
     halaman masuk lebih dulu. `next` membawanya kembali ke sini sesudahnya. */
  const user = Session.get();
  if (!user) { location.replace('login.html?next=checkout.html'); return; }

  /* Checkout tanpa barang tercentang tidak ada artinya. Bukan isEmpty():
     keranjang boleh berisi, tapi yang dibayar hanya yang dicentang di halaman
     keranjang — kalau tidak ada satu pun, pembeli dikembalikan ke sana. */
  if (!Cart.adaPilihan()) { location.replace('cart.html'); return; }

  const form     = document.getElementById('order-form');
  const $alamat  = document.getElementById('alamat-box');
  const $produk  = document.getElementById('produk-box');
  const $summary = document.getElementById('summary');
  const $mTotal  = document.getElementById('mobile-total');
  const $kartu   = document.getElementById('kartu-detail');

  /* Bar bayar di ponsel: tombolnya diberi ikon perisai, dan <body> diberi
     penanda supaya kaki halaman dan toast bergeser di atas bar (cart.css). */
  const $tombolBar = form.querySelector('.sticky-bar__btn');
  $tombolBar.innerHTML = `${icon('shield')} Buat Pesanan`;
  document.body.classList.add('co-ada-bar');

  /* --- State pilihan pembeli ---------------------------------------------
     Dua hal yang dipilih di halaman ini dan tidak disimpan permanen: alamat
     mana yang dipakai untuk pesanan ini, dan jenis pengiriman tiap produk. */
  let terpilihId = (Alamat.utama() || {}).id || null;

  /* Batas ponsel, sama dengan cart.css: dipakai formulir alamat untuk memilih
     placeholder, petunjuk, dan penghitung karakter versi ponsel. */
  const ponsel = matchMedia('(max-width: 768px)');
  const kirimPerProduk = new Map();

  function opsiKirim(productId) {
    return getPengiriman(kirimPerProduk.get(productId));
  }

  /* Ongkir gratis di atas ambang berlaku untuk seluruh pesanan, jadi tarif
     tiap baris ikut nol — yang ditulis di baris barang sama dengan yang
     ditagihkan di ringkasan. */
  function gratisOngkir() { return Cart.subtotal() >= ONGKIR_GRATIS; }

  function tarifBaris(productId) {
    return gratisOngkir() ? 0 : opsiKirim(productId).tarif;
  }

  function ongkirTotal() {
    return Cart.dipilih().reduce((n, l) => n + tarifBaris(l.produk.id), 0);
  }

  function totalTagihan() { return Cart.subtotal() + ongkirTotal(); }

  /* --- Alamat pengiriman -------------------------------------------------- */
  function alamatLengkap(a) {
    return [a.alamat, a.patokan, a.kota, a.provinsi, a.kodepos].filter(Boolean).join(', ');
  }

  function kartuAlamatHTML(a) {
    /* Ikon pin dan tombol "Ganti" hanya tampil di ponsel (cart.css): di sana
       kartunya diringkas jadi nama + satu baris alamat, dan ketiga tombol di
       bawahnya diganti satu tombol yang membuka daftar alamat. */
    return `<div class="co-alamat">
      <span class="co-alamat__pin" aria-hidden="true">${icon('pin')}</span>
      <div class="co-alamat__isi">
        <p class="co-alamat__nama">
          <strong>${esc(a.nama)}</strong>
          ${a.utama ? '<span class="badge badge--neutral">Utama</span>' : ''}
        </p>
        <p class="co-alamat__baris co-alamat__telepon t-num">${esc(a.telepon)}</p>
        <p class="co-alamat__baris co-alamat__lengkap">${esc(alamatLengkap(a))}</p>
      </div>
      <button type="button" class="btn btn--secondary btn--sm co-alamat__ganti js-alamat-pilih">Ganti</button>
      <div class="co-alamat__aksi">
        <button type="button" class="btn btn--gold btn--sm js-alamat-ubah">Ubah Alamat</button>
        <button type="button" class="btn btn--secondary btn--sm js-alamat-baru">Gunakan Alamat Baru</button>
        ${Alamat.all().length > 1
          ? '<button type="button" class="btn btn--secondary btn--sm js-alamat-pilih">Pilih Alamat Lain</button>'
          : ''}
      </div>
    </div>`;
  }

  function renderAlamat() {
    const daftar = Alamat.all();
    /* Alamat yang dipilih bisa hilang (mis. dihapus di tab lain), jadi
       pilihannya selalu dicocokkan ulang dengan isi buku alamat. */
    if (!daftar.some(a => a.id === terpilihId)) terpilihId = (Alamat.utama() || {}).id || null;
    const dipakai = Alamat.get(terpilihId);

    $alamat.innerHTML = dipakai ? kartuAlamatHTML(dipakai) : `
      <div class="co-alamat co-alamat--kosong">
        <p>${icon('pin')} Belum ada alamat pengiriman tersimpan.</p>
        <p class="t-sm t-muted">Tambahkan alamat dulu supaya pesananmu tahu harus dikirim ke mana.</p>
        <button type="button" class="btn btn--primary btn--sm js-alamat-baru">Tambah Alamat</button>
      </div>`;
  }

  /* --- Dialog alamat ------------------------------------------------------ */
  function isianAlamatHTML(a) {
    const v = k => esc((a && a[k]) || '');
    /* Di ponsel labelnya disembunyikan (tetap terbaca pembaca layar), jadi
       placeholder-lah yang menyebut nama isiannya; contoh isinya pindah ke
       petunjuk di bawah. Di desktop placeholder tetap berupa contoh. */
    const hp = ponsel.matches;
    const ph = (namaHp, contoh) => esc(hp ? namaHp : contoh);
    /* Penghitung karakter untuk dua isian teks panjang, hanya di ponsel. */
    const hitung = (k, maks) => hp
      ? `<span class="co-form__hitung" data-hitung="${k}">${((a && a[k]) || '').length}/${maks}</span>` : '';
    const batas = maks => hp ? `maxlength="${maks}"` : '';
    /* Dua kolom: tujuh isian yang ditumpuk membuat dialognya lebih tinggi dari
       layar. Alamat jalan tetap selebar dialog karena isinya paling panjang. */
    return `<form id="alamat-form" class="co-form" novalidate>
      <div class="field co-form__nama">
        <label for="al-nama">Nama Penerima <span class="req">*</span></label>
        <input class="input" type="text" id="al-nama" name="nama" value="${v('nama')}"
          placeholder="${ph('Nama penerima', 'Nama sesuai identitas')}" data-rules="wajib">
      </div>
      <div class="field co-form__telepon">
        <label for="al-telepon">Nomor Telepon <span class="req">*</span></label>
        <input class="input" type="tel" id="al-telepon" name="telepon" value="${v('telepon')}"
          placeholder="${ph('Nomor WhatsApp', '0812 3456 7890')}" data-rules="wajib|telepon">
      </div>
      <div class="field co-form__penuh co-form__alamat">
        <label for="al-alamat">Alamat <span class="req">*</span></label>
        <textarea class="textarea" id="al-alamat" name="alamat" rows="${hp ? 3 : 2}" ${batas(200)}
          placeholder="${ph('Alamat lengkap', 'Nama jalan, nomor rumah, RT/RW')}" data-rules="wajib">${v('alamat')}</textarea>
        ${hp ? `<p class="field__hint co-form__petunjuk"><span>Nama jalan, nomor rumah, RT/RW,
          kelurahan, kecamatan.</span>${hitung('alamat', 200)}</p>` : ''}
      </div>
      <div class="field co-form__penuh co-form__patokan">
        <label for="al-patokan">Detail Tambahan</label>
        <input class="input" type="text" id="al-patokan" name="patokan" value="${v('patokan')}" ${batas(100)}
          placeholder="${ph('Catatan untuk kurir (opsional)', 'Blok, unit, atau patokan terdekat (opsional)')}">
        ${hp ? `<p class="field__hint co-form__petunjuk"><span>Blok, unit, warna rumah,
          atau patokan terdekat.</span>${hitung('patokan', 100)}</p>` : ''}
      </div>
      <div class="field co-form__kota">
        <label for="al-kota">Kota / Kabupaten <span class="req">*</span></label>
        <input class="input" type="text" id="al-kota" name="kota" value="${v('kota')}"
          placeholder="${ph('Kota / Kabupaten', 'Bandung')}" data-rules="wajib">
      </div>
      <div class="field co-form__provinsi">
        <label for="al-provinsi">Provinsi <span class="req">*</span></label>
        <input class="input" type="text" id="al-provinsi" name="provinsi" value="${v('provinsi')}"
          placeholder="${ph('Provinsi', 'Jawa Barat')}" data-rules="wajib">
      </div>
      <div class="field co-form__kodepos">
        <label for="al-kodepos">Kode Pos <span class="req">*</span></label>
        <input class="input" type="text" id="al-kodepos" name="kodepos" value="${v('kodepos')}"
          inputmode="numeric" placeholder="${ph('Kode pos', '40123')}" data-rules="wajib|kodePos">
      </div>
      ${/* Centang utama dan tombolnya satu baris: keduanya penutup formulir,
           dan menumpuknya cuma menambah tinggi dialog tanpa alasan. */ ''}
      <div class="co-form__kaki co-form__penuh">
        <label class="cart-pick">
          <input type="checkbox" name="utama" ${!a || a.utama ? 'checked' : ''}>
          <span>Jadikan alamat utama</span>
        </label>
        <div class="modal__aksi">
          <button type="button" class="btn btn--secondary co-form__batal" data-tutup>Batal</button>
          <button type="submit" class="btn btn--primary">Simpan Alamat</button>
        </div>
      </div>
    </form>`;
  }

  function bukaFormAlamat(a) {
    const el = Modal.buka({
      judul: a ? 'Ubah Alamat' : 'Tambah Alamat Baru',
      isi: isianAlamatHTML(a),
      lebar: true
    });

    const fa = el.querySelector('#alamat-form');
    Validator.hidup(fa);

    /* Penghitung karakter (ponsel): diperbarui tiap kali isiannya diketik. */
    fa.addEventListener('input', e => {
      const n = fa.querySelector(`[data-hitung="${e.target.name}"]`);
      if (n) n.textContent = `${e.target.value.length}/${e.target.maxLength}`;
    });

    fa.addEventListener('submit', async e => {
      e.preventDefault();
      if (!Validator.cek(fa)) { Toast.error('Masih ada isian yang perlu diperbaiki.'); return; }

      const data = Object.fromEntries(new FormData(fa).entries());
      data.utama = fa.elements.utama.checked;

      /* Tombol dikunci selagi permintaannya berjalan: klik ganda pada dialog
         yang belum tertutup akan menyimpan dua alamat yang sama. */
      const tombol = fa.querySelector('button[type="submit"]');
      const semula = tombol.textContent;
      tombol.disabled = true;
      tombol.textContent = 'Menyimpan...';

      try {
        const simpan = a ? await Alamat.update(a.id, data) : await Alamat.add(data);
        terpilihId = simpan.id;
        Modal.tutup();
        Toast.show(a ? 'Alamat diperbarui.' : 'Alamat baru ditambahkan.');
        renderAlamat();
      } catch (err) {
        /* Galat yang menyebut isian tertentu ditempelkan di bawah isian itu,
           lewat jalur yang sama dengan galat yang ketahuan di peramban. */
        tandaiGalatServer(fa, err.fields);
        Toast.error(err.message || 'Alamatnya gagal disimpan.');
        tombol.disabled = false;
        tombol.textContent = semula;
      }
    });
  }

  function bukaPilihAlamat() {
    const daftar = Alamat.all();
    const el = Modal.buka({
      judul: 'Pilih Alamat Lain',
      isi: `<div class="co-pilih">
        ${daftar.map(a => `<label class="radio-row co-pilih__item">
          <input type="radio" name="alamat-pilih" value="${esc(a.id)}"
            ${a.id === terpilihId ? 'checked' : ''}>
          <span>
            <strong>${esc(a.nama)}</strong>
            ${a.utama ? '<span class="badge badge--neutral">Utama</span>' : ''}<br>
            <span class="t-sm t-muted">${esc(a.telepon)} · ${esc(alamatLengkap(a))}</span>
          </span>
          ${/* Hanya tampil di ponsel: di sana tombol "Ubah Alamat" di kartu
               diringkas jadi "Ganti", jadi mengubah alamat dilakukan dari sini. */ ''}
          <button type="button" class="co-pilih__ubah js-ubah-dari-pilih"
            data-id="${esc(a.id)}">Ubah</button>
        </label>`).join('')}
      </div>
      <div class="modal__aksi co-pilih__aksi">
        <button type="button" class="btn btn--secondary js-tambah-dari-pilih">Tambah Alamat Baru</button>
        <button type="button" class="btn btn--primary js-pakai">Pakai Alamat Ini</button>
      </div>`
    });

    el.querySelector('.js-pakai').addEventListener('click', () => {
      const pilih = el.querySelector('input[name="alamat-pilih"]:checked');
      if (pilih) terpilihId = pilih.value;
      Modal.tutup();
      renderAlamat();
    });
    el.querySelector('.js-tambah-dari-pilih').addEventListener('click', () => bukaFormAlamat(null));
    el.addEventListener('click', e => {
      const ubah = e.target.closest('.js-ubah-dari-pilih');
      if (!ubah) return;
      e.preventDefault();   /* jangan ikut memilih radio di label yang sama */
      bukaFormAlamat(Alamat.get(ubah.dataset.id));
    });
  }

  $alamat.addEventListener('click', e => {
    if (e.target.closest('.js-alamat-ubah'))  bukaFormAlamat(Alamat.get(terpilihId));
    if (e.target.closest('.js-alamat-baru'))  bukaFormAlamat(null);
    if (e.target.closest('.js-alamat-pilih')) bukaPilihAlamat();
  });

  /* --- Barang dan pengiriman per produk ----------------------------------- */
  function renderProduk() {
    const lines = Cart.dipilih();

    $produk.innerHTML = lines.map(l => {
      const petani = getPetani(l.produk.petaniId);
      const dipakai = opsiKirim(l.produk.id);
      const id = `kirim-${l.produk.id}`;
      return `<div class="co-barang">
        <img class="co-barang__img" src="${esc(l.produk.gambar)}" alt="" width="80" height="80">
        <div class="co-barang__info">
          <a class="co-barang__nama" href="product.html?id=${encodeURIComponent(l.produk.id)}">${esc(l.produk.nama)}</a>
          <p class="co-barang__meta">${petani ? esc(petani.nama) + ' · ' : ''}${esc(l.produk.asal)}</p>
          <p class="co-barang__harga t-num">${l.qty} × ${formatRupiah(l.produk.harga)}
            <b>${formatRupiah(l.subtotal)}</b></p>
        </div>
        <div class="co-barang__kirim field">
          <label class="label" id="${id}-label" for="${id}">Pilih Pengiriman</label>
          <select class="select" id="${id}" data-produk="${esc(l.produk.id)}">
            ${PENGIRIMAN.map(o => `<option value="${o.id}" ${o.id === dipakai.id ? 'selected' : ''}>${
              o.nama} · ${gratisOngkir() ? 'Gratis' : formatRupiah(o.tarif)}</option>`).join('')}
          </select>
          ${/* Lama pengiriman ditaruh di bawah, bukan di dalam pilihan: nama dan
               tarif sudah cukup panjang untuk lebar dropdown ini. */ ''}
          <p class="field__hint co-barang__estimasi">${icon('truck')}
            <span class="js-kirim-estimasi">Estimasi tiba ${esc(dipakai.estimasi)}</span></p>
        </div>
      </div>`;
    }).join('');

    /* Daftar <option> bawaan sistem tidak bisa digayakan; halaman ini memakai
       dropdown sendiri, jadi select yang baru dirender ikut dipasangi. */
    initSelectKustom($produk);
  }

  $produk.addEventListener('change', e => {
    const sel = e.target.closest('select[data-produk]');
    if (!sel) return;
    kirimPerProduk.set(sel.dataset.produk, sel.value);

    const hint = sel.closest('.co-barang__kirim').querySelector('.js-kirim-estimasi');
    if (hint) hint.textContent = `Estimasi tiba ${getPengiriman(sel.value).estimasi}`;
    renderSummary();
  });

  /* --- Ringkasan pesanan --------------------------------------------------- */
  function renderSummary() {
    if (!Cart.adaPilihan()) { location.replace('cart.html'); return; }
    const lines  = Cart.dipilih();
    const ongkir = ongkirTotal();

    /* Barangnya tidak diulang di sini: daftar lengkapnya, dengan gambar dan
       pilihan pengirimannya, sudah ada di kolom kiri halaman ini. Ringkasan
       cukup menjawab satu pertanyaan — berapa yang harus dibayar. */
    $summary.innerHTML = `
      <h2>Ringkasan Pesanan</h2>
      <div class="summary__row"><span>Total Harga (${Cart.countDipilih()} barang)</span>
        <span class="t-num">${formatRupiah(Cart.subtotal())}</span></div>
      <div class="summary__row"><span>Ongkos kirim (${lines.length} kiriman)</span>
        <span class="t-num">${ongkir === 0 ? 'Gratis' : formatRupiah(ongkir)}</span></div>
      <div class="summary__total">
        <span>Total Tagihan</span>
        <strong class="t-num">${formatRupiah(totalTagihan())}</strong>
      </div>
      <button class="btn btn--primary btn--lg btn--block summary__cta" type="submit" form="order-form">Buat Pesanan</button>
      <p class="summary__note">${icon('shield')}
        <span>Pembayaran diamankan enkripsi. Data kartumu tidak kami simpan.</span></p>`;

    $mTotal.textContent = formatRupiah(totalTagihan());
  }

  /* --- Rincian metode pembayaran ------------------------------------------
     Tiap metode punya panelnya sendiri (kode QRIS, daftar bank, isian kartu);
     hanya panel metode yang sedang dipilih yang tampil. Yang tersembunyi juga
     lepas dari validasi — Validator melewati isian di dalam [hidden]. */
  /* Tenggat kode QRIS ditulis dari aturan server, bukan dari angka di markup:
     satu tempat yang menentukan, jadi tidak bisa lagi berbeda diam-diam. */
  const $tenggat = document.getElementById('qris-tenggat');
  if ($tenggat) {
    $tenggat.textContent = BATAS_BAYAR_MENIT >= 60
      ? `${BATAS_BAYAR_MENIT / 60} jam`
      : `${BATAS_BAYAR_MENIT} menit`;
  }

  const $qris = document.getElementById('pay-qris');
  const $bank = document.getElementById('pay-bank');
  const $va   = document.getElementById('pay-bank-va');

  function metodeBayar() { return form.querySelector('input[name="bayar"]:checked').value; }

  function syncBayar() {
    const pilih = metodeBayar();
    $qris.hidden  = pilih !== 'qris';
    $bank.hidden  = pilih !== 'transfer-bank';
    $kartu.hidden = pilih !== 'kartu-kredit';
  }
  form.querySelectorAll('input[name="bayar"]').forEach(r =>
    r.addEventListener('change', syncBayar));
  syncBayar();

  /* Daftar metode yang bisa dilipat (ponsel): terlipat hanya menampilkan
     metode terpilih. Memilih metode lain melipatnya kembali, supaya panel
     rinciannya (kode QRIS, daftar bank, isian kartu) langsung terlihat. */
  const $payFs  = document.getElementById('pay-fieldset');
  const $payTgl = document.getElementById('pay-toggle');
  function lipatBayar(ringkas) {
    $payFs.classList.toggle('is-ringkas', ringkas);
    $payTgl.setAttribute('aria-expanded', String(!ringkas));
    $payTgl.innerHTML = `${ringkas ? 'Lihat Semua' : 'Tutup'} ${icon('chevD')}`;
  }
  $payTgl.addEventListener('click', () =>
    lipatBayar(!$payFs.classList.contains('is-ringkas')));
  form.querySelectorAll('input[name="bayar"]').forEach(r =>
    r.addEventListener('change', () => lipatBayar(true)));
  lipatBayar(true);

  function bankTerpilih() {
    const r = form.querySelector('input[name="bank"]:checked');
    return r ? r : null;
  }

  form.querySelectorAll('input[name="bank"]').forEach(r => r.addEventListener('change', () => {
    const nama = r.closest('.pay-bank').querySelector('img').alt;
    $va.hidden = false;
    $va.textContent = `Nomor Virtual Account ${nama} dikirim ke ${user.email} setelah pesanan dibuat.`;
  }));

  Validator.hidup(form);

  form.addEventListener('submit', e => {
    e.preventDefault();

    const kirim = Alamat.get(terpilihId);
    if (!kirim) {
      Toast.error('Pilih atau tambahkan alamat pengiriman dulu.');
      $alamat.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }

    if (metodeBayar() === 'transfer-bank' && !bankTerpilih()) {
      Toast.error('Pilih bank tujuan transfer dulu.');
      $bank.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }

    if (!Validator.cek(form)) {
      Toast.error('Masih ada isian yang perlu diperbaiki.');
      return;
    }

    const data = Object.fromEntries(new FormData(form).entries());

    /* Yang dikirim ke server cuma PILIHAN: alamat mana, pengiriman apa per
       produk, dan metode bayar apa. Harga, ongkir, subtotal, dan total
       dihitung ulang server dari harganya sendiri — angka yang dihitung di
       halaman ini semata-mata untuk ditampilkan.

       Versi sebelumnya mengirim `total` dan menyimpannya apa adanya, yang
       berarti siapa pun yang bisa membuka konsol peramban bisa membeli
       seharga nol rupiah. */
    const pilihan = {
      alamatId: kirim.id,
      pembayaran: data.bayar,
      /* Nama banknya diambil dari alt logonya, jadi tulisan di riwayat pesanan
         persis sama dengan yang dilihat pembeli waktu memilih. */
      bank: data.bayar === 'transfer-bank' && bankTerpilih()
        ? bankTerpilih().closest('.pay-bank').querySelector('img').alt : '',
      pengiriman: Object.fromEntries(
        Cart.dipilih().map(l => [l.produk.id, opsiKirim(l.produk.id).id])
      )
    };

    const tombol = [...form.querySelectorAll('button[type="submit"]'),
                    ...document.querySelectorAll('button[form="order-form"]')];
    /* innerHTML, bukan textContent: tombol bar ponsel berisi ikon perisai,
       dan ikonnya harus kembali kalau pesanannya gagal dibuat. */
    const semula = tombol.map(b => b.innerHTML);
    tombol.forEach(b => { b.disabled = true; b.textContent = 'Membuat pesanan...'; });

    Orders.buat(pilihan)
      .then(pesanan => {
        /* Pesanan QRIS dan transfer bank belum selesai hanya karena sudah
           dibuat — keduanya menunggu dibayar, dan tenggatnya cuma sepuluh
           menit. Membawa pembeli ke halaman "Pesanan Berhasil Dibuat" lebih
           dulu berarti menyelipkan satu layar penuh ucapan selamat di antara
           dirinya dan hal yang harus ia kerjakan sekarang juga.

           Kartu kredit sudah tertagih saat ini juga dan COD dibayar ke kurir,
           jadi keduanya memang langsung selesai — untuk itu halaman konfirmasi
           adalah tempat yang benar. `dari=checkout` menandai bahwa pembeli
           sampai ke halaman pembayaran lewat alur ini, supaya sesudah membayar
           ia diantar ke halaman konfirmasi, bukan ke detail pesanan. */
        location.href = pesanan.status === 'belum-bayar'
          ? `payment.html?id=${encodeURIComponent(pesanan.id)}&dari=checkout`
          : 'order-success.html?id=' + encodeURIComponent(pesanan.id);
      })
      .catch(err => {
        /* Stok yang keburu habis, alamat yang terhapus di tab lain, sesi yang
           kedaluwarsa — semuanya berakhir di sini dengan kalimat dari server. */
        Toast.error(err.message || 'Pesanannya gagal dibuat. Coba lagi, ya.');
        tombol.forEach((b, i) => { b.disabled = false; b.innerHTML = semula[i]; });
      });
  });

  /* Keranjang bisa berubah dari mini keranjang di header, jadi daftar barang
     dan ringkasannya ikut dirender ulang. */
  document.addEventListener('nb:cart', () => { renderProduk(); renderSummary(); });

  renderAlamat();
  renderProduk();
  renderSummary();
});
