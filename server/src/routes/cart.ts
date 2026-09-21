/* Keranjang belanja.

   Di versi localStorage keranjang dipegang satu kunci global, jadi keluar lalu
   masuk sebagai orang lain akan mewarisi keranjang orang sebelumnya. Di sini
   tiap baris menempel pada userId, dan seluruh rute di bawah menyaring dengan
   userId dari SESI — bukan dari apa pun yang dikirim klien.

   Semua rute menjawab dengan isi keranjang yang lengkap, bukan cuma baris yang
   berubah: klien menyimpan salinannya di memori untuk digambar secara sinkron,
   dan mengganti seluruh salinan itu jauh lebih sulit salah daripada menambalnya
   sepotong-sepotong. Keranjang paling banyak berisi belasan baris. */
import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { bungkus, galat } from '../lib/errors.js';
import { butuhMasuk } from '../middleware/auth.js';
import { keranjangWire } from '../lib/serialize.js';
import { fieldsDariZod, skemaKeranjangTambah, skemaKeranjangUbah } from '../lib/validate.js';

export const rutaKeranjang = Router();
rutaKeranjang.use(butuhMasuk);

async function isiKeranjang(userId: string) {
  const baris = await prisma.cartItem.findMany({
    where: { userId, produk: { aktif: true } },
    orderBy: { updatedAt: 'desc' },
  });
  return baris.map(keranjangWire);
}

const kirim = async (res: any, userId: string) => res.json({ keranjang: await isiKeranjang(userId) });

rutaKeranjang.get(
  '/',
  bungkus(async (req, res) => kirim(res, req.user!.id))
);

/* Menambah produk. Yang sudah ada dinaikkan qty-nya, bukan jadi baris kedua —
   dijamin indeks unik (userId, productId), bukan cuma oleh kode ini. */
rutaKeranjang.post(
  '/',
  bungkus(async (req, res) => {
    const hasil = skemaKeranjangTambah.safeParse(req.body);
    if (!hasil.success) throw galat(422, 'Permintaan tidak dikenali.', fieldsDariZod(hasil.error));
    const { productId, qty } = hasil.data;
    const userId = req.user!.id;

    const produk = await prisma.product.findFirst({ where: { id: productId, aktif: true } });
    if (!produk) throw galat(404, 'Produk ini sudah tidak tersedia.');

    const lama = await prisma.cartItem.findUnique({
      where: { userId_productId: { userId, productId } },
    });

    /* Stok adalah batas kerasnya. Melewatinya tidak ditolak mentah-mentah:
       jumlahnya dipotong ke stok yang tersisa dan pembeli diberi tahu — sama
       persis dengan yang dilakukan Cart.add() dulu. */
    const diminta = (lama?.qty ?? 0) + qty;
    const akhir = Math.min(diminta, produk.stok);

    if (produk.stok <= 0) throw galat(409, `Stok ${produk.nama} sedang habis.`);

    await prisma.cartItem.upsert({
      where: { userId_productId: { userId, productId } },
      create: { userId, productId, qty: akhir, pilih: true },
      update: { qty: akhir, pilih: true },
    });

    res.status(201).json({
      keranjang: await isiKeranjang(userId),
      /* Dipakai klien untuk memilih pesan yang tampil: dipotong stok itu bukan
         kegagalan, tapi juga bukan keberhasilan yang diam-diam. */
      dipotong: akhir < diminta,
      stok: produk.stok,
    });
  })
);

rutaKeranjang.patch(
  '/:productId',
  bungkus(async (req, res) => {
    const hasil = skemaKeranjangUbah.safeParse(req.body);
    if (!hasil.success) throw galat(422, 'Permintaan tidak dikenali.', fieldsDariZod(hasil.error));
    const userId = req.user!.id;
    const productId = req.params.productId!;

    const baris = await prisma.cartItem.findUnique({
      where: { userId_productId: { userId, productId } },
      include: { produk: true },
    });
    if (!baris) throw galat(404, 'Barang ini tidak ada di keranjangmu.');

    const data: { qty?: number; pilih?: boolean } = {};
    if (hasil.data.qty !== undefined) {
      data.qty = Math.max(1, Math.min(baris.produk.stok, hasil.data.qty));
    }
    if (hasil.data.pilih !== undefined) data.pilih = hasil.data.pilih;

    await prisma.cartItem.update({ where: { id: baris.id }, data });
    await kirim(res, userId);
  })
);

/* Centang "pilih semua" di halaman keranjang. */
rutaKeranjang.post(
  '/pilih',
  bungkus(async (req, res) => {
    const pilih = req.body?.pilih === true;
    await prisma.cartItem.updateMany({ where: { userId: req.user!.id }, data: { pilih } });
    await kirim(res, req.user!.id);
  })
);

rutaKeranjang.delete(
  '/:productId',
  bungkus(async (req, res) => {
    const userId = req.user!.id;
    /* deleteMany, bukan delete: menghapus baris yang sudah tidak ada bukan
       kesalahan yang perlu dilaporkan — hasil akhirnya sudah seperti yang
       diminta. */
    await prisma.cartItem.deleteMany({ where: { userId, productId: req.params.productId! } });
    await kirim(res, userId);
  })
);

rutaKeranjang.delete(
  '/',
  bungkus(async (req, res) => {
    await prisma.cartItem.deleteMany({ where: { userId: req.user!.id } });
    await kirim(res, req.user!.id);
  })
);
