/* Kembaran sisi server dari aturan di js/forms.js.

   Validasi di peramban itu kenyamanan; yang benar-benar jadi aturan adalah yang
   di sini — peramban bisa dilewati, server tidak. Pesannya sengaja disalin
   kata per kata dari Validator.aturan supaya pembeli membaca kalimat yang sama
   entah kesalahannya ketahuan sebelum atau sesudah dikirim. */
import { z } from 'zod';

export const PESAN = {
  wajib: 'Bagian ini wajib diisi.',
  email: 'Format email belum benar, contoh: nama@email.com.',
  telepon: 'Nomor telepon Indonesia belum benar, contoh: 0812 3456 7890.',
  sandi: 'Kata sandi minimal 8 karakter.',
} as const;

const emailPola = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const teleponPola = /^(\+62|62|0)8[1-9][0-9]{6,11}$/;

const email = z
  .string({ error: PESAN.wajib })
  .trim()
  .min(1, PESAN.wajib)
  .regex(emailPola, PESAN.email)
  .transform((v) => v.toLowerCase());

const sandi = z.string({ error: PESAN.wajib }).min(8, PESAN.sandi);

const nama = z.string({ error: PESAN.wajib }).trim().min(1, PESAN.wajib);

/* Spasi dan tanda hubung dibuang dulu, sama seperti Validator.aturan.telepon. */
const telepon = z
  .string({ error: PESAN.wajib })
  .trim()
  .min(1, PESAN.wajib)
  .refine((v) => teleponPola.test(v.replace(/[\s-]/g, '')), PESAN.telepon);

export const skemaDaftar = z.object({ nama, email, telepon, sandi });
export const skemaMasuk = z.object({
  email,
  /* Saat masuk, sandi cukup wajib ada. Menerapkan aturan panjang di sini akan
     membocorkan bahwa sandi tersimpan pasti >= 8 karakter. */
  sandi: z.string({ error: PESAN.wajib }).min(1, PESAN.wajib),
});

/** Mengubah galat zod jadi { field: pesan } untuk amplop galat API. */
export function fieldsDariZod(e: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of e.issues) {
    const k = String(i.path[0] ?? '_');
    if (!out[k]) out[k] = i.message;
  }
  return out;
}

/* --- Aturan tambahan, cerminan Validator.aturan yang belum terpakai di atas -- */
export const PESAN_LANJUT = {
  kodePos: 'Kode pos terdiri dari 5 angka.',
  rating: 'Pilih rating bintang dulu.',
  minTeks: (n: number) => `Tulis minimal ${n} karakter.`,
} as const;

const kodepos = z
  .string({ error: PESAN.wajib })
  .trim()
  .min(1, PESAN.wajib)
  .regex(/^\d{5}$/, PESAN_LANJUT.kodePos);

const teksWajib = z.string({ error: PESAN.wajib }).trim().min(1, PESAN.wajib);

/* --- Alamat pengiriman ------------------------------------------------------
   Nama fieldnya sama dengan atribut name= di formulir alamat di checkout.js,
   supaya pesan galat dari server bisa ditempelkan langsung di bawah isian yang
   bersangkutan lewat tandaiGalatServer(). */
export const skemaAlamat = z.object({
  nama: teksWajib,
  telepon,
  alamat: teksWajib,
  patokan: z.string().trim().optional().default(''),
  kota: teksWajib,
  provinsi: teksWajib,
  kodepos,
  utama: z.boolean().optional().default(false),
});

/* --- Keranjang -------------------------------------------------------------- */
export const skemaKeranjangTambah = z.object({
  productId: z.string().min(1),
  /* Jumlah barang: bulat, positif, dan berbatas. Batas atas yang sebenarnya
     adalah stok — diperiksa rute, karena angkanya beda tiap produk. */
  qty: z.number().int().min(1).max(999),
});

export const skemaKeranjangUbah = z.object({
  qty: z.number().int().min(1).max(999).optional(),
  pilih: z.boolean().optional(),
});

/* --- Checkout ---------------------------------------------------------------
   Yang dikirim klien cuma PILIHAN: alamat mana, pengiriman apa per produk, dan
   metode bayar. Semua angka — harga, ongkir, subtotal, total — dihitung ulang
   server dari harganya sendiri. Kalau klien tetap mengirim total, angkanya
   diabaikan, bukan dipercaya. */
