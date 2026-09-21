/* Buku alamat pengiriman.

   Satu aturan yang dijaga di sini dan tidak bisa dijaga basis data: TEPAT SATU
   alamat per pengguna berstatus utama. Postgres butuh partial unique index
   untuk memaksakan itu dan Prisma belum bisa menuliskannya, jadi aturannya
   ditegakkan di dalam transaksi — sama seperti Alamat.update() versi lama, tapi
   sekarang tidak bisa dilewati dengan menyunting localStorage. */
import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { bungkus, galat } from '../lib/errors.js';
import { butuhMasuk } from '../middleware/auth.js';
import { alamatWire } from '../lib/serialize.js';
import { fieldsDariZod, skemaAlamat } from '../lib/validate.js';

export const rutaAlamat = Router();
rutaAlamat.use(butuhMasuk);

async function daftar(userId: string) {
  const list = await prisma.address.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } });
  return list.map(alamatWire);
}

rutaAlamat.get(
  '/',
  bungkus(async (req, res) => res.json({ alamat: await daftar(req.user!.id) }))
);

rutaAlamat.post(
  '/',
  bungkus(async (req, res) => {
    const hasil = skemaAlamat.safeParse(req.body);
    if (!hasil.success) {
      throw galat(422, 'Masih ada isian yang perlu diperbaiki.', fieldsDariZod(hasil.error));
    }
    const userId = req.user!.id;
    const d = hasil.data;

    await prisma.$transaction(async (tx) => {
      const jumlah = await tx.address.count({ where: { userId } });
      /* Alamat pertama selalu jadi utama, apa pun centangnya: tanpa itu tidak
         ada yang terpilih saat checkout dibuka. */
      const utama = jumlah === 0 || d.utama;
      if (utama) await tx.address.updateMany({ where: { userId }, data: { utama: false } });
      await tx.address.create({ data: { ...d, userId, utama } });
    });

    res.status(201).json({ alamat: await daftar(userId) });
  })
);

rutaAlamat.patch(
  '/:id',
  bungkus(async (req, res) => {
    const hasil = skemaAlamat.safeParse(req.body);
    if (!hasil.success) {
      throw galat(422, 'Masih ada isian yang perlu diperbaiki.', fieldsDariZod(hasil.error));
    }
    const userId = req.user!.id;
    const id = req.params.id!;
    const d = hasil.data;

    /* Kepemilikan diperiksa dengan userId dari sesi. Tanpa ini, siapa pun yang
       menebak sebuah id alamat bisa menulis ulang alamat orang lain. */
    const punya = await prisma.address.findFirst({ where: { id, userId } });
    if (!punya) throw galat(404, 'Alamat ini tidak ada di buku alamatmu.');

    await prisma.$transaction(async (tx) => {
      if (d.utama) {
        await tx.address.updateMany({ where: { userId, NOT: { id } }, data: { utama: false } });
      }
      await tx.address.update({ where: { id }, data: d });

      /* Kalau centang utama justru dilepas, statusnya tidak boleh hilang begitu
         saja — alamat tertua yang mengambil alih. */
      if (!d.utama) {
        const adaUtama = await tx.address.findFirst({ where: { userId, utama: true } });
        if (!adaUtama) {
          const pertama = await tx.address.findFirst({
            where: { userId },
            orderBy: { createdAt: 'asc' },
          });
          if (pertama) await tx.address.update({ where: { id: pertama.id }, data: { utama: true } });
        }
      }
    });

    res.json({ alamat: await daftar(userId) });
  })
);

rutaAlamat.post(
  '/:id/utama',
  bungkus(async (req, res) => {
    const userId = req.user!.id;
    const id = req.params.id!;
    const punya = await prisma.address.findFirst({ where: { id, userId } });
    if (!punya) throw galat(404, 'Alamat ini tidak ada di buku alamatmu.');

    await prisma.$transaction([
      prisma.address.updateMany({ where: { userId }, data: { utama: false } }),
      prisma.address.update({ where: { id }, data: { utama: true } }),
    ]);
    res.json({ alamat: await daftar(userId) });
  })
);

rutaAlamat.delete(
  '/:id',
  bungkus(async (req, res) => {
    const userId = req.user!.id;
    const id = req.params.id!;
    const punya = await prisma.address.findFirst({ where: { id, userId } });
    if (!punya) throw galat(404, 'Alamat ini tidak ada di buku alamatmu.');

    await prisma.$transaction(async (tx) => {
      await tx.address.delete({ where: { id } });
      if (punya.utama) {
        const pengganti = await tx.address.findFirst({
          where: { userId },
          orderBy: { createdAt: 'asc' },
        });
        if (pengganti) await tx.address.update({ where: { id: pengganti.id }, data: { utama: true } });
      }
    });

    res.json({ alamat: await daftar(userId) });
  })
);
