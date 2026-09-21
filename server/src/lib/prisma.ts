/* Satu klien Prisma untuk seluruh aplikasi.

   Sejak Prisma 7 klien menyambung lewat driver adapter, bukan lewat URL di
   schema.prisma. Yang dipakai di sini DATABASE_URL — koneksi pooled, yang
   memang dirancang untuk banyak koneksi pendek dari aplikasi yang berjalan.
   Prisma CLI memakai DIRECT_URL lewat prisma.config.ts untuk migrasi. */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error(
    'DATABASE_URL belum diisi. Salin server/.env.example jadi server/.env, ' +
    'lalu tempel connection string dari dashboard Neon.'
  );
}

/* Kolamnya dibuat sendiri, bukan diserahkan ke adapter, supaya bisa dipasangi
   pendengar 'error'.

   Tanpa pendengar itu, satu koneksi MENGANGGUR yang diputus sisi sana akan
   menjatuhkan seluruh proses: pg-pool memancarkan 'error' pada kolamnya, dan
   peristiwa 'error' tanpa pendengar dilempar Node sebagai pengecualian yang
   tidak tertangkap. Itu bukan kemungkinan teoretis di sini — paket gratis Neon
   menidurkan komputasinya setelah 5 menit menganggur, dan koneksi yang masih
   terbuka ke komputasi yang tidur mati dengan ETIMEDOUT.

   Kolamnya sudah tahu cara pulih sendiri: koneksi rusak dibuang, permintaan
   berikutnya membuka yang baru. Yang perlu dilakukan cuma mencatat dan tidak
   ikut mati. */
const pool = new pg.Pool({
  connectionString,
  idleTimeoutMillis: 30_000,
  keepAlive: true,
});

pool.on('error', (e) => {
  console.error('[db] koneksi menganggur terputus, kolam akan memulihkannya sendiri:', e.message);
});

const adapter = new PrismaPg(pool);

/* Di mode dev, tsx watch memuat ulang berkas ini tiap kali kode berubah. Tanpa
   disimpan di globalThis, tiap muat ulang membuka kolam koneksi baru sampai
   basis datanya menolak koneksi berikutnya. */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
