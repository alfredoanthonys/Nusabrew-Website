/* Panel admin.

   Yang ditutup panel ini: transisi 'dikemas → dikirim'. Di versi localStorage
   tidak ada satu baris pun yang pernah menulis status 'dikirim', jadi pesanan
   mentok di "Dikemas" selamanya — dan bersamanya tab Dikirim, tombol "Pesanan
   Diterima", status selesai, pengembalian, serta SELURUH fitur ulasan tidak
   pernah bisa dijangkau dari peramban yang bersih. Tombol "Tandai Dikirim" di
   bawah inilah jalan keluarnya (dengan tugas terjadwal di lib/cron.ts sebagai
   jaring pengaman).

   Seluruh rute di berkas ini lewat butuhAdmin. Sekali, di satu tempat — bukan
   diulang per rute, tempat satu baris yang lupa ditulis tidak akan kelihatan. */
import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { bungkus, galat } from '../lib/errors.js';
import { butuhAdmin } from '../middleware/auth.js';
import {
  petaniWire,
  pesananWire,
  produkWire,
  STATUS_KE_WIRE,
  WIRE_KE_STATUS,
} from '../lib/serialize.js';
import {
  fieldsDariZod,
  skemaPetani,
  skemaPetaniUbah,
  skemaProduk,
  skemaProdukUbah,
} from '../lib/validate.js';
import { lupakan } from '../lib/katalog.js';
import { rapikanPesanan } from '../lib/pesanan.js';

export const rutaAdmin = Router();
rutaAdmin.use(butuhAdmin);

const denganItems = { items: { orderBy: { id: 'asc' } } } as const;

/* --- Ringkasan -------------------------------------------------------------
   Dua kueri, bukan empat: groupBy sekalian menjumlahkan totalnya per status
   (jadi omzet dihitung dari hasil yang sama), dan dua cacah sisanya digabung
   jadi satu SELECT.

   Catatan jujur soal kecepatan: penggabungan ini TIDAK mempercepat apa pun
   yang terukur. Rute ini tetap ~1 detik, sebelum maupun sesudah, karena yang
   menentukan bukan jumlah kueri rutenya melainkan dua perjalanan yang sudah
   terjadi sebelum rutenya mulai — pembacaan baris sesi oleh express-session,
   lalu pembacaan baris pengguna oleh muatUser. Keduanya lintas benua.

   Penggabungan ini dipertahankan karena kodenya memang lebih sederhana, bukan
   karena lebih cepat. Yang benar-benar akan memperbaiki angkanya cuma satu:
   memindahkan basis datanya lebih dekat (lihat docs/BACKEND.md §10). */
rutaAdmin.get(
  '/ringkasan',
  bungkus(async (_req, res) => {
    await rapikanPesanan();

    const [perStatus, cacah] = await Promise.all([
      prisma.order.groupBy({
        by: ['status'],
        _count: { _all: true },
        _sum: { total: true },
      }),
      prisma.$queryRaw<{ produk: bigint; pembeli: bigint }[]>`
        SELECT
          (SELECT COUNT(*) FROM products WHERE aktif = true)   AS produk,
          (SELECT COUNT(*) FROM users    WHERE role = 'buyer') AS pembeli
      `,
    ]);

    /* groupBy memberi KUNCI enum ('DIKEMAS'); yang dipakai front-end 'dikemas'. */
    const status: Record<string, number> = {};
    for (const b of perStatus) status[STATUS_KE_WIRE[b.status]] = b._count._all;

    /* Omzet cuma menghitung pesanan yang benar-benar berjalan. Yang batal tidak
       pernah jadi uang, dan memasukkannya membuat angkanya bohong. */
    const BERJALAN: (keyof typeof STATUS_KE_WIRE)[] = ['DIKEMAS', 'DIKIRIM', 'SELESAI'];
    const omzet = perStatus
      .filter((b) => BERJALAN.includes(b.status))
      .reduce((n, b) => n + (b._sum.total ?? 0), 0);

    /* COUNT(*) di Postgres bertipe bigint, dan JSON tidak punya bigint. */
    const angka = cacah[0];

    res.json({
      status,
      produkAktif: Number(angka?.produk ?? 0),
      pembeli: Number(angka?.pembeli ?? 0),
      omzet,
      /* Yang butuh tindakan admin sekarang juga. */
      perluDikirim: status['dikemas'] ?? 0,
      perluDitinjau: status['pengembalian'] ?? 0,
    });
  })
);

