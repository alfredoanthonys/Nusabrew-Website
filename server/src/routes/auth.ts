/* Daftar, masuk, keluar, dan "siapa saya".

   Menggantikan simulasi di js/auth.js, yang menerima kata sandi apa pun dan
   menurunkan nama dari bagian depan alamat email. */
import { Router } from 'express';
import { hash, verify } from '@node-rs/argon2';
import { prisma } from '../lib/prisma.js';
import { bungkus, galat } from '../lib/errors.js';
import { fieldsDariZod, skemaDaftar, skemaMasuk } from '../lib/validate.js';
import { userWire } from '../lib/serialize.js';
import { butuhMasuk } from '../middleware/auth.js';

export const rutaAuth = Router();

/* Menyimpan userId ke sesi lalu menunggu sampai benar-benar tersimpan.

   session.save() dipanggil eksplisit karena tanggapan ini menyertakan data
   pengguna: tanpa menunggu, peramban bisa mengirim permintaan berikutnya
   sebelum baris sesinya selesai ditulis, dan permintaan itu akan dianggap
   datang dari tamu. */
function simpanSesi(req: any, userId: string) {
  return new Promise<void>((resolve, reject) => {
    req.session.regenerate((e1: unknown) => {
      if (e1) return reject(e1);
      req.session.userId = userId;
      req.session.save((e2: unknown) => (e2 ? reject(e2) : resolve()));
    });
  });
}

rutaAuth.post(
  '/register',
  bungkus(async (req, res) => {
    const hasil = skemaDaftar.safeParse(req.body);
    if (!hasil.success) {
      throw galat(422, 'Masih ada isian yang perlu diperbaiki.', fieldsDariZod(hasil.error));
    }
    const { nama, email, telepon, sandi } = hasil.data;

    const sudahAda = await prisma.user.findUnique({ where: { email } });
    if (sudahAda) {
      throw galat(409, 'Email ini sudah terdaftar.', {
        email: 'Email ini sudah terdaftar. Coba masuk saja.',
      });
    }

    const user = await prisma.user.create({
      data: { nama, email, telepon, passwordHash: await hash(sandi) },
    });

    await simpanSesi(req, user.id);
    res.status(201).json({ user: userWire(user) });
  })
);

rutaAuth.post(
  '/login',
  bungkus(async (req, res) => {
    const hasil = skemaMasuk.safeParse(req.body);
    if (!hasil.success) {
      throw galat(422, 'Periksa kembali email dan kata sandimu.', fieldsDariZod(hasil.error));
    }
    const { email, sandi } = hasil.data;

    const user = await prisma.user.findUnique({ where: { email } });

    /* Email tidak dikenal dan kata sandi salah dijawab dengan kalimat yang
       sama. Membedakan keduanya memberi tahu orang asing alamat mana yang
       punya akun di sini.

       Hash tiruan tetap diverifikasi saat emailnya tidak ada, supaya lamanya
       jawaban tidak ikut membocorkan hal yang sama. */
    const gagal = galat(401, 'Email atau kata sandi salah.');
    if (!user) {
      await verify(HASH_TIRUAN, sandi).catch(() => false);
      throw gagal;
    }
    const cocok = await verify(user.passwordHash, sandi).catch(() => false);
    if (!cocok) throw gagal;

    await simpanSesi(req, user.id);
    res.json({ user: userWire(user) });
  })
);

rutaAuth.post('/logout', (req, res, next) => {
  req.session.destroy((e) => {
    if (e) return next(e);
    res.clearCookie('nusabrew.sid');
    res.json({ ok: true });
  });
});

/** Dipakai klien untuk mencocokkan tampilannya dengan sesi yang benar-benar ada. */
rutaAuth.get('/me', (req, res) => {
  res.json({ user: req.user ? userWire(req.user) : null });
});

rutaAuth.get(
  '/profil',
  butuhMasuk,
  bungkus(async (req, res) => {
    res.json({ user: userWire(req.user!) });
  })
);

/* Hash argon2 dari kata sandi acak — tidak pernah cocok dengan apa pun, hanya
   dipakai supaya cabang "email tidak ditemukan" memakan waktu yang sama dengan
   cabang "kata sandi salah". */
const HASH_TIRUAN =
  '$argon2id$v=19$m=19456,t=2,p=1$dGlydWFudGlydWFudGlydWFu$zJ0m1p8kQ1kXqZ2YvC3aVvJ0Rf7LQ1oXpTn8sQe4dVo';
