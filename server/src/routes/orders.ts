/* Checkout dan daur hidup pesanan.

   Yang membedakan rute ini dari versi localStorage-nya: SELURUH ANGKA DIHITUNG
   ULANG DI SINI. Klien cuma mengirim pilihan — alamat mana, pengiriman apa per
   produk, metode bayar apa. Harga, ongkir, subtotal, dan total diambil dari
   basis data; kalau klien ikut mengirim angka, angkanya diabaikan. js/checkout.js
   dulu mengirim `total` dan versi lama menyimpannya apa adanya, yang berarti
   siapa pun yang bisa membuka konsol peramban bisa membeli seharga nol rupiah.

   Empat tindakan pembeli di bawahnya (bayar, batal, terima, pengembalian)
   masing-masing memeriksa DUA hal: status pesanannya sah untuk tindakan itu,
   dan pesanannya memang milik yang meminta. Tombol boleh salah tampil; datanya
   tidak boleh ikut salah. */
import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { bungkus, galat } from '../lib/errors.js';
import { butuhMasuk } from '../middleware/auth.js';
import { pesananWire, WIRE_KE_BAYAR } from '../lib/serialize.js';
import { fieldsDariZod, skemaCheckout } from '../lib/validate.js';
import { BATAS_BAYAR_MENIT, MENUNGGU_BAYAR, ONGKIR_GRATIS, PENGIRIMAN_BAKU } from '../lib/config.js';
import { nomorPesanan, rapikanPesanan } from '../lib/pesanan.js';
import { lupakan } from '../lib/katalog.js';

export const rutaPesanan = Router();
rutaPesanan.use(butuhMasuk);

const denganItems = { items: { orderBy: { id: 'asc' } } } as const;

async function ambilPesanan(userId: string) {
  const list = await prisma.order.findMany({
    where: { userId },
    include: denganItems,
    orderBy: { createdAt: 'desc' },
  });
  return list.map(pesananWire);
}

rutaPesanan.get(
  '/',
  bungkus(async (req, res) => {
    await rapikanPesanan();
    res.json({ pesanan: await ambilPesanan(req.user!.id) });
  })
);

/* --- Checkout -------------------------------------------------------------- */
rutaPesanan.post(
  '/',
  bungkus(async (req, res) => {
    const hasil = skemaCheckout.safeParse(req.body);
    if (!hasil.success) {
      throw galat(422, 'Masih ada isian yang perlu diperbaiki.', fieldsDariZod(hasil.error));
    }
    const { alamatId, pembayaran, bank, pengiriman } = hasil.data;
    const user = req.user!;

    if (pembayaran === 'transfer-bank' && !bank) {
      throw galat(422, 'Pilih bank tujuan transfer dulu.');
    }

    const alamat = await prisma.address.findFirst({ where: { id: alamatId, userId: user.id } });
    if (!alamat) throw galat(404, 'Alamat pengiriman itu tidak ada di buku alamatmu.');

    const baris = await prisma.cartItem.findMany({
      where: { userId: user.id, pilih: true, produk: { aktif: true } },
      include: { produk: { include: { petani: true } } },
      orderBy: { updatedAt: 'desc' },
    });
    if (!baris.length) throw galat(409, 'Tidak ada barang tercentang di keranjangmu.');

    const opsiKirim = await prisma.shippingOption.findMany({ where: { aktif: true } });
    const opsiBaku =
      opsiKirim.find((o) => o.id === PENGIRIMAN_BAKU) ?? opsiKirim[0];
    if (!opsiBaku) throw galat(500, 'Opsi pengiriman belum disiapkan.');

    /* Harga dari basis data, bukan dari badan permintaan. */
    const subtotal = baris.reduce((n, b) => n + b.produk.harga * b.qty, 0);
    const gratis = subtotal >= ONGKIR_GRATIS;

    const items = baris.map((b) => {
      const opsi = opsiKirim.find((o) => o.id === pengiriman[b.productId]) ?? opsiBaku;
      return {
        productId: b.productId,
        nama: b.produk.nama,
        harga: b.produk.harga,
        qty: b.qty,
        gambar: b.produk.gambar,
        petaniId: b.produk.farmerId,
        petaniNama: b.produk.petani.nama,
        kirim: opsi.nama,
        kirimEstimasi: opsi.estimasi,
        /* Ongkir gratis berlaku untuk seluruh pesanan, jadi tarif tiap baris
           ikut nol — angka di baris barang sama dengan yang ditagih. */
        kirimTarif: gratis ? 0 : opsi.tarif,
      };
    });

    const ongkir = items.reduce((n, i) => n + i.kirimTarif, 0);
    const total = subtotal + ongkir;
    const menunggu = (MENUNGGU_BAYAR as readonly string[]).includes(pembayaran);

    const dibuat = await prisma.$transaction(async (tx) => {
      /* Stok dibaca ULANG di dalam transaksi. Yang dibaca di atas cuma untuk
         menghitung harga; antara saat itu dan sekarang, orang lain bisa saja
         menghabiskan barangnya. */
      for (const i of items) {
        const p = await tx.product.findUnique({ where: { id: i.productId } });
        if (!p || !p.aktif) throw galat(409, `${i.nama} sudah tidak tersedia.`);
        if (p.stok < i.qty) {
          throw galat(409, `Stok ${p.nama} tinggal ${p.stok}. Kurangi jumlahnya dulu, ya.`);
        }
      }

      const id = await nomorPesanan(tx);

      const order = await tx.order.create({
        data: {
          id,
          userId: user.id,
          status: menunggu ? 'BELUM_BAYAR' : 'DIKEMAS',
          tanggal: new Date(),
          subtotal,
          ongkir,
          total,
          pembayaran: WIRE_KE_BAYAR[pembayaran]!,
          bank: bank || null,
          batasBayar: menunggu ? new Date(Date.now() + BATAS_BAYAR_MENIT * 60_000) : null,
          /* Kartu kredit tertagih saat itu juga. COD baru dibayar ke kurir,
             jadi tidak ditandai lunas walau pesanannya langsung masuk kemas. */
          dibayar: pembayaran === 'kartu-kredit' ? new Date() : null,
          kirimNama: alamat.nama,
          kirimEmail: user.email,
          kirimTelepon: alamat.telepon,
          kirimAlamat: alamat.alamat,
          kirimPatokan: alamat.patokan,
          kirimKota: alamat.kota,
          kirimProvinsi: alamat.provinsi,
          kirimKodepos: alamat.kodepos,
          items: { create: items },
        },
        include: denganItems,
      });

      for (const i of items) {
        await tx.product.update({
          where: { id: i.productId },
          data: { stok: { decrement: i.qty }, terjual: { increment: i.qty } },
        });
      }

      /* Hanya baris yang ikut dibayar yang pergi; yang centangnya dilepas tetap
         menunggu di keranjang untuk pesanan berikutnya. */
      await tx.cartItem.deleteMany({ where: { userId: user.id, pilih: true } });

      return order;
    });

    /* Stok dan angka terjual ikut berubah, jadi katalog yang di-cache sudah
       basi sejak baris di atas. */
    lupakan();
    res.status(201).json({ pesanan: pesananWire(dibuat) });
  })
);

