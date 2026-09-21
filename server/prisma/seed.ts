/* Mengisi basis data: katalog dari seed-data.json, plus keadaan demo.
   Jalankan lewat `npm run db:seed`, atau `npm run db:reset` untuk membangun
   ulang dari nol.

   Bagian demo bukan pelengkap — itu inti berkas ini. Basis data yang baru
   dibuat membuat sebagian besar antarmuka pesanan tidak bisa dijangkau: di
   versi localStorage tidak pernah ada kode yang memindahkan pesanan dari
   'dikemas' ke 'dikirim', jadi dari peramban yang bersih tab Dikirim, tombol
   "Pesanan Diterima", status selesai, pengembalian, dan seluruh fitur ulasan
   tidak akan pernah muncul. Seed ini menaruh pesanan di keenam status supaya
   semuanya bisa ditunjukkan sejak detik pertama. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hash } from '@node-rs/argon2';
import { Kategori, MetodeBayar, Role, StatusPesanan } from '@prisma/client';
import { prisma } from '../src/lib/prisma.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed-data.json'), 'utf8'));

/* Harus sama dengan ONGKIR_GRATIS di js/cart.js. Nanti, saat checkout pindah
   ke server, ambang ini pindah ke satu tempat yang dibaca keduanya. */
const ONGKIR_GRATIS = 250_000;

/* Akun demo. Sengaja gampang diketik — ini basis data contoh, bukan produksi. */
const AKUN = {
  pembeli: { email: 'buyer@nusabrew.id', sandi: 'demo1234', nama: 'Pedro Wijaya' },
  admin: { email: 'admin@nusabrew.id', sandi: 'admin1234', nama: 'Admin NusaBrew' },
};

const hariLalu = (n: number) => new Date(Date.now() - n * 86_400_000);
const produkById = new Map<string, any>(data.produk.map((p: any) => [p.id, p]));
const petaniById = new Map<string, any>(data.petani.map((p: any) => [p.id, p]));
const kirimById = new Map<string, any>(data.pengiriman.map((p: any) => [p.id, p]));

async function bersihkan() {
  /* Urutannya mengikuti arah kunci asing: anak dulu, induk belakangan. */
  await prisma.review.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.address.deleteMany();
  await prisma.farmerPractice.deleteMany();
  await prisma.product.deleteMany();
  await prisma.farmer.deleteMany();
  await prisma.shippingOption.deleteMany();
  await prisma.counter.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
}

async function katalog() {
  for (const [urutPetani, p] of data.petani.entries()) {
    await prisma.farmer.create({
      data: {
        id: p.id,
        /* Urutan tampilnya = urutan di seed-data.json, yang berasal dari urutan
           asli di js/data.js. Beranda menampilkan empat petani PERTAMA, jadi
           tanpa ini yang muncul di sana ditentukan urutan baris yang kebetulan
           dikembalikan Postgres. */
        urutan: urutPetani,
        nama: p.nama,
        foto: p.foto,
        daerah: p.daerah,
        provinsi: p.provinsi,
        sejakTahun: p.sejakTahun,
        praktik: p.praktik,
        kutipan: p.kutipan,
        cerita: p.cerita,
        praktikDetail: {
          create: (p.praktikDetail ?? []).map((d: any, i: number) => ({
            judul: d.judul,
            teks: d.teks,
            urutan: i,
          })),
        },
      },
    });
  }

  await prisma.product.createMany({
    data: data.produk.map((p: any, i: number) => ({
      id: p.id,
      /* Sama alasannya dengan petani di atas: deretan unggulan di beranda,
         "produk serupa", dan rekomendasi keranjang semuanya mengambil beberapa
         yang pertama. createdAt tidak bisa dipakai — createMany menulis
         semuanya dengan stempel waktu yang sama. */
      urutan: i,
      nama: p.nama,
      kategori: p.kategori === 'kopi' ? Kategori.KOPI : Kategori.TEH,
      jenis: p.jenis,
      harga: p.harga,
      berat: p.berat,
      gambar: p.gambar,
      farmerId: p.petaniId,
      asal: p.asal,
      ketinggian: p.ketinggian,
      proses: p.proses,
      panen: p.panen,
      stok: p.stok,
      terjual: p.terjual,
      unggulan: !!p.unggulan,
      ringkas: p.ringkas,
      deskripsi: p.deskripsi,
      seduh: p.seduh,
      catatan: p.catatan ?? [],
    })),
  });

  await prisma.shippingOption.createMany({
    data: data.pengiriman.map((o: any, i: number) => ({
      id: o.id,
      nama: o.nama,
      estimasi: o.estimasi,
      tarif: o.tarif,
      urutan: i,
    })),
  });

  /* Nomor pesanan berikutnya. Dimulai dari 10233 supaya pesanan pertama yang
     dibuat pembeli menjadi NB-10234, sama seperti versi localStorage. Nilainya
     dinaikkan lagi di bawah setelah pesanan demo dibuat. */
  await prisma.counter.create({ data: { name: 'order', value: 10_233 } });
}

