/* ==========================================================================
   NusaBrew — Masuk & Daftar
   Sesi sungguhan: kata sandi diperiksa server, cookie httpOnly yang menandai
   sesinya. Validasi inline, tanpa alert() (PRD.md F8).
   Butuh: api.js, forms.js, storage.js
   ========================================================================== */

/* Menampilkan galat dari server: kalimat umumnya lewat toast, dan yang
   menyebut isian tertentu ditempelkan di bawah isian itu — jalur yang sama
   dengan galat yang ketahuan di peramban, jadi bentuknya seragam. */
function tampilkanGalat(form, e, pesanCadangan) {
  const adaField = tandaiGalatServer(form, e.fields);
  Toast.error(e.message || pesanCadangan);
  return adaField;
}

/* Tombol kirim dikunci selagi permintaan berjalan: tanpa ini, klik ganda
   mengirim dua pendaftaran dan yang kedua gagal dengan "email sudah
   terdaftar" untuk akun yang baru saja dibuat pemiliknya sendiri. */
async function selagiMengirim(form, label, kerja) {
  const tombol = form.querySelector('button[type="submit"]');
  const semula = tombol ? tombol.textContent : '';
  if (tombol) { tombol.disabled = true; tombol.textContent = label; }
  try { await kerja(); }
  finally { if (tombol) { tombol.disabled = false; tombol.textContent = semula; } }
}