/* --- Tindakan pembeli ------------------------------------------------------- */

/** Memuat pesanan milik pemanggil, atau menolak. Kepemilikan dari sesi. */
async function milikku(userId: string, id: string) {
  const o = await prisma.order.findFirst({ where: { id, userId }, include: denganItems });
  if (!o) throw galat(404, 'Pesanan itu tidak ada di riwayatmu.');
  return o;
}

rutaPesanan.get(
  '/:id',
  bungkus(async (req, res) => {
    await rapikanPesanan();
    res.json({ pesanan: pesananWire(await milikku(req.user!.id, req.params.id!)) });
  })
);

rutaPesanan.post(
  '/:id/bayar',
  bungkus(async (req, res) => {
    const o = await milikku(req.user!.id, req.params.id!);
    if (o.status !== 'BELUM_BAYAR') throw galat(409, 'Pesanan ini tidak sedang menunggu pembayaran.');
    if (o.batasBayar && o.batasBayar < new Date()) {
      throw galat(409, 'Batas waktu pembayarannya sudah lewat.');
    }

    const baru = await prisma.order.update({
      where: { id: o.id },
      data: { status: 'DIKEMAS', dibayar: new Date(), batasBayar: null },
      include: denganItems,
    });
    res.json({ pesanan: pesananWire(baru) });
  })
);

rutaPesanan.post(
  '/:id/batal',
  bungkus(async (req, res) => {
    const o = await milikku(req.user!.id, req.params.id!);
    if (o.status !== 'BELUM_BAYAR' && o.status !== 'DIKEMAS') {
      throw galat(409, 'Pesanan yang sudah dikirim tidak bisa dibatalkan.');
    }
    const alasan = String(req.body?.alasan || '').trim() || 'Dibatalkan pembeli.';

    const baru = await prisma.$transaction(async (tx) => {
      /* Barangnya kembali ke rak. Versi localStorage tidak melakukan ini karena
         tidak ada stok yang benar-benar dikurangi; di sini stoknya nyata, jadi
         pesanan batal yang tidak mengembalikannya akan menghabiskan katalog. */
      for (const i of o.items) {
        if (!i.productId) continue;
        await tx.product.update({
          where: { id: i.productId },
          data: { stok: { increment: i.qty }, terjual: { decrement: i.qty } },
        });
      }
      return tx.order.update({
        where: { id: o.id },
        data: { status: 'DIBATALKAN', alasanBatal: alasan, batasBayar: null },
        include: denganItems,
      });
    });

    lupakan();
    res.json({ pesanan: pesananWire(baru) });
  })
);

rutaPesanan.post(
  '/:id/terima',
  bungkus(async (req, res) => {
    const o = await milikku(req.user!.id, req.params.id!);
    if (o.status !== 'DIKIRIM') throw galat(409, 'Pesanan ini belum dalam perjalanan.');

    const baru = await prisma.order.update({
      where: { id: o.id },
      data: { status: 'SELESAI' },
      include: denganItems,
    });
    res.json({ pesanan: pesananWire(baru) });
  })
);

rutaPesanan.post(
  '/:id/pengembalian',
  bungkus(async (req, res) => {
    const o = await milikku(req.user!.id, req.params.id!);
    if (o.status !== 'SELESAI') throw galat(409, 'Pengembalian hanya bisa diajukan untuk pesanan yang sudah selesai.');

    const baru = await prisma.order.update({
      where: { id: o.id },
      data: { status: 'PENGEMBALIAN', alasanKembali: String(req.body?.alasan || '').trim() },
      include: denganItems,
    });
    res.json({ pesanan: pesananWire(baru) });
  })
);
