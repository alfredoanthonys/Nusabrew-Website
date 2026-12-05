/* Unggahan foto profil.

   Versi lama menyimpan seluruh foto sebagai data URL di dalam objek sesi di
   localStorage. Dua akibatnya: kuota localStorage (beberapa MB untuk SELURUH
   situs) gampang habis, dan foto itu ikut terkirim di setiap pembacaan sesi.

   Sekarang isinya disimpan di tabel `unggahan` dan yang tersimpan di profil
   cuma alamatnya, 'api/unggahan/<id>'. Bukan di disk: di Vercel disknya
   hanya-baca, dan di paket gratis mana pun disk lokal hilang setiap server
   dimulai ulang — foto yang diunggah kemarin tidak boleh lenyap hari ini.

   Tiga hal yang diperiksa sebelum berkas diterima, dan ketiganya di server —
   pemeriksaan di peramban bisa dilewati dengan satu permintaan buatan tangan. */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { AKAR_SITUS } from './config.js';
import { prisma } from './prisma.js';

const EKSTENSI: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
};

export const MAKS_BYTE = 1024 * 1024; /* 1 MB — angka yang sama dengan yang tertulis di halaman profil */

const AWALAN = 'api/unggahan/';

export const unggahFoto = multer({
  /* Di memori dulu: berkasnya langsung ditulis ke basis data oleh simpanFoto(). */
  storage: multer.memoryStorage(),
  limits: { fileSize: MAKS_BYTE, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!EKSTENSI[file.mimetype]) {
      cb(new Error('Fotonya harus berkas .JPG, .JPEG, atau .PNG.'));
      return;
    }
    cb(null, true);
  },
});

/** Menyimpan berkas dari multer dan mengembalikan alamat yang ditaruh di profil.
 *  Namanya acak, bukan nama asli berkasnya: nama dari klien bisa berisi '..',
 *  garis miring, atau bentrok dengan unggahan orang lain. */
export async function simpanFoto(file: Express.Multer.File): Promise<string> {
  const id = crypto.randomBytes(16).toString('hex') + (EKSTENSI[file.mimetype] ?? '.jpg');
  await prisma.unggahan.create({ data: { id, mime: file.mimetype, data: new Uint8Array(file.buffer) } });
  return AWALAN + id;
}

/** Mengambil satu unggahan untuk disajikan; null kalau tidak ada. */
export function bacaFoto(id: string) {
  return prisma.unggahan.findUnique({ where: { id } });
}

/** Membuang foto lama. Juga mengenali alamat versi disk ('assets/unggahan/...')
 *  dari sebelum unggahan pindah ke basis data. Gagal menghapus tidak pernah
 *  menggagalkan permintaan yang memanggilnya. */
export function hapusFoto(jalur: string | null | undefined) {
  if (!jalur) return;
  if (jalur.startsWith(AWALAN)) {
    prisma.unggahan.delete({ where: { id: jalur.slice(AWALAN.length) } }).catch(() => {});
  } else if (jalur.startsWith('assets/unggahan/')) {
    fs.promises.unlink(path.join(AKAR_SITUS, jalur)).catch(() => {});
  }
}
