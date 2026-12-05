/* ==========================================================================
   NusaBrew — Pembungkus API
   Satu tempat untuk berbicara dengan server: menyusun permintaan, membaca
   tanggapan, dan mengubah galat jadi Error yang seragam.

   Server menjawab galat selalu dalam satu bentuk:

       { error: "kalimat untuk ditampilkan", fields?: { email: "..." } }

   `fields` diteruskan apa adanya ke pemanggil supaya galat yang hanya bisa
   diketahui server — "email sudah terdaftar" — bisa ditempelkan di bawah
   isian yang bersangkutan lewat Validator, persis seperti galat yang ketahuan
   di peramban. Pembeli tidak perlu tahu bedanya.

   Tidak butuh berkas lain.
   ========================================================================== */

/** Galat dari API. `fields` berisi pesan per isian, kalau ada. */
class ApiError extends Error {
  constructor(pesan, status, fields) {
    super(pesan);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields || null;
  }
}

/* Token CSRF: server menaruh nilai acak di cookie nusabrew.csrf yang boleh
   dibaca JavaScript, dan setiap permintaan yang mengubah data harus
   mengirimkan nilai yang sama kembali lewat header X-CSRF-Token.

   Situs lain tidak bisa membaca cookie milik asal ini, dan tidak bisa memasang
   header khusus pada permintaan lintas asal tanpa preflight CORS yang tidak
   pernah kita izinkan — jadi ia tidak akan pernah bisa mencocokkan keduanya,
   walau ia berhasil membuat peramban mengirim cookie sesinya. */
function tokenCsrf() {
  const cocok = document.cookie.match(/(?:^|;\s*)nusabrew\.csrf=([^;]*)/);
  return cocok ? cocok[1] : '';
}

const API = {
  async minta(metode, jalur, data, opsi = {}) {
    const headers = {};
    /* FormData mengurus Content-Type-nya sendiri, lengkap dengan boundary —
       menuliskannya sendiri justru merusak penguraiannya di server. */
    const berkas = data instanceof FormData;
    if (data && !berkas) headers['Content-Type'] = 'application/json';
    if (metode !== 'GET') headers['X-CSRF-Token'] = tokenCsrf();

    let res;
    try {
      res = await fetch('/api' + jalur, {
        method: metode,
        headers,
        body: berkas ? data : (data ? JSON.stringify(data) : undefined),
        /* Cookie sesi ikut terkirim. Situs dan API disajikan dari asal yang
           sama, jadi ini sebenarnya bawaan — ditulis eksplisit supaya niatnya
           terbaca. */
        credentials: 'same-origin',
      });
    } catch {
      /* fetch hanya menolak kalau jaringannya yang gagal, bukan karena status
         4xx/5xx — jadi di sini pasti server tidak terjangkau. */
      throw new ApiError('Tidak bisa menghubungi server. Periksa koneksimu, ya.', 0);
    }

    let isi = null;
    try { isi = await res.json(); } catch { /* tanggapan tanpa badan JSON */ }

    if (!res.ok) {
      /* Server kita selalu menjawab galat dalam JSON. 404/405 tanpa badan JSON
         berarti yang menjawab hosting statis (GitHub Pages menolak POST dengan
         405), bukan API — diperlakukan sama dengan server tidak terjangkau. */
      if (isi === null && (res.status === 404 || res.status === 405 || res.status === 501)) {
        throw new ApiError('Tidak bisa menghubungi server. Periksa koneksimu, ya.', 0);
      }
      throw new ApiError(
        (isi && isi.error) || 'Ada yang bermasalah. Coba lagi sebentar lagi.',
        res.status,
        isi && isi.fields
      );
    }
    return isi;
  },

  get(jalur)          { return this.minta('GET', jalur); },
  post(jalur, data)   { return this.minta('POST', jalur, data); },
  patch(jalur, data)  { return this.minta('PATCH', jalur, data); },
  hapus(jalur)        { return this.minta('DELETE', jalur); },
  /** Unggahan berkas. `fd` adalah FormData. */
  unggah(jalur, fd)   { return this.minta('POST', jalur, fd); },
};

/**
 * Menempelkan galat per isian dari server ke formulir, lalu memfokuskan yang
 * pertama gagal — jalur yang sama dengan Validator.cek().
 * @param {HTMLFormElement} form
 * @param {Record<string,string>|null} fields
 * @returns {boolean} true bila ada yang ditandai
 */
function tandaiGalatServer(form, fields) {
  if (!fields) return false;
  let pertama = null;
  for (const [nama, pesan] of Object.entries(fields)) {
    const input = form.elements[nama];
    if (!input || !input.tagName) continue;
    Validator.tandai(input, pesan);
    if (!pertama) pertama = input;
  }
  if (pertama) {
    pertama.focus();
    pertama.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  return Boolean(pertama);
}
