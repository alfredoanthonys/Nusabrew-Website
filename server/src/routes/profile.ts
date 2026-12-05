/* Menyunting profil sendiri.

   Halaman profil menyunting satu field per dialog, jadi rutenya menerima
   sebagian field dan hanya menulis yang dikirim. Yang TIDAK bisa disunting di
   sini: role dan passwordHash — keduanya tidak ada di skema masukannya sama
   sekali, jadi tidak ada jalan bagi pembeli untuk mengangkat dirinya jadi
   admin lewat rute ini. */
import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { bungkus, galat } from '../lib/errors.js';
import { butuhMasuk } from '../middleware/auth.js';
import { userWire, WIRE_KE_KELAMIN } from '../lib/serialize.js';
import { fieldsDariZod, skemaProfil } from '../lib/validate.js';
import { hapusFoto, MAKS_BYTE, simpanFoto, unggahFoto } from '../lib/unggah.js';

export const rutaProfil = Router();
rutaProfil.use(butuhMasuk);

rutaProfil.patch(
  '/',
  bungkus(async (req, res) => {
    const hasil = skemaProfil.safeParse(req.body);
    if (!hasil.success) {
      throw galat(422, 'Isiannya belum benar.', fieldsDariZod(hasil.error));
    }
    const d = hasil.data;
    const user = req.user!;

    /* Email adalah identitas masuk, jadi bentroknya harus dilaporkan di bawah
       isian email — bukan sebagai galat basis data yang tak terbaca. */
    if (d.email && d.email !== user.email) {
      const dipakai = await prisma.user.findUnique({ where: { email: d.email } });
      if (dipakai) {
        throw galat(409, 'Email ini sudah dipakai akun lain.', {
          nilai: 'Email ini sudah dipakai akun lain.',
        });
      }
    }

    const baru = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(d.nama !== undefined ? { nama: d.nama } : {}),
        ...(d.email !== undefined ? { email: d.email } : {}),
        ...(d.telepon !== undefined ? { telepon: d.telepon } : {}),
        ...(d.lahir !== undefined ? { lahir: new Date(d.lahir) } : {}),
        ...(d.kelamin !== undefined ? { kelamin: WIRE_KE_KELAMIN[d.kelamin]! } : {}),
      },
    });
    res.json({ user: userWire(baru) });
  })
);

/* Unggahan foto. Berkasnya disimpan lebih dulu, baru profilnya diarahkan ke
   sana — jadi kalau langkah kedua gagal, yang pertama ikut dibuang supaya
   tidak ada foto yatim di basis data. */
rutaProfil.post('/foto', (req, res, next) => {
  unggahFoto.single('foto')(req, res, async (e: unknown) => {
    if (e) {
      const pesan =
        e instanceof Error && e.message.includes('File too large')
          ? `Fotonya lebih dari ${Math.round(MAKS_BYTE / 1024 / 1024)} MB. Perkecil dulu, ya.`
          : e instanceof Error
            ? e.message
            : 'Fotonya gagal diunggah.';
      return next(galat(422, pesan));
    }
    if (!req.file) return next(galat(422, 'Tidak ada berkas foto yang terkirim.'));

    let jalur: string | null = null;
    try {
      jalur = await simpanFoto(req.file);
      const lama = req.user!.fotoUrl;
      const baru = await prisma.user.update({
        where: { id: req.user!.id },
        data: { fotoUrl: jalur },
      });
      hapusFoto(lama);
      res.json({ user: userWire(baru) });
    } catch (err) {
      hapusFoto(jalur);
      next(err);
    }
  });
});
