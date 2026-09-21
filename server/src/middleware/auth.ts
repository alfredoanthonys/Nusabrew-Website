/* Penjaga rute. Yang menentukan boleh-tidaknya adalah sesi di server, bukan
   apa pun yang dikirim klien — pembeli bisa saja menyunting localStorage-nya,
   tapi ia tidak bisa memalsukan baris sesi di basis data. */
import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { galat } from '../lib/errors.js';
import type { User } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

/** Memuat pengguna dari sesi bila ada. Tidak menolak siapa pun. */
export async function muatUser(req: Request, _res: Response, next: NextFunction) {
  if (!req.session.userId) return next();
  try {
    const u = await prisma.user.findUnique({ where: { id: req.session.userId } });
    /* Akun yang sudah dihapus tapi sesinya masih hidup: sesinya ikut dibuang,
       supaya tidak ada permintaan berikutnya yang mengira dirinya sah. */
    if (!u) req.session.userId = undefined;
    else req.user = u;
  } catch {
    /* Basis data sedang tidak bisa dihubungi. Diperlakukan sebagai tamu;
       rute yang butuh sesi akan menolaknya sendiri di bawah. */
  }
  next();
}

export function butuhMasuk(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) return next(galat(401, 'Kamu perlu masuk dulu untuk membuka halaman ini.'));
  next();
}

export function butuhAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) return next(galat(401, 'Kamu perlu masuk dulu untuk membuka halaman ini.'));
  if (req.user.role !== 'ADMIN') return next(galat(403, 'Halaman ini hanya untuk admin.'));
  next();
}