export const skemaCheckout = z.object({
  alamatId: z.string().min(1, 'Pilih atau tambahkan alamat pengiriman dulu.'),
  pembayaran: z.enum(['qris', 'transfer-bank', 'kartu-kredit', 'cod'], {
    error: 'Pilih metode pembayaran dulu.',
  }),
  bank: z.string().trim().optional().default(''),
  /* { 'kopi-gayo': 'ekspres', ... } — produk yang tidak disebut memakai opsi
     baku, jadi keranjang yang berubah di tab lain tidak membatalkan checkout. */
  pengiriman: z.record(z.string(), z.string()).optional().default({}),
});

/* --- Ulasan ----------------------------------------------------------------- */
export const skemaUlasan = z.object({
  orderId: z.string().min(1),
  productId: z.string().min(1),
  nama: teksWajib,
  rating: z.number().int().min(1, PESAN_LANJUT.rating).max(5, PESAN_LANJUT.rating),
  teks: z.string({ error: PESAN.wajib }).trim().min(10, PESAN_LANJUT.minTeks(10)),
});

/* --- Profil -----------------------------------------------------------------
   Halaman profil menyunting satu field per dialog, jadi semuanya opsional —
   yang dikirim cuma yang berubah. */
export const skemaProfil = z.object({
  nama: teksWajib.optional(),
  email: email.optional(),
  telepon: telepon.optional(),
  lahir: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggalnya belum benar.')
    .refine((v) => new Date(v) <= new Date(), 'Tanggal lahir tidak boleh di masa depan.')
    .optional(),
  kelamin: z.enum(['pria', 'wanita', 'lainnya'], { error: 'Pilih dulu salah satu.' }).optional(),
});

/* --- Katalog (panel admin) ---------------------------------------------------
   Field-nya cerminan model Prisma-nya. Slug dipakai sebagai id, bukan angka
   otomatis: seluruh tautan ?id= dan ?petani= di situs bergantung padanya, dan
   admin yang menambah produk baru ikut menentukan alamat halamannya. */
const slug = z
  .string({ error: PESAN.wajib })
  .trim()
  .min(1, PESAN.wajib)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Id hanya boleh huruf kecil, angka, dan tanda hubung.');

const rupiah = z
  .number({ error: 'Isi dengan angka.' })
  .int('Harga ditulis dalam rupiah utuh, tanpa sen.')
  .min(0, 'Harga tidak boleh negatif.');

const cacah = z.number({ error: 'Isi dengan angka.' }).int().min(0, 'Tidak boleh negatif.');

export const skemaProduk = z.object({
  id: slug,
  nama: teksWajib,
  kategori: z.enum(['kopi', 'teh'], { error: 'Pilih kopi atau teh.' }),
  jenis: teksWajib,
  harga: rupiah,
  berat: teksWajib,
  gambar: teksWajib,
  petaniId: teksWajib,
  asal: teksWajib,
  ketinggian: z.string().trim().default(''),
  proses: z.string().trim().default(''),
  panen: z.string().trim().default(''),
  stok: cacah,
  terjual: cacah.optional(),
  unggulan: z.boolean().optional().default(false),
  aktif: z.boolean().optional().default(true),
  ringkas: teksWajib,
  deskripsi: teksWajib,
  seduh: z.string().trim().default(''),
  /* Catatan rasa dikirim sebagai larik. Formulir admin memecah teks berkoma
     jadi larik sebelum mengirim, jadi bentuknya sama dari mana pun datangnya. */
  catatan: z.array(z.string().trim().min(1)).default([]),
});

/** Menyunting produk: id-nya dari alamat rute, jadi tidak ikut di badan. */
export const skemaProdukUbah = skemaProduk.omit({ id: true }).partial();

export const skemaPetani = z.object({
  id: slug,
  nama: teksWajib,
  foto: teksWajib,
  daerah: teksWajib,
  provinsi: teksWajib,
  sejakTahun: z
    .number({ error: 'Isi dengan tahun, mis. 2016.' })
    .int()
    .min(1900, 'Tahunnya belum benar.')
    .max(new Date().getFullYear(), 'Tahunnya belum benar.'),
  praktik: teksWajib,
  kutipan: teksWajib,
  cerita: teksWajib,
  praktikDetail: z
    .array(z.object({ judul: teksWajib, teks: teksWajib }))
    .default([]),
});

export const skemaPetaniUbah = skemaPetani.omit({ id: true }).partial();
