/* Satu-satunya fungsi Vercel: seluruh API Express. vercel.json mengarahkan
   /api/* ke sini; berkas situs disajikan CDN dari public/ (hasil build).

   Yang dimuat adalah hasil `npm run build` (tsc, dengan tsconfig.json proyek
   ini), bukan src/index.ts: kompilasi TypeScript bawaan Vercel memakai
   setelannya sendiri dan salah membaca impor bawaan helmet dan
   express-rate-limit. Untuk menjalankan server secara lokal tetap pakai
   `npm run dev` atau `npm start`. */
import app from '../dist/index.js';

export default app;
