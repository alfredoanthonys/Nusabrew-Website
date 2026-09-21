/* Katalog yang di-cache di memori server.

   Tiap halaman yang dibuka memanggil /api/bootstrap, dan katalognya —
   produk, petani, ulasan, opsi pengiriman — sama untuk semua orang dan hampir
   tidak pernah berubah. Menanyakannya ke Neon tiap kali berarti empat kueri
   lintas benua (~250 ms masing-masing, dan ~2,5 detik untuk yang pertama
   setelah komputasi tidur) hanya untuk mendapat jawaban yang identik.

   Karena itu jawabannya disimpan di memori. Panel admin memanggil lupakan()
   sesudah menyunting apa pun, jadi perubahan tetap langsung terlihat — TTL di
   bawah cuma jaring pengaman kalau ada yang menyunting lewat Prisma Studio. */
import { prisma } from './prisma.js';
import { kirimWire, petaniWire, produkWire, ulasanWire } from './serialize.js';

const TTL_MS = 5 * 60_000;

type Katalog = {
  produk: ReturnType<typeof produkWire>[];
  petani: ReturnType<typeof petaniWire>[];
  ulasan: ReturnType<typeof ulasanWire>[];
  pengiriman: ReturnType<typeof kirimWire>[];
};

let cache: { isi: Katalog; sampai: number } | null = null;
let sedangMuat: Promise<Katalog> | null = null;

async function muat(): Promise<Katalog> {
  const [produk, petani, ulasan, pengiriman] = await Promise.all([
    /* Produk yang ditarik dari katalog tidak ikut: barisnya tetap ada supaya
       riwayat pesanan lama terbaca, tapi tidak boleh muncul di halaman
       Belanja. */
    /* Urut menurut kolom `urutan`, bukan createdAt atau id.

       Ini bukan detail sepele: beranda menampilkan EMPAT petani pertama dan
       beberapa produk unggulan pertama, halaman produk mengambil beberapa
       "produk serupa" pertama, dan halaman keranjang beberapa rekomendasi
       pertama. Semuanya memotong dari depan, jadi urutannya menentukan apa
       yang dilihat orang.

       createdAt tidak bisa dipakai: seed menulis seluruh katalog dengan satu
       createMany, jadi ratusan baris berbagi stempel waktu yang sama dan
       Postgres bebas mengembalikannya dalam urutan apa pun — yang benar-benar
       terjadi, dan diam-diam mengganti empat petani di beranda. */
    prisma.product.findMany({
      where: { aktif: true },
      orderBy: [{ urutan: 'asc' }, { id: 'asc' }],
    }),
    prisma.farmer.findMany({
      include: { praktikDetail: true },
      orderBy: [{ urutan: 'asc' }, { id: 'asc' }],
    }),
    /* id sebagai pemutus seri: banyak ulasan berbagi tanggal yang sama, dan
       tanpa pemutus, urutannya bisa berbeda tiap kali cache-nya dibangun ulang —
       daftar ulasan di halaman produk lalu berganti susunan sendiri tanpa ada
       yang mengubah apa pun. */
    prisma.review.findMany({ orderBy: [{ tanggal: 'desc' }, { id: 'asc' }] }),
    prisma.shippingOption.findMany({ where: { aktif: true }, orderBy: { urutan: 'asc' } }),
  ]);

  return {
    produk: produk.map(produkWire),
    petani: petani.map(petaniWire),
    ulasan: ulasan.map(ulasanWire),
    pengiriman: pengiriman.map(kirimWire),
  };
}

export async function katalog(): Promise<Katalog> {
  if (cache && cache.sampai > Date.now()) return cache.isi;
  /* Tanpa penjaga ini, sepuluh permintaan yang datang bersamaan saat cache
     kosong akan menembak basis data sepuluh kali. */
  if (!sedangMuat) {
    sedangMuat = muat()
      .then((isi) => {
        cache = { isi, sampai: Date.now() + TTL_MS };
        return isi;
      })
      .finally(() => {
        sedangMuat = null;
      });
  }
  return sedangMuat;
}

/** Dipanggil sesudah katalog disunting, supaya perubahannya langsung tampil. */
export function lupakan() {
  cache = null;
}