async function pengguna() {
  const pembeli = await prisma.user.create({
    data: {
      email: AKUN.pembeli.email,
      passwordHash: await hash(AKUN.pembeli.sandi),
      nama: AKUN.pembeli.nama,
      telepon: '081234567890',
      lahir: new Date('2003-05-17'),
      role: Role.BUYER,
      alamat: {
        create: [
          {
            nama: AKUN.pembeli.nama,
            telepon: '081234567890',
            alamat: 'Jl. Cihampelas No. 145, RT 03/RW 08',
            patokan: 'Seberang minimarket, pagar hijau',
            kota: 'Bandung',
            provinsi: 'Jawa Barat',
            kodepos: '40131',
            utama: true,
          },
          {
            nama: AKUN.pembeli.nama,
            telepon: '081234567890',
            alamat: 'Jl. Kaliurang KM 5 No. 22',
            kota: 'Sleman',
            provinsi: 'DI Yogyakarta',
            kodepos: '55281',
            utama: false,
          },
        ],
      },
    },
    include: { alamat: true },
  });

  const admin = await prisma.user.create({
    data: {
      email: AKUN.admin.email,
      passwordHash: await hash(AKUN.admin.sandi),
      nama: AKUN.admin.nama,
      role: Role.ADMIN,
    },
  });

  return { pembeli, admin };
}

/** Ulasan bawaan katalog: orderId null, jadi tanpa lencana "Pembeli terverifikasi". */
async function ulasanAwal() {
  await prisma.review.createMany({
    data: data.ulasanAwal.map((u: any) => ({
      productId: u.productId,
      orderId: null,
      userId: null,
      nama: u.nama,
      rating: u.rating,
      teks: u.teks,
      tanggal: new Date(u.tanggal),
    })),
  });
}

type Baris = { productId: string; qty: number; kirim?: string };

async function buatPesanan(opsi: {
  id: string;
  userId: string;
  alamat: any;
  status: StatusPesanan;
  umurHari: number;
  items: Baris[];
  pembayaran: MetodeBayar;
  bank?: string;
  batasBayar?: Date | null;
  dibayar?: Date | null;
  alasanBatal?: string;
  alasanKembali?: string;
}) {
  const items = opsi.items.map((b) => {
    const p = produkById.get(b.productId)!;
    const k = kirimById.get(b.kirim ?? data.pengirimanBaku)!;
    return {
      productId: p.id,
      nama: p.nama,
      harga: p.harga,
      qty: b.qty,
      gambar: p.gambar,
      petaniId: p.petaniId,
      petaniNama: petaniById.get(p.petaniId)!.nama,
      kirim: k.nama,
      kirimEstimasi: k.estimasi,
      kirimTarif: k.tarif,
    };
  });

  const subtotal = items.reduce((n, i) => n + i.harga * i.qty, 0);
  /* Ambang gratis ongkir berlaku untuk seluruh pesanan, jadi tarif tiap baris
     ikut nol — persis aturan yang dipakai checkout.js. */
  const gratis = subtotal >= ONGKIR_GRATIS;
  const barisFinal = items.map((i) => ({ ...i, kirimTarif: gratis ? 0 : i.kirimTarif }));
  const ongkir = barisFinal.reduce((n, i) => n + i.kirimTarif, 0);

  const a = opsi.alamat;
  return prisma.order.create({
    data: {
      id: opsi.id,
      userId: opsi.userId,
      status: opsi.status,
      tanggal: hariLalu(opsi.umurHari),
      createdAt: hariLalu(opsi.umurHari),
      subtotal,
      ongkir,
      total: subtotal + ongkir,
      pembayaran: opsi.pembayaran,
      bank: opsi.bank ?? null,
      batasBayar: opsi.batasBayar ?? null,
      dibayar: opsi.dibayar ?? null,
      alasanBatal: opsi.alasanBatal ?? null,
      alasanKembali: opsi.alasanKembali ?? null,
      kirimNama: a.nama,
      kirimEmail: AKUN.pembeli.email,
      kirimTelepon: a.telepon,
      kirimAlamat: a.alamat,
      kirimPatokan: a.patokan ?? null,
      kirimKota: a.kota,
      kirimProvinsi: a.provinsi,
      kirimKodepos: a.kodepos,
      items: { create: barisFinal },
    },
    include: { items: true },
  });
}

