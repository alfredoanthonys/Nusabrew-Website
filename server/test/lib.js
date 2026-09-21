/* Perkakas uji NusaBrew.

   Dua hal yang disediakan berkas ini:

   1. `Klien` — pembungkus fetch dengan toples cookie sendiri, jadi tiap uji
      bisa punya sesinya sendiri (pembeli, admin, tamu) tanpa saling
      mengganggu. Token CSRF diambil dan dikirim ulang otomatis, persis seperti
      yang dilakukan js/api.js di peramban.

   2. `bukaHalaman()` — memuat satu halaman situs SUNGGUHAN di jsdom, lengkap
      dengan seluruh <script>-nya, dan mengembalikannya setelah modul halaman
      selesai menggambar. Ini yang membuat uji di sini menguji kode yang
      benar-benar dikirim ke peramban, bukan tiruannya.

   Catatan yang menghemat waktu berjam-jam kalau harnessnya perlu disentuh lagi:

   * Skripnya HARUS disuntikkan sebagai elemen <script> sungguhan, bukan lewat
     window.eval(). Deklarasi `const`/`let` di puncak skrip masuk ke lingkup
     leksikal global; eval() membuangnya begitu panggilannya selesai, jadi
     berkas berikutnya tidak bisa melihat PRODUK, Cart, atau Session sama
     sekali.

   * DOMContentLoaded dibiarkan menyala sendiri oleh jsdom. Membangkitkannya
     dengan tangan membuatnya menyala DUA KALI, dan halaman yang menggambar
     dua kali menghasilkan galat yang tidak pernah terjadi di peramban.

   * jsdom tidak punya window.fetch maupun window.matchMedia. Tanpa polyfill di
     bawah, NB.bootstrap() gagal diam-diam (halaman tampil kosong) dan
     initReveal() melempar galat yang tidak pernah terjadi di peramban.

   * Menunggu dengan jeda tetap tidak cukup: basis datanya di Ohio, dan
     permintaan pertama setelah komputasi tidur memakan ~2,5 detik. Pakai
     sampai() yang menunggu SYARAT, bukan waktu.

   * `await h.tutup()`, bukan `h.tutup()`. Menutup jendela di tengah permintaan
     yang belum selesai membuat `document` lenyap di bawah kaki kode yang masih
     menunggu jawabannya — dan galatnya terbaca persis seperti galat halaman.
*/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const AKAR = path.resolve(__dirname, '../..');
export const ASAL = process.env.UJI_ASAL || 'http://localhost:3000';

/* --- Klien HTTP dengan sesi sendiri ---------------------------------------- */
export class Klien {
  constructor() {
    this.cookies = new Map();
  }

  _simpanCookie(res) {
    const set = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    for (const baris of set) {
      const [pasangan] = baris.split(';');
      const i = pasangan.indexOf('=');
      this.cookies.set(pasangan.slice(0, i).trim(), pasangan.slice(i + 1).trim());
    }
  }

  get header() {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
  }

  async minta(metode, jalur, badan) {
    const headers = { Cookie: this.header };
    if (badan) headers['Content-Type'] = 'application/json';
    /* Server menolak setiap permintaan pengubah data yang header CSRF-nya tidak
       sama dengan cookie-nya. Cookie itu baru ada setelah satu permintaan
       pertama, jadi diambil lebih dulu kalau belum ada. */
    if (metode !== 'GET') {
      if (!this.cookies.has('nusabrew.csrf')) await this.minta('GET', '/api/health');
      headers['X-CSRF-Token'] = this.cookies.get('nusabrew.csrf');
      headers.Cookie = this.header;
    }

    const res = await fetch(ASAL + jalur, {
      method: metode,
      headers,
      body: badan ? JSON.stringify(badan) : undefined,
      redirect: 'manual',
    });
    this._simpanCookie(res);

    let isi = null;
    const tipe = res.headers.get('content-type') || '';
    if (tipe.includes('json')) isi = await res.json();
    else isi = await res.text();

    return { status: res.status, isi, res };
  }

  get(j)        { return this.minta('GET', j); }
  post(j, b)    { return this.minta('POST', j, b || {}); }
  patch(j, b)   { return this.minta('PATCH', j, b); }
  hapus(j)      { return this.minta('DELETE', j); }

  async masuk(email, sandi) {
    const r = await this.post('/api/auth/login', { email, sandi });
    if (r.status !== 200) throw new Error(`gagal masuk sebagai ${email}: ${JSON.stringify(r.isi)}`);
    return r.isi.user;
  }
}

/* --- Menunggu syarat, bukan menunggu waktu ---------------------------------
   Batas bawaannya longgar (30 detik) dengan sengaja: basis datanya di Ohio,
   permintaan pertama setelah komputasi Neon tidur memakan ~2,5 detik, dan
   panel admin menembak beberapa rute sekaligus. Batas yang ketat di sini tidak
   menangkap satu galat pun — ia cuma membuat uji gagal di jaringan yang lambat. */
