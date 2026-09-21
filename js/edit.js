/* ==========================================================================
   NusaBrew — Edit Profil (PRD.md F8)
   Memperbaiki cacat versi lama: dua isian kata sandi memakai id="password"
   yang sama. Sekarang setiap isian punya id unik dengan <label for> yang benar.
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  /* Katalog dan keadaan akun datang dari server dalam satu permintaan. Ditunggu
     di sini, sekali, supaya semua pembacaan di bawahnya tetap bisa sinkron. */
  await NB.bootstrap();

  initChrome('profile.html');
  initTogglePassword();

  const form  = document.getElementById('edit-form');
  const guard = document.getElementById('guard');
  const user  = Session.get();

  if (!user) {
    guard.innerHTML = `<div class="empty">
      <span class="empty__icon">${icon('user')}</span>
      <h2>Kamu belum masuk</h2>
      <p>Masuk dulu untuk mengubah data profilmu.</p>
      <a class="btn btn--primary btn--lg btn--pill" href="login.html">Masuk</a>
    </div>`;
    return;
  }

  form.hidden = false;

  /* Isi form dengan data yang tersimpan sekarang. Alamat tidak lagi menempel
     pada akun — sejak ada buku alamat, tujuan pengiriman dipilih per pesanan di
     checkout — jadi isian alamat di halaman ini tidak punya nilai awal dan
     tidak ikut dikirim saat disimpan. */
  ['nama', 'email', 'telepon', 'lahir']
    .forEach(k => { const el = form.elements[k]; if (el && user[k]) el.value = user[k]; });

  Validator.hidup(form);

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!Validator.cek(form)) { Toast.error('Masih ada isian yang perlu diperbaiki.'); return; }

    const semua = Object.fromEntries(new FormData(form).entries());
    /* Hanya field yang memang ada di akun yang dikirim. Kata sandi diurus rute
       lain dan tidak pernah lewat sini. */
    const data = {};
    for (const k of ['nama', 'email', 'telepon', 'lahir']) {
      if (semua[k]) data[k] = String(semua[k]).trim();
    }

    const tombol = form.querySelector('button[type="submit"]');
    const semula = tombol.textContent;
    tombol.disabled = true;
    tombol.textContent = 'Menyimpan...';

    try {
      await Session.ubah(data);
      Toast.show('Perubahan berhasil disimpan.');
      setTimeout(() => { location.href = 'profile.html'; }, 800);
    } catch (err) {
      tandaiGalatServer(form, err.fields);
      Toast.error(err.message || 'Perubahannya gagal disimpan.');
      tombol.disabled = false;
      tombol.textContent = semula;
    }
  });
});
