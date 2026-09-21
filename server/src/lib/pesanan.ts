/* Aturan pesanan yang dipakai lebih dari satu rute.

   Yang penting di berkas ini: NOMOR PESANAN dan TENGGAT BAYAR. Keduanya dulu
   dihitung di peramban — nomornya dari `max + 1` atas pesanan milik pembeli itu
   sendiri (dua pembeli serentak dapat nomor yang sama), dan tenggatnya baru
   ditegakkan saat kebetulan ada halaman yang membacanya (pesanan basi tetap
   "belum bayar" sampai pemiliknya membuka riwayatnya). Sekarang keduanya
   urusan server. */
import type { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from './prisma.js';
import { lupakan } from './katalog.js';

type Tx = Prisma.TransactionClient | PrismaClient;

/**
 * Nomor pesanan berikutnya, mis. 'NB-10241'.
 *
 * Satu UPDATE ... RETURNING: Postgres mengunci barisnya selama pernyataan itu,
 * jadi dua checkout yang tiba bersamaan mengantre dan tidak mungkin mendapat
 * nomor yang sama. Harus dipanggil di dalam transaksi pembuatan pesanan supaya
 * nomor yang sudah diambil tidak hangus kalau pesanannya batal dibuat.
 */
export async function nomorPesanan(tx: Tx): Promise<string> {
  const baris = await tx.$queryRaw<{ value: number }[]>`
    UPDATE counters SET value = value + 1 WHERE name = 'order' RETURNING value
  `;
  const nilai = baris[0]?.value;
  if (nilai === undefined) {
    throw new Error("Penghitung nomor pesanan 'order' tidak ada di tabel counters.");
  }
  return `NB-${nilai}`;
}

/* Kapan sapuan tenggat bayar terakhir dijalankan.

   Tanpa ini, SETIAP permintaan yang menampilkan pesanan menjalankan satu
   UPDATE lebih dulu — /api/bootstrap di tiap halaman yang dibuka, ditambah dua
   rute admin. Basis datanya di Ohio, jadi satu UPDATE itu ~250 ms yang
   ditambahkan ke tiap muat halaman untuk pekerjaan yang hampir selalu tidak
   mengubah apa pun.

   Tugas terjadwal di lib/cron.ts sudah menyapu tiap menit, jadi yang di sini
   cuma penyempurna: menutup celah antara detik ke-0 dan sapuan berikutnya. */
let sapuTerakhir = 0;
const JEDA_SAPU_MS = 15_000;

/**
 * Membatalkan pesanan yang lewat tenggat bayar, DAN mengembalikan stoknya.
 *
 * Bagian kedua itu dulu tidak ada, dan akibatnya tidak kelihatan sampai
 * dihitung: checkout mengurangi `stok` dan menaikkan `terjual` saat pesanan
 * dibuat, pembatalan oleh pembeli maupun admin mengembalikan keduanya — tapi
 * pembatalan otomatis karena tenggat habis TIDAK. Setiap pesanan yang
 * ditinggalkan tanpa dibayar karena itu menelan stoknya secara permanen, dan
 * katalog menyusut sendiri tanpa satu pun barang benar-benar terjual.
 *
 * Dipanggil di awal /api/bootstrap (untuk pembeli yang sedang membuka situs)
 * dan oleh tugas terjadwal (untuk semua orang, termasuk yang sedang tidak
 * membuka situs).
 *
 * Aman dijalankan bersamaan: pembatalan tiap pesanan dikunci oleh UPDATE yang
 * menyaring `status: BELUM_BAYAR` sendiri, jadi kalau dua sapuan berebut
 * pesanan yang sama, hanya satu yang berhasil — dan stoknya hanya dikembalikan
 * satu kali.
 *
 * @param paksa lewati jeda di atas; dipakai tugas terjadwal, yang memang
 *   pekerjaannya menjalankan ini.
 * @returns jumlah pesanan yang dibatalkan
 */
export async function rapikanPesanan(paksa = false): Promise<number> {
  if (!paksa && Date.now() - sapuTerakhir < JEDA_SAPU_MS) return 0;
  sapuTerakhir = Date.now();

  const basi = await prisma.order.findMany({
    where: { status: 'BELUM_BAYAR', batasBayar: { lt: new Date() } },
    include: { items: true },
  });
  if (!basi.length) return 0;

  let jumlah = 0;
  for (const o of basi) {
    await prisma.$transaction(async (tx) => {
      /* Saringan status di sini yang jadi kuncinya: kalau pesanan ini sudah
         dibayar atau sudah dibatalkan sejak dibaca di atas, count-nya nol dan
         stoknya tidak jadi disentuh. */
      const { count } = await tx.order.updateMany({
        where: { id: o.id, status: 'BELUM_BAYAR' },
        data: {
          status: 'DIBATALKAN',
          alasanBatal: 'Batas waktu pembayaran habis.',
          batasBayar: null,
        },
      });
      if (!count) return;

      for (const i of o.items) {
        if (!i.productId) continue;
        await tx.product.update({
          where: { id: i.productId },
          data: { stok: { increment: i.qty }, terjual: { decrement: i.qty } },
        });
      }
      jumlah++;
    });
  }

  /* Stok berubah, jadi katalog yang di-cache sudah basi. */
  if (jumlah) lupakan();
  return jumlah;
}