document.addEventListener('DOMContentLoaded', () => {
  /* Tidak ada NB.bootstrap() di sini. Halaman masuk dan daftar tidak memakai
     navbar, keranjang, atau katalog sama sekali — memuat semuanya lebih dulu
     cuma menunda halaman yang justru paling sering jadi halaman pertama.
     Session.masuk() dan Session.daftar() yang memanggilnya sesudah sesinya ada,
     supaya keranjang dan pesanan milik akun itu ikut terbawa. */

  /* Halaman auth memakai kerangka sendiri: cuma logo, tanpa navbar dan tanpa
     footer. Kolom foto di sebelahnya mengisi tinggi layar, jadi footer di
     bawahnya cuma akan menggantung. Karena itu tidak ada renderFooter() di
     sini — login.html dan register.html memang tidak punya #site-footer. */
  const brand = document.getElementById('auth-brand');
  if (brand) brand.innerHTML = logoMark() + logoWordmark();

  initTogglePassword();

  /* Ke mana sesudah berhasil masuk. Tiga tingkat, dari yang paling berhak:

     1. ?next= — halaman yang butuh sesi (checkout, panel admin) mengirimnya
        supaya yang masuk kembali ke tempat yang tadi ia tuju. Niat yang sudah
        dinyatakan selalu menang; ia tahu ke mana ia hendak pergi.
     2. Akun admin tanpa ?next= — langsung ke konsol. Admin yang membuka
        halaman masuk sedang berangkat kerja, bukan berbelanja; menurunkannya
        di beranda berarti ia harus menempuh Profil lalu "Panel Admin" setiap
        kali. Konsol penjual mana pun mendaratkan penjualnya di konsol.
     3. Selain itu — beranda.

     Hanya nama berkas .html di situs ini yang diterima dari ?next=; parameter
     dari luar tidak boleh bisa mengarahkan pengunjung ke alamat lain. */
  function tujuanMasuk(user) {
    const next = param('next') || '';
    if (/^[\w-]+\.html(\?[^#]*)?$/.test(next)) return next;
    return user && user.role === 'admin' ? 'admin.html' : 'index.html';
  }


  /* --- Tombol Google & tautan bantuan ---------------------------------- */
  /* Tidak ada OAuth di proyek ini. Tombolnya tetap ada karena bagian dari
     rancangan halaman, tapi menjawab jujur saat ditekan. */
  const google = document.getElementById('google-btn');
  if (google) google.addEventListener('click', () =>
    Toast.error('Masuk dengan Google belum tersedia di proyek demo ini.'));

  const lupa = document.getElementById('lupa-sandi');
  if (lupa) lupa.addEventListener('click', e => {
    e.preventDefault();
    Toast.error('Pemulihan kata sandi belum tersedia di proyek demo ini.');
  });

  /* Kotak akun demo: mengisi formulir, pengunjung yang menekan Masuk. */
  document.querySelectorAll('.js-isi-demo').forEach(btn => btn.addEventListener('click', () => {
    const f = document.getElementById('login-form');
    f.elements.email.value = btn.dataset.email;
    f.elements.sandi.value = btn.dataset.sandi;
    f.elements.email.dispatchEvent(new Event('input', { bubbles: true }));
    f.elements.sandi.dispatchEvent(new Event('input', { bubbles: true }));
    f.querySelector('button[type="submit"]').focus();
  }));

  /* "Ingat saya" mengisi ulang email pada kunjungan berikutnya. Kata sandinya
     tidak pernah disimpan. */
  const $ingat = document.getElementById('ingat');
  const $emailMasuk = document.getElementById('email');
  const emailTersimpan = Storage.get(NB_KEYS.emailIngat, '');
  if ($ingat && $emailMasuk && emailTersimpan) {
    $emailMasuk.value = emailTersimpan;
    $ingat.checked = true;
  }

  const login = document.getElementById('login-form');
  const daftar = document.getElementById('register-form');

  /* --- Masuk --- */
  if (login) {
    Validator.hidup(login);
    login.addEventListener('submit', e => {
      e.preventDefault();
      if (!Validator.cek(login)) { Toast.error('Periksa kembali email dan kata sandimu.'); return; }

      /* form.elements.X, bukan form.X: yang kedua getter warisan yang bisa
         tertimpa properti bawaan form kalau ada isian bernama `id`,
         `action`, atau `submit`. */
      const email = login.elements.email.value.trim();
      const sandi = login.elements.sandi.value;

      if ($ingat && $ingat.checked) Storage.set(NB_KEYS.emailIngat, email);
      else Storage.remove(NB_KEYS.emailIngat);

      selagiMengirim(login, 'Memeriksa...', async () => {
        try {
          const user = await Session.masuk(email, sandi);
          const tujuan = tujuanMasuk(user);
          /* Admin yang mendarat di konsol diberi tahu ke mana ia dibawa —
             halaman berikutnya tidak terlihat seperti beranda yang ia duga. */
          Toast.show(tujuan === 'admin.html'
            ? `Berhasil masuk sebagai admin. Membuka konsol...`
            : `Berhasil masuk. Selamat datang kembali, ${user.nama.split(' ')[0]}!`);
          setTimeout(() => { location.href = tujuan; }, 700);
        } catch (err) {
          /* Kredensial salah tidak menunjuk isian mana pun — server sengaja
             tidak memberi tahu apakah emailnya yang tidak ada atau sandinya
             yang keliru. Jadi cukup toast, tanpa tanda di bawah isian. */
          tampilkanGalat(login, err, 'Periksa kembali email dan kata sandimu.');
        }
      });
    });
  }

  /* --- Daftar --- */
  if (daftar) {
    Validator.hidup(daftar);

    /* Indikator kekuatan kata sandi */
    const sandi = document.getElementById('sandi');
    const meter = document.getElementById('pw-meter');
    const label = document.getElementById('pw-label');
    const TEKS = ['', 'Lemah', 'Cukup', 'Kuat'];

    sandi.addEventListener('input', () => {
      const v = sandi.value;
      let skor = 0;
      if (v.length >= 8) skor++;
      if (/[A-Z]/.test(v) && /[a-z]/.test(v)) skor++;
      if (/\d/.test(v) || /[^\w\s]/.test(v)) skor++;
      if (!v) skor = 0;
      meter.dataset.level = skor;
      label.textContent = TEKS[skor] ? `Kekuatan: ${TEKS[skor]}` : '';
    });

    daftar.addEventListener('submit', e => {
      e.preventDefault();
      if (!Validator.cek(daftar)) { Toast.error('Masih ada isian yang perlu diperbaiki.'); return; }

      selagiMengirim(daftar, 'Mendaftarkan...', async () => {
        try {
          await Session.daftar({
            nama: daftar.elements.nama.value.trim(),
            email: daftar.elements.email.value.trim(),
            telepon: daftar.elements.telepon.value.trim(),
            sandi: daftar.elements.sandi.value
          });
          Toast.show('Pendaftaran berhasil. Selamat datang di NusaBrew!');
          /* Tanpa argumen: akun yang baru didaftarkan selalu pembeli. */
          setTimeout(() => { location.href = tujuanMasuk(); }, 900);
        } catch (err) {
          tampilkanGalat(daftar, err, 'Pendaftaran gagal. Coba lagi, ya.');
        }
      });
    });
  }
});