export async function sampai(syarat, { batasMs = 30_000, jedaMs = 50, apa = 'syarat' } = {}) {
  const mulai = Date.now();
  for (;;) {
    let hasil;
    try { hasil = syarat(); } catch { hasil = false; }
    if (hasil) return hasil;
    if (Date.now() - mulai > batasMs) throw new Error(`waktu habis menunggu ${apa}`);
    await new Promise((r) => setTimeout(r, jedaMs));
  }
}

/* --- Memuat halaman sungguhan di jsdom ------------------------------------- */
/**
 * @param {string} berkas nama berkas html di akar proyek, mis. 'shop.html'
 * @param {{klien?: Klien, query?: string, hash?: string, diam?: boolean}} opsi
 * @returns {Promise<{dom: JSDOM, window: Window, doc: Document, galat: Error[], tutup: Function}>}
 */
export async function bukaHalaman(berkas, opsi = {}) {
  const klien = opsi.klien || new Klien();
  /* Cookie CSRF harus sudah ada sebelum halaman memuat: js/api.js membacanya
     dari document.cookie, dan di peramban cookie itu sudah terpasang oleh
     permintaan halaman HTML-nya sendiri. */
  if (!klien.cookies.has('nusabrew.csrf')) await klien.get('/api/health');

  const html = fs.readFileSync(path.join(AKAR, berkas), 'utf8');
  const url = ASAL + '/' + berkas + (opsi.query || '') + (opsi.hash || '');

  const galat = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => galat.push(e));
  if (!opsi.diam) {
    vc.on('error', (...a) => galat.push(new Error(a.map(String).join(' '))));
  }

  const dom = new JSDOM(html, {
    url,
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: vc,
    /* Skripnya disuntik sendiri di bawah, supaya urutannya pasti dan supaya
       jalur relatifnya dibaca dari disk, bukan lewat jaringan. */
    resources: undefined,
  });

  const w = dom.window;

  /* Cookie: jsdom mengelola document.cookie-nya sendiri, jadi cookie sesi dan
     CSRF milik klien dipasangkan ke sana. httpOnly tidak bisa ditiru di sini —
     yang penting cuma nusabrew.csrf, dan itu memang boleh dibaca skrip. */
  for (const [k, v] of klien.cookies) {
    try { w.document.cookie = `${k}=${v}; path=/`; } catch { /* diabaikan */ }
  }

  /* fetch tidak ada di jsdom. Yang di bawah meneruskannya ke server sungguhan
     sambil membawa cookie milik klien ini.

     `berjalan` menghitung permintaan yang belum selesai. tutup() menunggunya
     kosong lebih dulu: menutup jendela di tengah permintaan membuat `document`
     lenyap di bawah kaki kode yang masih menunggu jawabannya, dan hasilnya
     "Cannot read properties of undefined (reading 'dispatchEvent')" — galat
     harness yang terbaca persis seperti galat halaman, dan paling
     membingungkan untuk ditelusuri. */
  let berjalan = 0;
  w.fetch = async (masukan, init = {}) => {
    const jalur = String(masukan);
    const penuh = jalur.startsWith('http') ? jalur : ASAL + (jalur.startsWith('/') ? jalur : '/' + jalur);
    const headers = { ...(init.headers || {}), Cookie: klien.header };
    berjalan++;
    try {
      const res = await fetch(penuh, { ...init, headers });
      klien._simpanCookie(res);
      for (const [k, v] of klien.cookies) {
        try { w.document.cookie = `${k}=${v}; path=/`; } catch { /* diabaikan */ }
      }

      /* Badannya dibaca DI SINI, lalu dibungkus ulang jadi Response baru.

         Kalau tidak: fetch() selesai begitu headernya tiba, jadi penghitung di
         bawah turun ke nol sementara pemanggilnya masih menunggu res.json().
         tutup() lalu mengira semuanya beres, menutup jendelanya, dan
         penanganan setelah res.json() jatuh ke `document` yang sudah lenyap.
         Response yang badannya sudah di tangan menghapus celah itu. */
      const teks = await res.text();
      return new Response(teks, {
        status: res.status,
        statusText: res.statusText,
        headers: res.headers,
      });
    } finally {
      berjalan--;
    }
  };
  /* jsdom tidak punya matchMedia. initReveal() dan MiniCart.close() memakainya
     untuk menghormati prefers-reduced-motion, dan tanpa ini keduanya melempar —
     galat yang tidak pernah terjadi di peramban mana pun. Dijawab "tidak, tidak
     ada permintaan mengurangi gerak", supaya jalur yang diuji adalah jalur yang
     dilihat kebanyakan orang. */
  w.matchMedia = w.matchMedia || ((kueri) => ({
    matches: false,
    media: kueri,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  }));

  w.FormData = globalThis.FormData;
  w.Headers = globalThis.Headers;
  w.Request = globalThis.Request;
  w.Response = globalThis.Response;

  /* Skrip disuntik sebagai elemen <script> sungguhan supaya deklarasi tingkat
     atasnya berbagi satu lingkup leksikal — persis seperti di peramban. */
  const skrip = [...w.document.querySelectorAll('script[src]')].map((s) => s.getAttribute('src'));
  w.document.querySelectorAll('script[src]').forEach((s) => s.remove());

  for (const src of skrip) {
    const jalurBerkas = path.join(AKAR, src.split('?')[0]);
    const el = w.document.createElement('script');
    el.textContent = fs.readFileSync(jalurBerkas, 'utf8');
    w.document.body.appendChild(el);
  }

  /* DOMContentLoaded dibiarkan menyala sendiri. Menunggu 'load' saja tidak
     cukup: modul halaman sekarang async (menunggu NB.bootstrap), jadi yang
     ditunggu pemanggil adalah syarat isinya — lihat sampai() di uji. */
  await new Promise((selesai) => {
    if (w.document.readyState === 'complete') return selesai();
    w.addEventListener('load', selesai, { once: true });
  });

  return {
    dom, window: w, doc: w.document, klien, galat,

    /** Menutup jendela setelah semua permintaannya selesai. Selalu di-await. */
    async tutup() {
      const batas = Date.now() + 20_000;
      /* Dua putaran: penangan permintaan terakhir bisa memicu permintaan
         berikutnya (mis. Session.masuk() yang menyusul dengan NB.segarkan()). */
      for (let putaran = 0; putaran < 2; putaran++) {
        while (berjalan > 0 && Date.now() < batas) {
          await new Promise((r) => setTimeout(r, 25));
        }
        await new Promise((r) => setTimeout(r, 60));
      }
      w.close();
    },
    /** Menunggu sampai pemilih menemukan sesuatu. */
    tunggu: (pemilih, apa) =>
      sampai(() => w.document.querySelector(pemilih), { apa: apa || pemilih }),
    /** Menunggu sampai pemilih menemukan minimal n elemen. */
    tungguBanyak: (pemilih, n, apa) =>
      sampai(() => {
        const el = w.document.querySelectorAll(pemilih);
        return el.length >= n ? el : false;
      }, { apa: apa || `${n}+ ${pemilih}` }),
    teks: (pemilih) => {
      const el = w.document.querySelector(pemilih);
      return el ? el.textContent.replace(/\s+/g, ' ').trim() : null;
    },
  };
}

