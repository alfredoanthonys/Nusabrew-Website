/* ==========================================================================
   NusaBrew — Gabung Jadi Mitra Petani
   Halaman ajakan untuk petani. Pendaftaran bisa lewat formulir di bawah, atau
   lewat WhatsApp / telepon / email bagi yang lebih suka bicara langsung.
   Data kontak berasal dari KONTAK di data.js (satu definisi untuk seluruh situs).
   ========================================================================== */

/* Tiap keuntungan punya fotonya sendiri, ditampilkan sebagai pita ubin tegak.
   Fotonya memang tidak harfiah — "tentukan harga sendiri" tidak ada wujudnya —
   jadi yang dipilih adegan yang paling dekat dengan kalimatnya: panen yang
   harganya ditentukan, bukit yang memanjang melampaui lembahnya sendiri, wajah
   petani yang namanya tampil, dan kebun terawat yang tidak diurus sendirian.

   Keempatnya hanya dipakai di sini, tidak di bagian atau halaman lain. Yang
   perlu diperiksa saat menggantinya bukan cuma HTML dan js/: foto petani
   datang dari basis data (server/prisma/seed-data.json), jadi berkas seperti
   petani-kopi-toraja.jpg tampil di kartu petani seluruh situs tanpa pernah
   disebut satu kali pun di dalam repo bagian depan. */
const UNTUNG = [
  { foto: 'assets/kebun/pohon-kopi-ceri-merah.jpg?v=272',
    alt: 'Pohon kopi yang dahannya penuh ceri merah siap petik',
    judul: 'Tentukan Harga Sendiri',
    teks: 'Kamu yang menetapkan harga produkmu, bukan pengepul. Kami hanya mengambil biaya operasional platform.' },
  { foto: 'assets/kebun/bukit-teh-berkabut.jpg?v=272',
    alt: 'Perbukitan kebun teh yang memanjang sampai hilang di kabut',
    judul: 'Akses Pasar Nasional',
    teks: 'Produkmu bisa dibeli dari seluruh Indonesia, bukan cuma pasar di sekitar kebun.' },
  { foto: 'assets/kebun/mitra-pemetik-teh.jpg?v=272',
    alt: 'Pemetik teh bercaping berdiri di antara semak sambil membawa keranjang anyaman',
    judul: 'Nama & Ceritamu Tampil',
    teks: 'Setiap produk membawa nama, daerah, dan cerita kebunmu, jadi pembeli tahu siapa yang menanam.' },
  { foto: 'assets/kebun/mitra-barisan-teh.jpg?v=272',
    alt: 'Barisan semak teh yang dipangkas rapi menutupi lereng',
    judul: 'Didampingi Tim Kami',
    teks: 'Kami bantu foto produk, penulisan deskripsi, dan saran pengemasan supaya siap dijual online.' }
];

const LANGKAH_MITRA = [
  { judul: 'Hubungi Kami',          teks: 'Lewat formulir, WhatsApp, telepon, atau email. Mana pun yang paling gampang buat kamu.' },
  { judul: 'Ngobrol Soal Kebunmu',  teks: 'Kita bahas lokasi kebun, jenis tanaman, hasil panen, dan cara pascapanennya.' },
  { judul: 'Kurasi & Foto Produk',  teks: 'Sampelmu kami cicipi, lalu kami bantu siapkan foto dan deskripsi produknya.' },
  { judul: 'Produk Tayang',         teks: 'Produkmu masuk katalog lengkap dengan profil dan cerita kebunmu.' }
];


document.addEventListener('DOMContentLoaded', async () => {
  /* Katalog dan keadaan akun datang dari server dalam satu permintaan. Ditunggu
     di sini, sekali, supaya semua pembacaan di bawahnya tetap bisa sinkron. */
  await NB.bootstrap();

  initChrome('mitra.html');

  /* Panah CTA hero disuntik dari set ikon bersama */
  document.querySelector('.cta__arrow').innerHTML = icon('arrowUR');

  /* Judulnya di atas foto, keterangannya di bawah bingkai. loading="lazy"
     karena bagian ini jauh di bawah lipatan layar. Tidak perlu width/height
     di sini: bingkainya sudah dipatok aspect-ratio 3/4 di CSS, jadi ruangnya
     sudah dipesan sebelum fotonya datang — keempat berkasnya pun rasionya
     berbeda-beda, jadi angka di markup justru akan berbohong. */
  document.getElementById('untung-strip').innerHTML = UNTUNG.map(u => `
    <article class="untung__item">
      <div class="untung__bingkai">
        <img src="${u.foto}" alt="${esc(u.alt)}" loading="lazy">
        <h3 class="untung__judul">${esc(u.judul)}</h3>
      </div>
      <p class="untung__teks">${esc(u.teks)}</p>
    </article>`).join('');

  /* Nomor urutnya digambar CSS lewat counter, jadi tidak ditulis di judul. */
  document.getElementById('langkah-mitra').innerHTML = LANGKAH_MITRA.map(s => `
    <li class="step">
      <h3>${esc(s.judul)}</h3>
      <p>${esc(s.teks)}</p>
    </li>`).join('');


  /* --- Jalur cepat: WhatsApp, telepon, email --------------------------- */
  /* Pesan WhatsApp dan subjek email diisi di muka supaya petani tidak perlu
     memikirkan kalimat pembuka. */
  const subjek = encodeURIComponent('Gabung jadi mitra petani NusaBrew');
  const pesanWa = encodeURIComponent(
    'Halo NusaBrew, saya petani dan tertarik gabung jadi mitra. Kebun saya di ');

  const JALUR = [
    { ikon: 'chat', judul: 'WhatsApp', isi: KONTAK.telepon,
      href: `https://wa.me/${KONTAK.waNomor}?text=${pesanWa}`, luar: true },
    { ikon: 'phone', judul: 'Telepon', isi: KONTAK.telepon, href: 'tel:' + KONTAK.telHref },
    { ikon: 'mail',  judul: 'Email',   isi: KONTAK.email,
      href: `mailto:${KONTAK.email}?subject=${subjek}` },
    { ikon: 'pin',   judul: 'Alamat',  isi: KONTAK.alamat }
  ];

  document.getElementById('kontak-jalur').innerHTML = JALUR.map(j => `
    <li class="kontak-item">
      <span class="icon-chip">${icon(j.ikon)}</span>
      <div>
        <h3>${esc(j.judul)}</h3>
        ${j.href
          ? `<a href="${j.href}"${j.luar ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(j.isi)}</a>`
          : `<p>${esc(j.isi)}</p>`}
      </div>
    </li>`).join('');

  /* --- Formulir pendaftaran -------------------------------------------- */
  /* Tidak ada server yang menerima: isiannya divalidasi seperti form lain di
     situs ini, lalu dijawab dengan toast supaya perilakunya tetap jujur. */
  const $form = document.getElementById('mitra-form');
  Validator.hidup($form);
  $form.addEventListener('submit', e => {
    e.preventDefault();
    if (!Validator.cek($form)) { Toast.error('Masih ada isian yang perlu dilengkapi.'); return; }
    Toast.show('Terima kasih! Pendaftaranmu sudah kami terima.');
    $form.reset();
  });
});