/* Membuang katalog yang di-cache, supaya permintaan berikutnya membacanya ulang
   dari basis data.

   Rute admin lain sudah memanggil lupakan() sendiri sesudah menyunting, jadi
   ini bukan untuk pemakaian sehari-hari. Yang membutuhkannya: perubahan yang
   masuk TANPA lewat API — lewat Prisma Studio, lewat `npm run db:seed`, atau
   lewat pembersihan jejak uji. Tanpa jalan ini, satu-satunya cara menyegarkan
   adalah menunggu TTL lima menit atau memulai ulang server. */
rutaAdmin.post(
  '/segarkan-katalog',
  bungkus(async (_req, res) => {
    lupakan();
    res.json({ ok: true });
  })
);

/* --- Pesanan --------------------------------------------------------------- */
rutaAdmin.get(
  '/pesanan',
  bungkus(async (req, res) => {
    await rapikanPesanan();
    const wire = String(req.query.status || '');
    const status = WIRE_KE_STATUS[wire];

    const list = await prisma.order.findMany({
      where: status ? { status } : {},
      include: { ...denganItems, user: { select: { nama: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    res.json({
      pesanan: list.map((o) => ({
        ...pesananWire(o),
        /* Admin melihat daftar milik semua orang, jadi tiap baris perlu
           menyebut pemiliknya. Field ini tidak ada di pesananWire biasa —
           pembeli tidak perlu diberi tahu namanya sendiri. */
        pembeli: { nama: o.user.nama, email: o.user.email },
      })),
    });
  })
);

/* Transisi yang boleh dilakukan admin, beserta status asal yang sah.
   Ditulis sebagai tabel, bukan tersebar di beberapa rute: aturan yang terkumpul
   di satu tempat bisa dibaca sekaligus, dan yang hilang jadi kelihatan. */
const TRANSISI: Record<string, { dari: (keyof typeof STATUS_KE_WIRE)[]; ke: keyof typeof STATUS_KE_WIRE; pesan: string }> = {
  kirim: { dari: ['DIKEMAS'], ke: 'DIKIRIM', pesan: 'Pesanan ini belum siap dikirim.' },
  selesai: { dari: ['DIKIRIM'], ke: 'SELESAI', pesan: 'Pesanan ini belum dalam perjalanan.' },
  batal: { dari: ['BELUM_BAYAR', 'DIKEMAS'], ke: 'DIBATALKAN', pesan: 'Pesanan yang sudah dikirim tidak bisa dibatalkan.' },
  'terima-pengembalian': { dari: ['PENGEMBALIAN'], ke: 'DIBATALKAN', pesan: 'Pesanan ini tidak sedang diajukan pengembalian.' },
  'tolak-pengembalian': { dari: ['PENGEMBALIAN'], ke: 'SELESAI', pesan: 'Pesanan ini tidak sedang diajukan pengembalian.' },
};

rutaAdmin.post(
  '/pesanan/:id/:aksi',
  bungkus(async (req, res) => {
    const aturan = TRANSISI[req.params.aksi!];
    if (!aturan) throw galat(404, 'Tindakan itu tidak dikenali.');

    const o = await prisma.order.findUnique({
      where: { id: req.params.id! },
      include: denganItems,
    });
    if (!o) throw galat(404, 'Pesanan tidak ditemukan.');
    if (!aturan.dari.includes(o.status)) throw galat(409, aturan.pesan);

    const alasan = String(req.body?.alasan || '').trim();
    /* Barang kembali ke rak hanya kalau pesanannya benar-benar keluar dari
       jalur. Pengembalian yang ditolak tetap 'selesai', jadi stoknya tidak
       boleh ikut bertambah. */
    const kembalikanStok = aturan.ke === 'DIBATALKAN';

    const baru = await prisma.$transaction(async (tx) => {
      if (kembalikanStok) {
        for (const i of o.items) {
          if (!i.productId) continue;
          await tx.product.update({
            where: { id: i.productId },
            data: { stok: { increment: i.qty }, terjual: { decrement: i.qty } },
          });
        }
      }
      return tx.order.update({
        where: { id: o.id },
        data: {
          status: aturan.ke,
          ...(aturan.ke === 'DIBATALKAN'
            ? { alasanBatal: alasan || 'Dibatalkan admin.', batasBayar: null }
            : {}),
        },
        include: denganItems,
      });
    });

    if (kembalikanStok) lupakan();
    res.json({ pesanan: pesananWire(baru) });
  })
);

/* --- Produk ---------------------------------------------------------------- */
rutaAdmin.get(
  '/produk',
  bungkus(async (_req, res) => {
    /* Termasuk yang non-aktif: halaman admin justru yang perlu melihatnya
       untuk bisa mengaktifkan kembali. */
    const list = await prisma.product.findMany({ orderBy: [{ urutan: 'asc' }, { id: 'asc' }] });
    res.json({ produk: list.map((p) => ({ ...produkWire(p), aktif: p.aktif })) });
  })
);

rutaAdmin.post(
  '/produk',
  bungkus(async (req, res) => {
    const hasil = skemaProduk.safeParse(req.body);
    if (!hasil.success) {
      throw galat(422, 'Masih ada isian yang perlu diperbaiki.', fieldsDariZod(hasil.error));
    }
    const { id, petaniId, ...sisa } = hasil.data;

    const petani = await prisma.farmer.findUnique({ where: { id: petaniId } });
    if (!petani) throw galat(422, 'Petani itu belum ada.', { petaniId: 'Pilih petani yang sudah terdaftar.' });

    /* Produk baru masuk di ujung daftar. Tanpa ini urutannya 0 dan ia menyelinap
       ke depan katalog — termasuk ke deretan unggulan beranda. */
    const terakhir = await prisma.product.aggregate({ _max: { urutan: true } });

    try {
      const p = await prisma.product.create({
        data: {
          id,
          farmerId: petaniId,
          ...sisa,
          urutan: (terakhir._max.urutan ?? 0) + 1,
          kategori: sisa.kategori === 'teh' ? 'TEH' : 'KOPI',
        },
      });
      lupakan();
      res.status(201).json({ produk: produkWire(p) });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw galat(409, 'Id itu sudah dipakai produk lain.', { id: 'Id itu sudah dipakai produk lain.' });
      }
      throw e;
    }
  })
);

rutaAdmin.patch(
  '/produk/:id',
  bungkus(async (req, res) => {
    const hasil = skemaProdukUbah.safeParse(req.body);
    if (!hasil.success) {
      throw galat(422, 'Masih ada isian yang perlu diperbaiki.', fieldsDariZod(hasil.error));
    }
    const ada = await prisma.product.findUnique({ where: { id: req.params.id! } });
    if (!ada) throw galat(404, 'Produk tidak ditemukan.');

    const { petaniId, kategori, ...sisa } = hasil.data;
    if (petaniId) {
      const petani = await prisma.farmer.findUnique({ where: { id: petaniId } });
      if (!petani) throw galat(422, 'Petani itu belum ada.', { petaniId: 'Pilih petani yang sudah terdaftar.' });
    }

    const p = await prisma.product.update({
      where: { id: ada.id },
      data: {
        ...sisa,
        ...(petaniId ? { farmerId: petaniId } : {}),
        ...(kategori ? { kategori: kategori === 'teh' ? ('TEH' as const) : ('KOPI' as const) } : {}),
      },
    });
    lupakan();
    res.json({ produk: produkWire(p) });
  })
);

/* Penghapusan LUNAK. Barisnya tidak pernah benar-benar dibuang: riwayat pesanan
   lama menyalin nama dan harganya, tapi tautan ke halaman produknya tetap ada
   di sana dan harus tetap terbuka. */
rutaAdmin.delete(
  '/produk/:id',
  bungkus(async (req, res) => {
    const ada = await prisma.product.findUnique({ where: { id: req.params.id! } });
    if (!ada) throw galat(404, 'Produk tidak ditemukan.');
    await prisma.product.update({ where: { id: ada.id }, data: { aktif: false } });
    lupakan();
    res.json({ ok: true });
  })
);

/* --- Petani ---------------------------------------------------------------- */
rutaAdmin.get(
  '/petani',
  bungkus(async (_req, res) => {
    const list = await prisma.farmer.findMany({
      include: { praktikDetail: true, _count: { select: { produk: true } } },
      orderBy: [{ urutan: 'asc' }, { id: 'asc' }],
    });
    res.json({ petani: list.map((f) => ({ ...petaniWire(f), jumlahProduk: f._count.produk })) });
  })
);

rutaAdmin.post(
  '/petani',
  bungkus(async (req, res) => {
    const hasil = skemaPetani.safeParse(req.body);
    if (!hasil.success) {
      throw galat(422, 'Masih ada isian yang perlu diperbaiki.', fieldsDariZod(hasil.error));
    }
    const { praktikDetail, ...sisa } = hasil.data;
    const terakhir = await prisma.farmer.aggregate({ _max: { urutan: true } });
    try {
      const f = await prisma.farmer.create({
        data: {
          ...sisa,
          urutan: (terakhir._max.urutan ?? 0) + 1,
          praktikDetail: { create: praktikDetail.map((p, i) => ({ ...p, urutan: i })) },
        },
        include: { praktikDetail: true },
      });
      lupakan();
      res.status(201).json({ petani: petaniWire(f) });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw galat(409, 'Id itu sudah dipakai petani lain.', { id: 'Id itu sudah dipakai petani lain.' });
      }
      throw e;
    }
  })
);

rutaAdmin.patch(
  '/petani/:id',
  bungkus(async (req, res) => {
    const hasil = skemaPetaniUbah.safeParse(req.body);
    if (!hasil.success) {
      throw galat(422, 'Masih ada isian yang perlu diperbaiki.', fieldsDariZod(hasil.error));
    }
    const ada = await prisma.farmer.findUnique({ where: { id: req.params.id! } });
    if (!ada) throw galat(404, 'Petani tidak ditemukan.');

    const { praktikDetail, ...sisa } = hasil.data;
    const f = await prisma.$transaction(async (tx) => {
      /* Kartu praktik diganti seluruhnya, bukan ditambal per baris: formulirnya
         memang mengirim daftar utuh, dan mencocokkan mana yang berubah hanya
         menambah cara untuk salah. */
      if (praktikDetail) {
        await tx.farmerPractice.deleteMany({ where: { farmerId: ada.id } });
        for (const [i, p] of praktikDetail.entries()) {
          await tx.farmerPractice.create({ data: { ...p, farmerId: ada.id, urutan: i } });
        }
      }
      return tx.farmer.update({
        where: { id: ada.id },
        data: sisa,
        include: { praktikDetail: true },
      });
    });
    lupakan();
    res.json({ petani: petaniWire(f) });
  })
);

rutaAdmin.delete(
  '/petani/:id',
  bungkus(async (req, res) => {
    const ada = await prisma.farmer.findUnique({
      where: { id: req.params.id! },
      include: { _count: { select: { produk: true } } },
    });
    if (!ada) throw galat(404, 'Petani tidak ditemukan.');
    /* Tiap produk wajib punya petani — halaman produk menampilkan profilnya,
       dan kartu produk memakai namanya. Menghapus petani yang masih menaungi
       produk akan meninggalkan halaman yang tidak bisa digambar. */
    if (ada._count.produk > 0) {
      throw galat(409, `${ada.nama} masih menaungi ${ada._count.produk} produk. Pindahkan atau nonaktifkan produknya dulu.`);
    }
    await prisma.farmer.delete({ where: { id: ada.id } });
    lupakan();
    res.json({ ok: true });
  })
);
