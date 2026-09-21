/* Unggahan foto profil.

   Versi lama menyimpan seluruh foto sebagai data URL di dalam objek sesi di
   localStorage. Dua akibatnya: kuota localStorage (beberapa MB untuk SELURUH
   situs) gampang habis, dan foto itu ikut terkirim di setiap pembacaan sesi.
   Sekarang berkasnya disimpan di disk dan yang tersimpan di basis data cuma
   jalurnya.

   Tiga hal yang diperiksa sebelum berkas diterima, dan ketiganya di server —
   pemeriksaan di peramban bisa dilewati dengan satu permintaan buatan tangan. */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { AKAR_SITUS } from './config.js';

export const DIR_UNGGAH = path.join(AKAR_SITUS, 'assets', 'unggahan');
fs.mkdirSync(DIR_UNGGAH, { recursive: true });

const EKSTENSI: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
};

export const MAKS_BYTE = 1024 * 1024; /* 1 MB — angka yang sama dengan yang tertulis di halaman profil */

export const unggahFoto = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, DIR_UNGGAH),
    /* Nama acak, bukan nama asli berkasnya. Nama dari klien bisa berisi '..',
       garis miring, atau nama berkas situs yang sudah ada — dan yang menang
       kalau bentrok adalah yang terakhir ditulis. */
    filename: (_req, file, cb) => {
      const ext = EKSTENSI[file.mimetype] ?? '.jpg';
      cb(null, crypto.randomBytes(16).toString('hex') + ext);
    },
  }),
  limits: { fileSize: MAKS_BYTE, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!EKSTENSI[file.mimetype]) {
      cb(new Error('Fotonya harus berkas .JPG, .JPEG, atau .PNG.'));
      return;
    }
    cb(null, true);
  },
});

/** Jalur relatif untuk disimpan di basis data dan dipakai <img src>. */
export const jalurAset = (namaBerkas: string) => `assets/unggahan/${namaBerkas}`;

/** Membuang foto lama sesudah yang baru tersimpan. Gagal menghapus bukan alasan
 *  untuk menggagalkan permintaannya — berkas yatim jauh lebih ringan daripada
 *  unggahan yang ditolak. */
export function hapusFoto(jalur: string | null | undefined) {
  if (!jalur || !jalur.startsWith('assets/unggahan/')) return;
  fs.promises.unlink(path.join(AKAR_SITUS, jalur)).catch(() => {});
}
