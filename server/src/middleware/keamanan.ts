/* Pengetatan: header keamanan, pembatasan laju, dan token CSRF.

   Ketiganya baru ada gunanya setelah situsnya benar-benar disajikan server —
   di versi file:// tidak ada permintaan yang bisa dibatasi dan tidak ada
   cookie yang bisa disalahgunakan. */
import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { galat } from '../lib/errors.js';

/* --- Header keamanan -------------------------------------------------------- */
export const header = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      /* Semua skrip situs ini berkas terpisah — tidak ada satu pun <script>
         sebaris — jadi script-src bisa ketat tanpa 'unsafe-inline'. */
      scriptSrc: ["'self'"],
      /* style-src TIDAK bisa seketat itu: bilah rata-rata rating di halaman
         produk memakai style="width:NN%" yang dihitung saat menggambar, dan
         atribut style apa pun butuh 'unsafe-inline'. Memindahkannya ke kelas
         CSS tidak mungkin — nilainya berbeda tiap produk. */
      styleSrc: ["'self'", 'https://fonts.googleapis.com', "'unsafe-inline'"],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      /* Di dev situsnya disajikan lewat http://localhost — peramban memang
         mengecualikan localhost dari aturan ini, tapi mematikannya di dev
         menghilangkan satu hal yang bisa membingungkan saat menelusuri galat. */
      ...(process.env.NODE_ENV === 'production' ? {} : { upgradeInsecureRequests: null }),
    },
  },
  /* Situs ini memuat font dari Google Fonts; COEP yang ketat memblokirnya. */
  crossOriginEmbedderPolicy: false,
});

/* --- Pembatasan laju --------------------------------------------------------
   Angkanya longgar dengan sengaja. Yang dijaga di sini bukan penyalahgunaan
   berskala besar, melainkan dua hal yang bisa dilakukan satu orang dari satu
   peramban: menebak kata sandi berulang-ulang, dan menekan tombol berkali-kali
   sampai basis datanya kewalahan. Pembacaan tidak dibatasi sama sekali —
   /api/bootstrap dipanggil setiap kali halaman dibuka. */
/* Masuk: yang dihitung hanya percobaan yang GAGAL.

   Serangan tebak-sandi seluruhnya terdiri dari kegagalan, jadi menghitung
   kegagalan saja justru lebih tepat sasaran daripada menghitung semua
   permintaan — dan tidak menghukum orang yang memang tahu sandinya.

   Bedanya nyata: satu kantor atau kos yang berbagi satu alamat IP publik bisa
   punya belasan orang yang masuk dalam sepuluh menit yang sama. Kalau
   keberhasilan ikut dihitung, orang kesebelas ditolak tanpa pernah salah
   mengetik apa pun. */
export const batasMasuk = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Terlalu banyak percobaan masuk yang gagal. Coba lagi beberapa menit lagi.' },
});

/* Daftar: di sini justru KEBERHASILAN yang perlu dibatasi — yang dijaga adalah
   pembuatan akun massal, bukan salah ketik. */
export const batasDaftar = rateLimit({
  windowMs: 60 * 60_000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Terlalu banyak pendaftaran dari koneksi ini. Coba lagi nanti, ya.' },
});

export const batasTulis = rateLimit({
  windowMs: 60_000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  /* Pembacaan lewat begitu saja: yang dibatasi cuma yang mengubah data. */
  skip: (req) => req.method === 'GET' || req.method === 'HEAD',
  message: { error: 'Terlalu cepat. Tunggu sebentar, lalu coba lagi.' },
});

/* --- CSRF: double-submit cookie ---------------------------------------------
   Cara kerjanya: server menaruh nilai acak di cookie yang BISA dibaca
   JavaScript, dan setiap permintaan yang mengubah data harus mengirim nilai
   yang sama lewat header X-CSRF-Token. Situs lain tidak bisa membaca cookie
   milik asal ini, dan tidak bisa memasang header khusus pada permintaan lintas
   asal tanpa preflight CORS yang tidak pernah kita izinkan — jadi ia tidak
   pernah bisa mencocokkan keduanya.

   Kenapa bukan token yang disimpan di sesi: `saveUninitialized: false` sengaja
   tidak menulis baris sesi untuk pengunjung yang cuma lewat. Menyimpan rahasia
   CSRF di sesi berarti setiap pengunjung, termasuk yang tidak pernah masuk,
   mendapat satu baris di tabel sesi.

   Ini bukan pertahanan satu-satunya, melainkan lapis kedua: cookie sesinya
   SameSite=Lax, yang sudah menahan permintaan POST lintas situs sebelum
   sampai ke sini. */
const NAMA_COOKIE = 'nusabrew.csrf';
const AMAN = ['GET', 'HEAD', 'OPTIONS'];

export function csrf(req: Request, res: Response, next: NextFunction) {
  let token = req.headers.cookie
    ?.split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(NAMA_COOKIE + '='))
    ?.slice(NAMA_COOKIE.length + 1);

  if (!token) {
    token = crypto.randomBytes(32).toString('hex');
    res.cookie(NAMA_COOKIE, token, {
      /* httpOnly: false memang disengaja — js/api.js harus bisa membacanya
         untuk mengirimnya kembali sebagai header. Nilainya tidak rahasia;
         yang penting hanya bahwa asal lain tidak bisa membacanya. */
      httpOnly: false,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 30 * 24 * 60 * 60 * 1000,
      path: '/',
    });
  }

  if (AMAN.includes(req.method)) return next();

  const dikirim = req.get('X-CSRF-Token');
  if (!dikirim || dikirim !== token) {
    return next(
      galat(403, 'Sesi keamanan halaman ini sudah kedaluwarsa. Muat ulang halamannya, ya.')
    );
  }
  next();
}
