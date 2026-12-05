/* Aturan bisnis yang harus sama di server dan di peramban.

   Sebelum ini angkanya hidup di dua tempat: ONGKIR_GRATIS di js/cart.js dan
   sekali lagi di prisma/seed.ts, dengan komentar "harus sama dengan" sebagai
   satu-satunya penjaga. Sekarang nilainya cuma ada di sini dan dikirim ke
   klien lewat /api/bootstrap, jadi keduanya tidak bisa lagi berbeda diam-diam. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const AKAR_SITUS = path.resolve(__dirname, '../../..');

/* Di Vercel server berjalan sebagai fungsi tanpa server: tidak ada proses yang
   terus menyala (jadi tidak ada app.listen dan node-cron), disknya hanya-baca,
   dan berkas situs disajikan CDN dari server/public — bukan oleh Express. */
export const DI_VERCEL = Boolean(process.env.VERCEL);

/* Vercel tidak selalu mengisi NODE_ENV saat fungsi berjalan, jadi keberadaan
   VERCEL juga dihitung produksi: cookie secure dan trust proxy wajib di sana. */
export const PRODUKSI = process.env.NODE_ENV === 'production' || DI_VERCEL;

/** Belanja di atas angka ini bebas ongkir, berapa pun jumlah kirimannya. */
export const ONGKIR_GRATIS = 250_000;

/** Tenggat bayar QRIS dan transfer bank, dalam menit. */
export const BATAS_BAYAR_MENIT = 10;

/** Opsi pengiriman yang terpilih kalau pembeli tidak memilih sendiri. */
export const PENGIRIMAN_BAKU = 'reguler';

/** Metode yang menunggu pembayaran; sisanya langsung masuk antrean kemas. */
export const MENUNGGU_BAYAR = ['qris', 'transfer-bank'] as const;

/* Umur pesanan 'dikemas' sebelum tugas terjadwal memajukannya ke 'dikirim'.
   Di dunia nyata yang menekan tombolnya petugas gudang; di sini ada panel admin
   untuk itu, dan tugas terjadwal ini jaring pengamannya supaya demo tidak
   pernah mentok di 'dikemas' — lubang yang membuat seluruh fitur ulasan tidak
   terjangkau di versi localStorage. */
export const JAM_KEMAS_KE_KIRIM = 24;

/* --- Versi aset ------------------------------------------------------------
   bump-version.py menempelkan ?v=N ke jalur gambar di *.html dan js/*.js. Jalur
   yang tersimpan di basis data di luar jangkauannya, jadi versinya ditempelkan
   di sini saat disajikan — angkanya dibaca dari berkas yang sama yang dipakai
   skrip itu. */
function bacaVersi(): string {
  /* Di Vercel .assetver tidak ikut ke dalam fungsi; skrip deploy mengirim
     angkanya lewat variabel lingkungan. */
  if (process.env.VERSI_ASET) return process.env.VERSI_ASET.trim();
  /* Build dari Git menyalinnya ke dist/.assetver (lihat deploy-vercel.mjs). */
  for (const berkas of [path.join(__dirname, '../.assetver'), path.join(AKAR_SITUS, '.assetver')]) {
    try {
      return fs.readFileSync(berkas, 'utf8').trim();
    } catch {
      /* coba berikutnya */
    }
  }
  return '';
}

const VERSI = bacaVersi();

/** 'assets/produk/kopi-gayo.jpg' -> 'assets/produk/kopi-gayo.jpg?v=239' */
export function berversi(jalur: string | null | undefined): string {
  if (!jalur) return '';
  if (!VERSI || !jalur.startsWith('assets/')) return jalur;
  return jalur.includes('?') ? jalur : `${jalur}?v=${VERSI}`;
}
