/* Ulasan produk.

   Kelayakan menulis ulasan diperiksa di sini, bukan cuma disembunyikan di
   antarmuka: pesanannya harus milik yang meminta, statusnya harus 'selesai',
   produknya harus benar-benar ada di pesanan itu, dan belum pernah diulas.
   Yang terakhir dijamin indeks unik (orderId, productId) — jadi dua permintaan
   yang tiba bersamaan tidak bisa lolos berdua. */
import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { bungkus, galat } from '../lib/errors.js';
import { butuhMasuk } from '../middleware/auth.js';
import { ulasanWire } from '../lib/serialize.js';
import { fieldsDariZod, skemaUlasan } from '../lib/validate.js';
import { lupakan } from '../lib/katalog.js';

export const rutaUlasan = Router();

/* Membaca ulasan satu produk tidak butuh sesi — halaman produk terbuka untuk
   siapa saja. Hanya menulis yang dijaga. */
rutaUlasan.get(
  '/',
  bungkus(async (req, res) => {
    const productId = String(req.query.produk || '');
    const list = await prisma.review.findMany({
      where: productId ? { productId } : {},
      orderBy: { tanggal: 'desc' },
    });
    res.json({ ulasan: list.map(ulasanWire) });
  })
);

rutaUlasan.post(
  '/',
  butuhMasuk,
  bungkus(async (req, res) => {
    const hasil = skemaUlasan.safeParse(req.body);
    if (!hasil.success) {
      throw galat(422, 'Masih ada isian yang perlu dilengkapi.', fieldsDariZod(hasil.error));
    }
    const { orderId, productId, nama, rating, teks } = hasil.data;
    const userId = req.user!.id;

    const pesanan = await prisma.order.findFirst({
      where: { id: orderId, userId },
      include: { items: true },
    });
    if (!pesanan) throw galat(404, 'Pesanan yang ingin kamu ulas tidak ditemukan.');
    if (pesanan.status !== 'SELESAI') {
      throw galat(409, 'Kamu bisa menulis ulasan setelah pesanan ini berstatus selesai.');
    }
    if (!pesanan.items.some((i) => i.productId === productId)) {
      throw galat(404, 'Produk itu tidak ada di dalam pesanan ini.');
    }

    try {
      const ulasan = await prisma.review.create({
        data: { productId, orderId, userId, nama, rating, teks, tanggal: new Date() },
      });
      /* Rata-rata rating ikut berubah, dan kartu produk menampilkannya. */
      lupakan();
      res.status(201).json({ ulasan: ulasanWire(ulasan) });
    } catch (e) {
      /* P2002 = indeks unik (orderId, productId) menolak. Bukan galat server:
         produk itu memang sudah diulas dalam pesanan ini. */
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw galat(409, 'Kamu sudah mengulas produk ini di pesanan tersebut.');
      }
      throw e;
    }
  })
);
