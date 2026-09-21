/* SUDAH SELESAI TUGASNYA — disimpan sebagai catatan, bukan untuk dijalankan lagi.

   Skrip ini dipakai SEKALI, di Fase 2, untuk memindahkan katalog dari
   js/data.js ke prisma/seed-data.json. Sejak Fase 4, js/data.js tidak lagi
   memuat PRODUK, PETANI, atau ULASAN_AWAL sama sekali — larik-larik itu
   sekarang wadah kosong yang diisi /api/bootstrap. Menjalankan berkas ini
   sekarang akan gagal dengan "PRODUK is not defined", dan itu memang
   seharusnya: sumber katalog sekarang BASIS DATA.

   Kalau katalognya perlu diubah:
     * satu-dua produk   -> panel admin di /admin.html
     * seluruh isinya    -> sunting prisma/seed-data.json, lalu `npm run db:reset`

   Yang di bawah ditinggalkan apa adanya supaya jejak pemindahannya terbaca —
   termasuk alasan kenapa jalur gambar disimpan tanpa ?v=N.

   ---------------------------------------------------------------------------

   Catatan asli:

   Menyalin katalog dari js/data.js ke prisma/seed-data.json.
   Dijalankan sekali (dan lagi kalau katalog di data.js diubah):

       npx tsx prisma/extract-data.ts

   Kenapa lewat skrip, bukan disalin dengan tangan: 6 petani dan 20 produk
   dengan belasan field masing-masing terlalu banyak untuk disalin tanpa satu
   pun salah ketik, dan salah ketik di data katalog tidak akan terlihat sampai
   ada yang membuka halamannya.

   js/data.js adalah skrip peramban biasa — tidak ada module.exports di sana —
   jadi berkasnya dijalankan di dalam vm dengan satu baris tambahan di ujungnya
   yang menyodorkan larik-lariknya keluar. (Deklarasi `const` di puncak skrip
   masuk ke lingkup leksikal, bukan jadi properti globalThis, jadi tidak bisa
   dibaca langsung dari objek konteksnya.) */
throw new Error(
  'prisma/arsip/extract-data.ts sudah tidak berlaku: js/data.js tidak lagi memuat katalog. ' +
  'Sunting prisma/seed-data.json lalu jalankan `npm run db:reset`, atau pakai panel admin.'
);

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_JS = path.resolve(__dirname, '../../js/data.js');
const KELUARAN = path.resolve(__dirname, 'seed-data.json');

const sumber = fs.readFileSync(DATA_JS, 'utf8');

const konteks: Record<string, unknown> = {};
vm.createContext(konteks);
vm.runInContext(
  sumber +
    '\n;globalThis.__keluar = { PETANI, PRODUK, ULASAN_AWAL, PENGIRIMAN, PENGIRIMAN_BAKU, BATAS_BAYAR_MENIT };',
  konteks,
  { filename: 'data.js' }
);

const { PETANI, PRODUK, ULASAN_AWAL, PENGIRIMAN, PENGIRIMAN_BAKU, BATAS_BAYAR_MENIT } =
  (konteks as any).__keluar;

/* Jalur gambar disimpan TANPA ?v=N.

   Penanda versi itu urusan cache peramban, dan yang menaikkannya adalah
   bump-version.py — yang hanya menyunting berkas html dan js. Begitu jalur
   gambar pindah ke basis data, skrip itu tidak bisa lagi menjangkaunya, dan
   angka yang membeku di dalam baris tabel akan membuat foto yang ditimpa di
   tempat tidak pernah ikut berganti. Jadi yang disimpan jalur telanjangnya,
   dan API yang menempelkan ?v= saat menyajikannya. */
const bersihkan = (jalur: string) => jalur.replace(/\?v=\d+$/, '');

const data = {
  petani: PETANI.map((p: any) => ({ ...p, foto: bersihkan(p.foto) })),
  produk: PRODUK.map((p: any) => ({ ...p, gambar: bersihkan(p.gambar) })),
  ulasanAwal: ULASAN_AWAL,
  pengiriman: PENGIRIMAN,
  pengirimanBaku: PENGIRIMAN_BAKU,
  batasBayarMenit: BATAS_BAYAR_MENIT,
};

fs.writeFileSync(KELUARAN, JSON.stringify(data, null, 2) + '\n');

console.log(`Tersalin ke ${path.relative(process.cwd(), KELUARAN)}:`);
console.log(`  petani      ${data.petani.length}`);
console.log(`  produk      ${data.produk.length}`);
console.log(`  ulasan awal ${data.ulasanAwal.length}`);
console.log(`  pengiriman  ${data.pengiriman.length} (baku: ${data.pengirimanBaku})`);
console.log(`  batas bayar ${data.batasBayarMenit} menit`);

/* Pemeriksaan yang murah tapi menangkap kesalahan mahal. */
const idPetani = new Set(data.petani.map((p: any) => p.id));
const idProduk = new Set(data.produk.map((p: any) => p.id));
const masalah: string[] = [];

for (const p of data.produk) {
  if (!idPetani.has(p.petaniId)) masalah.push(`produk ${p.id}: petaniId "${p.petaniId}" tidak ada`);
  if (!Number.isInteger(p.harga)) masalah.push(`produk ${p.id}: harga bukan bilangan bulat`);
  if (/\?v=/.test(p.gambar)) masalah.push(`produk ${p.id}: ?v= masih menempel di jalur gambar`);
}
for (const u of data.ulasanAwal) {
  if (!idProduk.has(u.productId)) masalah.push(`ulasan ${u.id}: productId "${u.productId}" tidak ada`);
}
if (masalah.length) {
  console.error('\nMASALAH:\n  ' + masalah.join('\n  '));
  process.exit(1);
}
console.log('\nSemua rujukan petani dan produk cocok.');
