/* Sesi berbasis cookie, disimpan di tabel `session` di Postgres.

   Cookie-nya httpOnly: JavaScript halaman tidak bisa membacanya, jadi satu
   skrip pihak ketiga yang lolos tidak bisa mencuri sesi pembeli. Yang tersimpan
   di cookie cuma id sesinya; datanya ada di basis data.

   Disimpan di Postgres, bukan di memori, karena MemoryStore bawaan hilang tiap
   kali server dimuat ulang — dan `tsx watch` memuat ulang tiap kali kode
   berubah, yang berarti kamu akan terlempar keluar setiap menyimpan berkas. */
import 'dotenv/config';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import pg from 'pg';
import { PRODUKSI } from './config.js';

const rahasia = process.env.SESSION_SECRET;
if (!rahasia || rahasia.startsWith('ganti-')) {
  throw new Error(
    'SESSION_SECRET belum diisi nilai acak. Buat dengan:\n' +
      '  node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"'
  );
}

const PgStore = connectPgSimple(session);

/* Kolam koneksi terpisah milik penyimpan sesi. connect-pg-simple bicara SQL
   langsung, bukan lewat Prisma, jadi ia butuh kolamnya sendiri. */
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  /* Koneksi menganggur dilepas sebelum sisi sana melepasnya lebih dulu.
     Paket gratis Neon menidurkan komputasinya setelah 5 menit menganggur, dan
     koneksi yang masih terbuka ke komputasi yang sudah tidur akan mati dengan
     ETIMEDOUT saat dipakai lagi. */
  idleTimeoutMillis: 30_000,
  keepAlive: true,
});

/* WAJIB ADA. Kalau tidak, satu koneksi menganggur yang diputus sisi sana akan
   MENJATUHKAN SELURUH PROSES.

   pg-pool memancarkan 'error' pada kolamnya ketika koneksi yang sedang
   menganggur gagal, dan peristiwa 'error' di Node yang tidak punya pendengar
   dilempar sebagai pengecualian yang tidak tertangkap. Ini bukan kemungkinan
   teoretis: server pengembangan di sini benar-benar mati begitu
   ("Unhandled 'error' event ... read ETIMEDOUT") setelah komputasi Neon tidur
   dan mesinnya ikut tidur.

   Kolamnya sendiri sudah tahu cara pulih — koneksi yang rusak dibuang dan
   permintaan berikutnya membuka yang baru. Yang perlu dilakukan di sini cuma
   mencatatnya dan TIDAK ikut mati. */
pool.on('error', (e) => {
  console.error('[sesi] koneksi menganggur terputus, kolam akan memulihkannya sendiri:', e.message);
});

export const sesi = session({
  store: new PgStore({ pool, tableName: 'session', createTableIfMissing: false }),
  secret: rahasia,
  name: 'nusabrew.sid',
  resave: false,
  /* Tidak menulis baris sesi untuk pengunjung yang cuma lewat — hanya yang
     benar-benar masuk yang tersimpan. */
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    /* 'lax' cukup: seluruh situs disajikan dari asal yang sama dengan API-nya,
       jadi tidak ada permintaan lintas situs yang perlu membawa cookie ini. */
    sameSite: 'lax',
    secure: PRODUKSI,
    maxAge: 30 * 24 * 60 * 60 * 1000,
  },
});

/* Menambahkan userId ke tipe sesi Express. */
declare module 'express-session' {
  interface SessionData {
    userId?: string;
  }
}
