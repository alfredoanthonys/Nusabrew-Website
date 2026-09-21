/* Satu permintaan yang mengisi seluruh keadaan awal halaman.

   Sebelum ini katalog ditulis tangan di js/data.js dan keadaan pengguna
   disimpan di localStorage, jadi tiap modul halaman bisa membacanya langsung —
   sinkron, di tengah perulangan render. Kalau tiap pembacaan itu sekarang jadi
   permintaan jaringan sendiri-sendiri, seluruh jalur gambar harus ditulis
   ulang jadi async.

   Karena itu semuanya diambil sekaligus di awal halaman dan ditaruh di cache
   di memori peramban. Pembacanya tetap sinkron persis seperti dulu; yang
   berubah cuma dari mana isinya datang. */
import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { bungkus } from '../lib/errors.js';
import { katalog } from '../lib/katalog.js';
import { alamatWire, keranjangWire, pesananWire, userWire } from '../lib/serialize.js';
import { BATAS_BAYAR_MENIT, ONGKIR_GRATIS, PENGIRIMAN_BAKU } from '../lib/config.js';
import { rapikanPesanan } from '../lib/pesanan.js';

export const rutaBootstrap = Router();

rutaBootstrap.get(
  '/',
  bungkus(async (req, res) => {
    const user = req.user ?? null;

    /* Tamu tidak punya keranjang, alamat, atau pesanan — tiga kueri yang tidak
       perlu dijalankan sama sekali untuk pengunjung yang cuma melihat-lihat. */
    if (!user) {
      res.json({
        ...(await katalog()),
        user: null,
        keranjang: [],
        alamat: [],
        pesanan: [],
        konfigurasi: konfigurasi(),
      });
      return;
    }

    /* Pesanan yang lewat tenggat bayar dibatalkan lebih dulu, jadi yang
       terkirim ke klien sudah status yang benar. */
    await rapikanPesanan();

    const [isiKatalog, keranjang, alamat, pesanan] = await Promise.all([
      katalog(),
      prisma.cartItem.findMany({
        where: { userId: user.id, produk: { aktif: true } },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.address.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'asc' } }),
      prisma.order.findMany({
        where: { userId: user.id },
        include: { items: { orderBy: { id: 'asc' } } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    res.json({
      ...isiKatalog,
      user: userWire(user),
      keranjang: keranjang.map(keranjangWire),
      alamat: alamat.map(alamatWire),
      pesanan: pesanan.map(pesananWire),
      konfigurasi: konfigurasi(),
    });
  })
);

/* Aturan yang dulu jadi konstanta di js/data.js dan js/cart.js. Dikirim dari
   server supaya angka yang dipakai menghitung di layar tidak bisa berbeda dari
   angka yang dipakai menagih. */
function konfigurasi() {
  return {
    ongkirGratis: ONGKIR_GRATIS,
    batasBayarMenit: BATAS_BAYAR_MENIT,
    pengirimanBaku: PENGIRIMAN_BAKU,
  };
}
