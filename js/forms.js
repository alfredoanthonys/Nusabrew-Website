/* ==========================================================================
   NusaBrew — Validasi Form
   Validasi sisi klien dengan pesan error inline di bawah isian bersangkutan.
   Menggantikan seluruh alert() versi lama (PRD.md F6, F8).
   ========================================================================== */

const Validator = {
  /** Menandai satu isian sebagai error dan menampilkan pesannya. */
  tandai(input, pesan) {
    input.setAttribute('aria-invalid', 'true');
    const wrap = input.closest('.field') || input.parentElement;
    let box = wrap.querySelector('.field__error');
    if (!box) {
      box = document.createElement('p');
      box.className = 'field__error';
      box.id = (input.id || 'f') + '-err';
      wrap.appendChild(box);
    }
    box.innerHTML = `${icon('alert')}<span>${esc(pesan)}</span>`;
    box.classList.add('is-visible');
    /* Catatan bantuan (.field__hint) tetap dibacakan bersama pesan galatnya. */
    const ids = (input.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
    if (!ids.includes(box.id)) input.setAttribute('aria-describedby', [...ids, box.id].join(' '));
  },

  bersih(input) {
    input.removeAttribute('aria-invalid');
    const wrap = input.closest('.field') || input.parentElement;
    const box = wrap.querySelector('.field__error');
    if (box) {
      box.classList.remove('is-visible');
      const ids = (input.getAttribute('aria-describedby') || '').split(' ').filter(i => i && i !== box.id);
      if (ids.length) input.setAttribute('aria-describedby', ids.join(' '));
      else input.removeAttribute('aria-describedby');
    }
  },

  /* --- Aturan --- */
  aturan: {
    wajib:  v => v.trim().length > 0                      || 'Bagian ini wajib diisi.',
    email:  v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Format email belum benar, contoh: nama@email.com.',
    telepon:v => /^(\+62|62|0)8[1-9][0-9]{6,11}$/.test(v.replace(/[\s-]/g, '')) || 'Nomor telepon Indonesia belum benar, contoh: 0812 3456 7890.',
    kodePos:v => /^\d{5}$/.test(v.trim())                 || 'Kode pos terdiri dari 5 angka.',
    sandi:  v => v.length >= 8                            || 'Kata sandi minimal 8 karakter.',
    kartu:  v => /^\d{13,16}$/.test(v.replace(/\s/g, '')) || 'Nomor kartu terdiri dari 13–16 angka.',
    cvc:    v => /^\d{3,4}$/.test(v.trim())               || 'CVC terdiri dari 3 atau 4 angka.',
    /* Masa berlaku kartu ditulis MM/YY. Selain bentuknya, bulannya harus 01-12
       dan tanggalnya belum lewat — kartu kedaluwarsa ditolak di sini, bukan
       nanti setelah pesanan telanjur dibuat. */
    masaBerlaku: v => {
      const cocok = /^(\d{2})\s*\/\s*(\d{2})$/.exec(v.trim());
      if (!cocok) return 'Tulis bulan dan tahun, contoh: 09/28.';
      const bulan = Number(cocok[1]);
      const tahun = 2000 + Number(cocok[2]);
      if (bulan < 1 || bulan > 12) return 'Bulannya antara 01 sampai 12.';
      const sekarang = new Date();
      const akhir = new Date(tahun, bulan, 0);   /* hari terakhir bulan itu */
      return akhir >= sekarang || 'Kartunya sudah kedaluwarsa.';
    },
    minTeks:n => v => v.trim().length >= n                || `Tulis minimal ${n} karakter.`
  },

  /**
   * Memvalidasi form berdasarkan atribut data-rules pada tiap isian.
   * @returns {boolean} true bila semuanya lolos
   */
  cek(form) {
    let pertamaGagal = null;

    form.querySelectorAll('[data-rules]').forEach(input => {
      /* Isian yang tersembunyi (mis. detail kartu saat metode lain dipilih) dilewati */
      if (input.closest('[hidden]') || input.offsetParent === null && input.type !== 'hidden') {
        this.bersih(input);
        return;
      }

      this.bersih(input);
      const daftar = input.dataset.rules.split('|');

      for (const nama of daftar) {
        const [kunci, arg] = nama.split(':');
        const fn = arg ? this.aturan[kunci](Number(arg)) : this.aturan[kunci];
        if (!fn) continue;
        /* Aturan selain `wajib` hanya berlaku kalau isiannya tidak kosong */
        if (kunci !== 'wajib' && !input.value.trim()) continue;

        const hasil = fn(input.value);
        if (hasil !== true) {
          this.tandai(input, hasil);
          if (!pertamaGagal) pertamaGagal = input;
          break;
        }
      }
    });

    /* Kecocokan kata sandi diperiksa terpisah karena melibatkan dua isian */
    const konf = form.querySelector('[data-match]');
    if (konf && !konf.closest('[hidden]')) {
      const asal = form.querySelector('#' + konf.dataset.match);
      if (asal && konf.value && asal.value !== konf.value) {
        this.tandai(konf, 'Konfirmasi kata sandi tidak sama.');
        if (!pertamaGagal) pertamaGagal = konf;
      }
    }

    if (pertamaGagal) {
      pertamaGagal.focus();
      pertamaGagal.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return false;
    }
    return true;
  },

  /** Membersihkan error satu isian begitu pengguna mulai memperbaikinya. */
  hidup(form) {
    form.addEventListener('input', e => {
      if (e.target.matches('[data-rules], [data-match]')) this.bersih(e.target);
    });
  }
};

/** Tombol lihat/sembunyikan kata sandi. */
function initTogglePassword(scope) {
  (scope || document).querySelectorAll('.js-toggle-pw').forEach(btn => {
    /* Ikon awal dipasang di sini: tanpa ini tombolnya kosong sampai ditekan
       sekali, dan pengunjung tidak tahu kata sandinya bisa ditampilkan. */
    if (!btn.querySelector('svg')) btn.innerHTML = icon('eye');
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.for);
      const lihat = input.type === 'password';
      input.type = lihat ? 'text' : 'password';
      btn.innerHTML = icon(lihat ? 'eyeOff' : 'eye');
      btn.setAttribute('aria-label', lihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
    });
  });
}
