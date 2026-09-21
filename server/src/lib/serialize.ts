/* Penerjemah antara bentuk basis data dan bentuk yang dipakai front-end.

   Klien Prisma memberi KUNCI enum ('SELESAI'), sedangkan Postgres menyimpan
   hasil @map ('selesai') dan seluruh js/*.js berbicara dalam bentuk kedua —
   profile.js membandingkan `o.status === 'belum-bayar'`, orders-ui.js memetakan
   LABEL_STATUS dengan kunci yang sama. Kalau kunci enum bocor apa adanya ke
   klien, tombol aksi dan pil status diam-diam salah tampil.

   Karena itu semua yang keluar dari API lewat berkas ini. */
import type { Kategori, Kelamin, MetodeBayar, Role, StatusPesanan, User } from '@prisma/client';

export const STATUS_KE_WIRE: Record<StatusPesanan, string> = {
  BELUM_BAYAR: 'belum-bayar',
  DIKEMAS: 'dikemas',
  DIKIRIM: 'dikirim',
  SELESAI: 'selesai',
  DIBATALKAN: 'dibatalkan',
  PENGEMBALIAN: 'pengembalian',
};
export const BAYAR_KE_WIRE: Record<MetodeBayar, string> = {
  QRIS: 'qris',
  TRANSFER_BANK: 'transfer-bank',
  KARTU_KREDIT: 'kartu-kredit',
  COD: 'cod',
};
export const KATEGORI_KE_WIRE: Record<Kategori, string> = { KOPI: 'kopi', TEH: 'teh' };
export const KELAMIN_KE_WIRE: Record<Kelamin, string> = {
  PRIA: 'pria',
  WANITA: 'wanita',
  LAINNYA: 'lainnya',
};
export const ROLE_KE_WIRE: Record<Role, string> = { BUYER: 'buyer', ADMIN: 'admin' };

/** Balikan arah, untuk membaca nilai yang datang dari klien. */
export const balik = <T extends string>(peta: Record<T, string>) =>
  Object.fromEntries(Object.entries(peta).map(([k, v]) => [v, k])) as Record<string, T>;

export const WIRE_KE_STATUS = balik(STATUS_KE_WIRE);
export const WIRE_KE_BAYAR = balik(BAYAR_KE_WIRE);

/** Tanggal untuk front-end: 'YYYY-MM-DD', bentuk yang dibaca formatTanggal(). */
export const tanggalWire = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

/* Bentuk pengguna yang dikirim ke klien. passwordHash TIDAK PERNAH ikut, dan
   nama fieldnya dijaga sama dengan objek sesi lama di localStorage supaya
   renderHeader(), profile.js, dan review.js tidak perlu diubah. */
export function userWire(u: User) {
  return {
    id: u.id,
    nama: u.nama,
    email: u.email,
    telepon: u.telepon ?? '',
    lahir: tanggalWire(u.lahir),
    kelamin: u.kelamin ? KELAMIN_KE_WIRE[u.kelamin] : '',
    foto: u.fotoUrl ?? '',
    role: ROLE_KE_WIRE[u.role],
  };
}
export type UserWire = ReturnType<typeof userWire>;

/* ===========================================================================
   Bentuk katalog dan data pengguna untuk klien.

   Aturannya satu: yang keluar dari sini harus BENTUK YANG SAMA PERSIS dengan
   objek yang dulu ditulis tangan di js/data.js dan js/storage.js. Selama itu
   dipegang, ke-13 modul halaman di js/*.js tidak perlu diubah — mereka tidak
   pernah tahu datanya sekarang datang dari jaringan.
   =========================================================================== */
import type {
  Address,
  CartItem,
  Farmer,
  FarmerPractice,
  Order,
  OrderItem,
  Product,
  Review,
  ShippingOption,
} from '@prisma/client';
import { berversi } from './config.js';

