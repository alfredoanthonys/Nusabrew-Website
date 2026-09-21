/* Konfigurasi Prisma CLI (db push, migrate, studio).
   Sejak Prisma 7, URL koneksi pindah ke sini dari schema.prisma.

   Yang dipakai di sini adalah DIRECT_URL — koneksi langsung, bukan pooler.
   Migrasi mengubah struktur tabel dan tidak bisa berjalan lewat pooler mode
   transaksi milik Neon/Supabase. Aplikasi yang sedang berjalan tetap memakai
   DATABASE_URL (pooled) lewat adapter di src/lib/prisma.ts. */
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: env('DIRECT_URL') },
});
