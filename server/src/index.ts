/* Titik masuk API NusaBrew.

   Express juga menyajikan berkas statis di folder induk — halaman, css, js, dan
   assets. Satu asal untuk semuanya: cookie sesi jadi bekerja apa adanya, tanpa
   CORS, tanpa SameSite=None. Ini menggantikan serve.py. */
import 'dotenv/config';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { prisma } from './lib/prisma.js';
import { sesi } from './lib/session.js';
import { muatUser } from './middleware/auth.js';
import { batasDaftar, batasMasuk, batasTulis, csrf, header } from './middleware/keamanan.js';
import { HttpError } from './lib/errors.js';
import { AKAR_SITUS, DI_VERCEL, PRODUKSI } from './lib/config.js';
import { mulaiJadwal, tugasBerkala } from './lib/cron.js';
import { bacaFoto } from './lib/unggah.js';
import { rutaAuth } from './routes/auth.js';
import { rutaBootstrap } from './routes/bootstrap.js';
import { rutaKeranjang } from './routes/cart.js';
import { rutaAlamat } from './routes/addresses.js';
import { rutaPesanan } from './routes/orders.js';
import { rutaUlasan } from './routes/reviews.js';
import { rutaProfil } from './routes/profile.js';
import { rutaAdmin } from './routes/admin.js';

const app = express();

/* Di belakang proxy (Render, Railway, Fly) cookie `secure` hanya terkirim kalau
   Express percaya header X-Forwarded-Proto. */
if (PRODUKSI) app.set('trust proxy', 1);

app.use(header);
app.use(express.json({ limit: '1mb' }));
app.use(sesi);
app.use(csrf);
app.use(muatUser);

/* Pengganti node-cron di Vercel: tugas berkala dijalankan oleh permintaan yang
   datang, paling sering sekali semenit. Tanpa pengunjung memang tidak ada yang
   perlu dirapikan — dan begitu ada, keadaannya dirapikan sebelum dijawab. */
if (DI_VERCEL) {
  app.use('/api', async (_req, _res, next) => {
    await tugasBerkala();
    next();
  });
}

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, basisData: 'tersambung' });
  } catch (e) {
    res.status(503).json({
      ok: false,
      basisData: 'gagal tersambung',
      pesan: e instanceof Error ? e.message : String(e),
    });
  }
});

/* Pembatasan laju dipasang sebelum rutanya, dan yang paling ketat lebih dulu:
   menebak kata sandi jauh lebih merugikan daripada menekan tombol keranjang
   berkali-kali. */
app.use('/api/auth/login', batasMasuk);
app.use('/api/auth/register', batasDaftar);
app.use('/api', batasTulis);

app.use('/api/bootstrap', rutaBootstrap);
app.use('/api/auth/profil', rutaProfil);
app.use('/api/auth', rutaAuth);
app.use('/api/keranjang', rutaKeranjang);
app.use('/api/alamat', rutaAlamat);
app.use('/api/pesanan', rutaPesanan);
app.use('/api/ulasan', rutaUlasan);
app.use('/api/admin', rutaAdmin);

/* Foto unggahan dari tabel `unggahan`. Namanya acak dan tidak pernah dipakai
   ulang, jadi boleh disimpan cache selamanya. */
app.get('/api/unggahan/:id', async (req, res, next) => {
  try {
    const foto = await bacaFoto(req.params.id);
    if (!foto) return res.status(404).json({ error: 'Foto tidak ditemukan.' });
    res.set('Content-Type', foto.mime);
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(Buffer.from(foto.data));
  } catch (e) {
    next(e);
  }
});

/* Permintaan /api yang tidak cocok rute mana pun dijawab JSON, bukan 404.html —
   klien yang memanggilnya menunggu JSON. */
app.use('/api', (_req, res) => res.status(404).json({ error: 'Rute API tidak ditemukan.' }));

/* Di Vercel berkas situs disajikan CDN dari public/, tapi alamat '/' tetap
   sampai ke fungsi ini (rewrite di vercel.json tidak berlaku untuk proyek
   Express) — jadi diarahkan ke halaman depannya. */
if (DI_VERCEL) app.get('/', (_req, res) => res.redirect(302, '/index.html'));

/* Berkas statis situs. index.html jadi halaman depan. */
app.use(express.static(AKAR_SITUS, { extensions: ['html'] }));

/* Apa pun yang tidak cocok berakhir di halaman 404 milik situs — selama ini
   halaman itu tidak pernah bisa dijangkau karena tidak ada yang menautinya. */
app.use((_req, res) => {
  /* Di Vercel 404.html ada di CDN, bukan di samping fungsi ini — kalau
     berkasnya tidak terbaca, arahkan ke sana. */
  res.status(404).sendFile(path.join(AKAR_SITUS, '404.html'), (e) => {
    if (e && !res.headersSent) res.redirect(302, '/404.html');
  });
});

/* Penangan galat terakhir. Semua galat keluar dalam satu bentuk yang sama,
   dan pesan yang dilihat pembeli selalu bahasa Indonesia. */
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, fields: err.fields });
  }
  /* Yang tidak terduga dicatat lengkap di server, tapi ke klien hanya kalimat
     umum — jejak tumpukan dan pesan basis data bukan urusan pengunjung. */
  console.error('[galat tak tertangani]', err);
  res.status(500).json({ error: 'Ada yang bermasalah di sisi kami. Coba lagi sebentar lagi.' });
});

/* Di Vercel tidak ada proses yang terus menyala: fungsi ini dipanggil per
   permintaan, jadi app diekspor dan tidak mendengarkan port sendiri. */
export default app;

if (!DI_VERCEL) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => {
    console.log(`NusaBrew berjalan di http://localhost:${port}/`);
    console.log(`Cek basis data:      http://localhost:${port}/api/health`);
    mulaiJadwal();
  });
}
