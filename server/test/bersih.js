/* Membereskan jejak yang ditinggalkan uji.

   Tanpa ini, tiap `npm test` menambah belasan pesanan, satu ulasan, dan satu
   produk nonaktif ke basis data yang sama yang dipakai demo — dan stok produk
   ikut turun permanen untuk pesanan uji yang tidak dibatalkan. Setelah
   beberapa kali jalan, halaman Pembelian penuh pesanan yang tidak berarti apa
   pun dan panel admin menunjukkan angka yang salah.

   Jalur pembersihannya sengaja lewat SQL langsung, bukan lewat API: tidak ada
   (dan tidak boleh ada) rute yang menghapus pesanan. Ini pekerjaan perkakas
   uji, bukan kemampuan aplikasi.

   Yang TIDAK disentuh: data seed. Pesanan NB-10234..NB-10240, akun demo, dan
   katalognya tetap utuh — hanya baris yang dicatat uji ini sendiri yang
   dihapus. */
import 'dotenv/config';
import pg from 'pg';

const pesananUji = new Set();
const produkUji = new Set();

export function catatPesanan(id) {
  if (id) pesananUji.add(id);
}
export function catatProduk(id) {
  if (id) produkUji.add(id);
}

export async function bersihkan() {
  if (!pesananUji.size && !produkUji.size) return;

  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
  const klien = await pool.connect();
  try {
    await klien.query('BEGIN');

    const ids = [...pesananUji];
    if (ids.length) {
      /* Stok dikembalikan hanya untuk pesanan yang BELUM dibatalkan: yang
         dibatalkan sudah mengembalikannya waktu dibatalkan, dan menambahkannya
         sekali lagi akan membuat stok naik melebihi angka semula. */
      /* Nama kolomnya camelCase dan HARUS dikutip: Prisma hanya memetakan nama
         TABEL lewat @@map, bukan nama fieldnya, jadi Postgres menyimpannya
         apa adanya — dan tanpa kutip, Postgres melipatnya jadi huruf kecil dan
         kolomnya "tidak ditemukan". */
      await klien.query(
        `UPDATE products p
            SET stok = p.stok + x.qty, terjual = GREATEST(0, p.terjual - x.qty)
           FROM (SELECT oi."productId" AS pid, SUM(oi.qty)::int AS qty
                   FROM order_items oi
                   JOIN orders o ON o.id = oi."orderId"
                  WHERE oi."orderId" = ANY($1)
                    AND o.status <> 'dibatalkan'
                    AND oi."productId" IS NOT NULL
                  GROUP BY oi."productId") AS x
          WHERE p.id = x.pid`,
        [ids]
      );
      /* Ulasannya dihapus LEBIH DULU, dan ini bukan kehati-hatian berlebih:
         relasi Review -> Order memakai onDelete: SetNull (supaya riwayat ulasan
         tidak ikut hilang kalau sebuah pesanan pernah dihapus), jadi menghapus
         pesanannya saja justru MENYISAKAN ulasannya dengan orderId null — dan
         ulasan ber-orderId null adalah bentuk ulasan bawaan katalog. Hasilnya:
         ulasan uji menyamar jadi ulasan seed dan menumpuk di halaman produk. */
      await klien.query('DELETE FROM reviews WHERE "orderId" = ANY($1)', [ids]);

      /* order_items ikut terhapus lewat onDelete: Cascade. */
      await klien.query('DELETE FROM orders WHERE id = ANY($1)', [ids]);
    }

    if (produkUji.size) {
      await klien.query('DELETE FROM products WHERE id = ANY($1)', [[...produkUji]]);
    }

    await klien.query('COMMIT');
    console.log(
      `[bersih] ${ids.length} pesanan uji dan ${produkUji.size} produk uji dihapus, stoknya dikembalikan.`
    );
  } catch (e) {
    await klien.query('ROLLBACK').catch(() => {});
    console.error('[bersih] gagal membersihkan jejak uji:', e instanceof Error ? e.message : e);
  } finally {
    klien.release();
    await pool.end();
  }

  pesananUji.clear();
  produkUji.clear();
}

/**
 * Memundurkan tenggat bayar sebuah pesanan ke masa lalu, supaya sapuan tenggat
 * memungutnya pada putaran berikutnya.
 *
 * Lewat SQL langsung dan bukan lewat API, dan memang tidak boleh ada rutenya:
 * tidak seorang pun — pembeli maupun admin — berhak memajukan jam pesanan
 * orang lain. Ini alat uji, bukan kemampuan aplikasi.
 */
export async function kedaluwarsakan(orderId) {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
  try {
    await pool.query(
      `UPDATE orders SET "batasBayar" = now() - interval '1 minute' WHERE id = $1`,
      [orderId]
    );
  } finally {
    await pool.end();
  }
}
