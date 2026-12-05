/* Konfigurasi Prisma CLI (db push, migrate, studio).
   Sejak Prisma 7, URL koneksi pindah ke sini dari schema.prisma.

   Yang dipakai di sini adalah DIRECT_URL — koneksi langsung, bukan pooler.
   Migrasi mengubah struktur tabel dan tidak bisa berjalan lewat pooler mode
   transaksi milik Neon/Supabase. Aplikasi yang sedang berjalan tetap memakai
   DATABASE_URL (pooled) lewat adapter di src/lib/prisma.ts. */
import 'dotenv/config';
import { defineConfig } from 'prisma/config';

/* Bukan env('DIRECT_URL'): itu melempar galat kalau variabelnya kosong, dan
   `prisma generate` (postinstall) ikut gagal padahal tidak butuh basis data —
   misalnya di build pratinjau Vercel yang sengaja tidak diberi kredensial. */
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env.DIRECT_URL ?? '' },
});