/** Memastikan server uji hidup sebelum satu berkas uji pun berjalan. */
export async function pastikanServerHidup() {
  try {
    const r = await fetch(ASAL + '/api/health');
    const j = await r.json();
    if (!j.ok) throw new Error('basis data tidak tersambung');
  } catch (e) {
    throw new Error(
      `Server uji tidak terjangkau di ${ASAL}.\n` +
      'Jalankan `npm run dev` di jendela lain lebih dulu.\n' +
      `(${e.message})`
    );
  }
}

export const AKUN = {
  pembeli: { email: 'buyer@nusabrew.id', sandi: 'demo1234' },
  admin:   { email: 'admin@nusabrew.id', sandi: 'admin1234' },
};

/* Sesi yang dipakai bersama seluruh berkas uji.

   Rute masuk dibatasi 20 percobaan per 15 menit per alamat IP — pembatasan
   yang memang harus ada, dan yang justru akan MENJATUHKAN seluruh uji ini
   kalau tiap uji membuka sesinya sendiri. Jadi tiap peran masuk sekali saja,
   lalu klien yang sama dipakai ulang.

   Uji yang memang perlu membuktikan pemisahan antar-akun memakai dua peran
   yang berbeda (pembeli vs admin), bukan dua sesi untuk akun yang sama. */
let _pembeli = null;
let _admin = null;

export async function klienPembeli() {
  if (!_pembeli) {
    _pembeli = new Klien();
    await _pembeli.masuk(AKUN.pembeli.email, AKUN.pembeli.sandi);
  }
  return _pembeli;
}

/* Menyuruh server membaca ulang katalognya.

   Pembersihan jejak uji menulis langsung ke Postgres (mengembalikan stok,
   menghapus pesanan), jadi katalog yang di-cache di server masih memuat angka
   stok dari sebelum pembersihan — sampai lima menit lamanya. Uji berikutnya
   yang membandingkan stok lalu gagal karena membaca angka yang basi, bukan
   karena ada yang rusak. */
export async function segarkanKatalog() {
  try {
    await (await klienAdmin()).post('/api/admin/segarkan-katalog');
  } catch {
    /* Bukan bagian dari yang diuji; kalau gagal, biarkan TTL yang mengurusnya. */
  }
}

export async function klienAdmin() {
  if (!_admin) {
    _admin = new Klien();
    await _admin.masuk(AKUN.admin.email, AKUN.admin.sandi);
  }
  return _admin;
}
