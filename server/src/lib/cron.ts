/* Tugas terjadwal.

   Dua hal yang harus terjadi walau tidak ada satu pun peramban yang terbuka:

   1. Pesanan yang lewat tenggat bayar dibatalkan. Versi localStorage baru
      menegakkan tenggatnya saat kebetulan ada halaman yang MEMBACA pesanan itu,
      jadi pesanan basi tetap berstatus "belum bayar" sampai pemiliknya
      membukanya sendiri.

   2. Pesanan yang lama tertahan di 'dikemas' maju ke 'dikirim'. Ini jaring
      pengaman untuk lubang yang paling merepotkan di versi lama: tidak ada
      satu baris pun yang pernah menulis 'dikirim', jadi pesanan mentok di
      "Dikemas" dan tab Dikirim, tombol "Pesanan Diterima", status selesai,
      pengembalian, serta seluruh fitur ulasan tidak pernah bisa dijangkau.
      Yang sehari-hari menekan tombolnya tetap admin; tugas ini cuma memastikan
      demo tidak pernah buntu kalau tidak ada yang menekannya.

   Keduanya satu UPDATE ... WHERE yang menyaring statusnya sendiri, jadi aman
   dijalankan berulang dan aman berjalan bersamaan dengan permintaan pembeli. */
import cron from 'node-cron';
import { prisma } from './prisma.js';
import { rapikanPesanan } from './pesanan.js';
import { JAM_KEMAS_KE_KIRIM } from './config.js';

async function majukanKemas(): Promise<number> {
  const batas = new Date(Date.now() - JAM_KEMAS_KE_KIRIM * 3_600_000);
  const { count } = await prisma.order.updateMany({
    where: { status: 'DIKEMAS', updatedAt: { lt: batas } },
    data: { status: 'DIKIRIM' },
  });
  return count;
}

async function sekaliJalan(label: string) {
  try {
    const [batal, kirim] = await Promise.all([rapikanPesanan(true), majukanKemas()]);
    if (batal || kirim) {
      console.log(`[jadwal:${label}] ${batal} pesanan dibatalkan, ${kirim} pesanan ditandai dikirim`);
    }
  } catch (e) {
    /* Basis data yang sedang tidak bisa dihubungi bukan alasan untuk
       menjatuhkan proses — jadwal berikutnya akan mencoba lagi. */
    console.error('[jadwal] gagal:', e instanceof Error ? e.message : e);
  }
}

/* Untuk lingkungan tanpa proses yang terus menyala (Vercel): dipanggil di awal
   permintaan, tapi paling sering sekali semenit per instance. Tidak pernah
   melempar — sekaliJalan() menelan galatnya sendiri. */
let terakhirJalan = 0;
export async function tugasBerkala(): Promise<void> {
  if (Date.now() - terakhirJalan < 60_000) return;
  terakhirJalan = Date.now();
  await sekaliJalan('permintaan');
}

export function mulaiJadwal() {
  /* Tiap menit: tenggat bayarnya cuma 10 menit, jadi menjalankannya per jam
     akan membuat hitungan mundur di layar habis jauh sebelum statusnya
     benar-benar berubah. */
  cron.schedule('* * * * *', () => sekaliJalan('menit'));

  /* Sekali saat server menyala, supaya keadaan langsung benar sesudah restart
     — termasuk sesudah tidur panjang di paket gratis Neon. */
  sekaliJalan('mulai');
}