export function petaniWire(f: Farmer & { praktikDetail?: FarmerPractice[] }) {
  return {
    id: f.id,
    nama: f.nama,
    foto: berversi(f.foto),
    daerah: f.daerah,
    provinsi: f.provinsi,
    sejakTahun: f.sejakTahun,
    praktik: f.praktik,
    kutipan: f.kutipan,
    cerita: f.cerita,
    praktikDetail: (f.praktikDetail ?? [])
      .slice()
      .sort((a, b) => a.urutan - b.urutan)
      .map((p) => ({ judul: p.judul, teks: p.teks })),
  };
}

export function produkWire(p: Product) {
  return {
    id: p.id,
    nama: p.nama,
    kategori: KATEGORI_KE_WIRE[p.kategori],
    jenis: p.jenis,
    harga: p.harga,
    berat: p.berat,
    gambar: berversi(p.gambar),
    petaniId: p.farmerId,
    asal: p.asal,
    ketinggian: p.ketinggian,
    proses: p.proses,
    panen: p.panen,
    stok: p.stok,
    terjual: p.terjual,
    unggulan: p.unggulan,
    ringkas: p.ringkas,
    deskripsi: p.deskripsi,
    seduh: p.seduh,
    catatan: p.catatan,
  };
}

export function kirimWire(o: ShippingOption) {
  return { id: o.id, nama: o.nama, estimasi: o.estimasi, tarif: o.tarif };
}

/* orderId ikut dikirim: halaman produk memakai ada-tidaknya nilai itu untuk
   memisahkan ulasan bawaan katalog dari ulasan pembelian sungguhan. */
export function ulasanWire(r: Review) {
  return {
    id: r.id,
    productId: r.productId,
    orderId: r.orderId ?? null,
    nama: r.nama,
    rating: r.rating,
    teks: r.teks,
    tanggal: tanggalWire(r.tanggal),
  };
}

export function alamatWire(a: Address) {
  return {
    id: a.id,
    nama: a.nama,
    telepon: a.telepon,
    alamat: a.alamat,
    patokan: a.patokan ?? '',
    kota: a.kota,
    provinsi: a.provinsi,
    kodepos: a.kodepos,
    utama: a.utama,
  };
}

export function keranjangWire(c: CartItem) {
  return { productId: c.productId, qty: c.qty, pilih: c.pilih };
}

export function barisPesananWire(i: OrderItem) {
  return {
    productId: i.productId,
    nama: i.nama,
    harga: i.harga,
    qty: i.qty,
    gambar: berversi(i.gambar),
    petaniId: i.petaniId,
    kirim: i.kirim,
    kirimEstimasi: i.kirimEstimasi,
    kirimTarif: i.kirimTarif,
  };
}

/* Nama field-nya sengaja sama dengan objek pesanan lama di localStorage,
   termasuk `pengiriman` sebagai objek bersarang dan string kosong (bukan null)
   untuk yang tidak terisi — orders-ui.js dan profile.js memeriksanya dengan
   nilai kebenaran biasa. */
export function pesananWire(o: Order & { items: OrderItem[] }) {
  return {
    id: o.id,
    tanggal: tanggalWire(o.tanggal),
    status: STATUS_KE_WIRE[o.status],
    items: o.items.map(barisPesananWire),
    subtotal: o.subtotal,
    ongkir: o.ongkir,
    total: o.total,
    pembayaran: BAYAR_KE_WIRE[o.pembayaran],
    bank: o.bank ?? '',
    dibuat: o.createdAt.toISOString(),
    batasBayar: o.batasBayar ? o.batasBayar.toISOString() : '',
    dibayar: o.dibayar ? o.dibayar.toISOString() : '',
    alasanBatal: o.alasanBatal ?? '',
    alasanKembali: o.alasanKembali ?? '',
    pengiriman: {
      nama: o.kirimNama,
      email: o.kirimEmail,
      telepon: o.kirimTelepon,
      alamat: o.kirimAlamat,
      patokan: o.kirimPatokan ?? '',
      kota: o.kirimKota,
      provinsi: o.kirimProvinsi,
      kodepos: o.kirimKodepos,
    },
  };
}

export const WIRE_KE_KELAMIN = balik(KELAMIN_KE_WIRE);