async function pesananDemo(pembeliId: string, alamat: any) {
  const BATAS = data.batasBayarMenit;

  /* 1 — Selesai dan sudah diulas: memunculkan lencana "Sudah diulas". */
  const selesaiDiulas = await buatPesanan({
    id: 'NB-10234', userId: pembeliId, alamat, status: StatusPesanan.SELESAI,
    umurHari: 21, pembayaran: MetodeBayar.QRIS, dibayar: hariLalu(21),
    items: [{ productId: 'kopi-gayo', qty: 2 }],
  });
  await prisma.review.create({
    data: {
      productId: 'kopi-gayo',
      orderId: selesaiDiulas.id,
      userId: pembeliId,
      nama: AKUN.pembeli.nama,
      rating: 5,
      teks: 'Baru pertama pesan langsung dari petani dan hasilnya jauh di atas dugaan. Aromanya masih kuat waktu bungkusnya dibuka, dan senang tahu ini dari kebun Pak Ridwan.',
      tanggal: hariLalu(14),
    },
  });

  /* 2 — Selesai TAPI belum diulas: ini yang dipakai memperagakan menulis
         ulasan langsung saat demo, dan yang memunculkan tombol "Beri Ulasan". */
  await buatPesanan({
    id: 'NB-10235', userId: pembeliId, alamat, status: StatusPesanan.SELESAI,
    umurHari: 9, pembayaran: MetodeBayar.TRANSFER_BANK, bank: 'BCA', dibayar: hariLalu(9),
    items: [{ productId: 'teh-hijau', qty: 1 }, { productId: 'teh-jasmine', qty: 2, kirim: 'hemat' }],
  });

  /* 3 — Dikirim: memunculkan tombol "Pesanan Diterima" dan pelacak di tahap 3. */
  await buatPesanan({
    id: 'NB-10236', userId: pembeliId, alamat, status: StatusPesanan.DIKIRIM,
    umurHari: 3, pembayaran: MetodeBayar.QRIS, dibayar: hariLalu(3),
    items: [{ productId: 'kopi-toraja', qty: 1, kirim: 'ekspres' }],
  });

  /* 4 — Dikemas: menunggu admin menandainya dikirim. */
  await buatPesanan({
    id: 'NB-10237', userId: pembeliId, alamat, status: StatusPesanan.DIKEMAS,
    umurHari: 1, pembayaran: MetodeBayar.COD,
    items: [{ productId: 'kopi-arabica', qty: 3 }],
  });

  /* 5 — Belum bayar, tenggatnya masih berjalan: hitungan mundur di halaman
         Pembelian benar-benar berdetak saat demo dibuka. */
  await buatPesanan({
    id: 'NB-10238', userId: pembeliId, alamat, status: StatusPesanan.BELUM_BAYAR,
    umurHari: 0, pembayaran: MetodeBayar.QRIS,
    batasBayar: new Date(Date.now() + BATAS * 60_000),
    items: [{ productId: 'teh-oolong', qty: 1 }],
  });

  /* 6 — Dibatalkan, dengan alasannya. */
  await buatPesanan({
    id: 'NB-10239', userId: pembeliId, alamat, status: StatusPesanan.DIBATALKAN,
    umurHari: 26, pembayaran: MetodeBayar.TRANSFER_BANK, bank: 'Mandiri',
    alasanBatal: 'Batas waktu pembayaran habis.',
    items: [{ productId: 'kopi-kintamani', qty: 1 }],
  });

  /* 7 — Pengembalian sedang ditinjau. */
  await buatPesanan({
    id: 'NB-10240', userId: pembeliId, alamat, status: StatusPesanan.PENGEMBALIAN,
    umurHari: 33, pembayaran: MetodeBayar.KARTU_KREDIT, dibayar: hariLalu(33),
    alasanKembali: 'Kemasan sobek waktu diterima dan sebagian bijinya tumpah.',
    items: [{ productId: 'teh-hitam', qty: 2 }],
  });

  /* Penghitung dimajukan melewati nomor yang sudah dipakai demo. */
  await prisma.counter.update({ where: { name: 'order' }, data: { value: 10_240 } });
}

/** Keranjang yang sudah berisi, jadi halaman Keranjang tidak kosong saat dibuka. */
async function keranjang(userId: string) {
  await prisma.cartItem.createMany({
    data: [
      { userId, productId: 'kopi-sindoro', qty: 1, pilih: true },
      { userId, productId: 'teh-putih', qty: 2, pilih: true },
      { userId, productId: 'kopi-robusta', qty: 1, pilih: false },
    ],
  });
}

async function main() {
  console.log('Mengosongkan tabel...');
  await bersihkan();

  console.log('Mengisi katalog...');
  await katalog();

  console.log('Membuat akun...');
  const { pembeli } = await pengguna();
  const utama = pembeli.alamat.find((a) => a.utama)!;

  console.log('Mengisi ulasan bawaan...');
  await ulasanAwal();

  console.log('Membuat pesanan demo...');
  await pesananDemo(pembeli.id, utama);

  console.log('Mengisi keranjang...');
  await keranjang(pembeli.id);

  /* --- Ringkasan --- */
  const [np, nf, nu, no, nk] = await Promise.all([
    prisma.product.count(), prisma.farmer.count(),
    prisma.review.count(), prisma.order.count(), prisma.cartItem.count(),
  ]);
  const perStatus = await prisma.order.groupBy({ by: ['status'], _count: true });

  console.log(`\n  ${nf} petani · ${np} produk · ${nu} ulasan · ${no} pesanan · ${nk} baris keranjang`);
  console.log('  pesanan per status: ' +
    perStatus.map((s) => `${s.status}=${s._count}`).join('  '));
  console.log(`\n  Masuk sebagai pembeli : ${AKUN.pembeli.email} / ${AKUN.pembeli.sandi}`);
  console.log(`  Masuk sebagai admin   : ${AKUN.admin.email} / ${AKUN.admin.sandi}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
