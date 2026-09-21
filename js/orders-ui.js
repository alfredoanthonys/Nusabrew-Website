/* ==========================================================================
   NusaBrew — Komponen Pesanan (dipakai bersama)
   Pil status, pelacak 4 tahap, baris barang, dan rincian biaya. Dipakai oleh
   order-success.html, order-detail.html, dan profile.html (PRD.md F7).
   ========================================================================== */

/* Empat tahap yang dilewati pesanan normal. Dibatalkan dan pengembalian tidak
   ada di sini: keduanya keluar dari jalur, jadi pelacaknya diganti keterangan. */
const TAHAP = [
  /* Label tahapnya "Pembayaran", bukan "Belum Bayar": begitu tahap ini lewat,
     pelacaknya menceritakan apa yang sudah terjadi, bukan status yang usang.
     Pil status di kepala halaman yang memakai kata "Belum Bayar". */
  { kunci: 'belum-bayar', label: 'Pembayaran', ikon: 'clock' },
  { kunci: 'dikemas',     label: 'Dikemas',     ikon: 'box' },
  { kunci: 'dikirim',     label: 'Dikirim',     ikon: 'truck' },
  { kunci: 'selesai',     label: 'Selesai',     ikon: 'check' }
];

/* Semua status, termasuk yang di luar jalur pelacak. */
const LABEL_STATUS = {
  'belum-bayar':  'Belum Bayar',
  'dikemas':      'Dikemas',
  'dikirim':      'Dikirim',
  'selesai':      'Selesai',
  'dibatalkan':   'Dibatalkan',
  'pengembalian': 'Pengembalian'
};

const LABEL_BAYAR = {
  'qris':          'QRIS',
  'transfer-bank': 'Transfer Bank',
  'kartu-kredit':  'Kartu Kredit',
  'cod':           'Bayar di Tempat (COD)'
};

/* --- Tenggat pembayaran --------------------------------------------------
   Dipakai halaman Pembelian (kartu pesanan) dan halaman Pembayaran, jadi
   tinggal di sini, bukan di salah satunya. Angka tenggatnya sendiri datang
   dari server lewat /api/bootstrap — halaman ini cuma membaca `batasBayar`
   milik pesanannya. */

/** Sisa waktu bayar dalam milidetik; 0 kalau sudah lewat atau tidak ada. */
function sisaBayar(pesanan) {
  if (!pesanan || !pesanan.batasBayar) return 0;
  return Math.max(0, new Date(pesanan.batasBayar).getTime() - Date.now());
}

/** 125000 -> "02:05" */
function jamMundur(ms) {
  const total = Math.floor(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/* Kode bank untuk nomor virtual account. Angkanya kode bank Indonesia yang
   sungguhan, jadi nomor yang tampil punya bentuk yang benar-benar dikenali
   pembeli — bukan deretan angka acak. */
const KODE_BANK = { BCA: '014', Mandiri: '008', BRI: '002', BNI: '009' };

/**
 * Nomor virtual account untuk satu pesanan.
 *
 * Diturunkan dari nomor pesanannya, bukan diacak: nomor yang sama harus tampil
 * setiap kali halaman dibuka, dan pembeli mungkin menyalinnya sekarang lalu
 * membayarnya nanti dari aplikasi bank.
 */
function nomorVA(pesanan) {
  const kode = KODE_BANK[pesanan.bank] || '014';
  const angka = String(pesanan.id).replace(/\D/g, '') || '0';
  return kode + angka.padStart(11, '0');
}

/** Metode pembayaran beserta banknya, mis. "Transfer Bank · BCA". */
function labelBayar(pesanan) {
  const dasar = LABEL_BAYAR[pesanan.pembayaran] || pesanan.pembayaran;
  return pesanan.bank ? `${dasar} · ${pesanan.bank}` : dasar;
}

/** Pil status berwarna sesuai tahapnya. */
function statusBadge(status) {
  const kelas = status === 'selesai' ? 'badge--success'
    : status === 'dibatalkan' ? 'badge--low'
    : status === 'pengembalian' ? 'badge--neutral'
    : 'badge--mitra';
  return `<span class="badge ${kelas}">${esc(LABEL_STATUS[status] || status)}</span>`;
}

/** Pelacak 4 tahap. Tanggal tiap tahap diturunkan dari tanggal pesanan. */
function trackerHTML(pesanan) {
  /* Pesanan yang batal atau sedang dikembalikan tidak punya tahap berikutnya;
     yang berguna dibaca justru alasannya. */
  if (pesanan.status === 'dibatalkan' || pesanan.status === 'pengembalian') {
    const pesan = pesanan.status === 'dibatalkan'
      ? (pesanan.alasanBatal || 'Pesanan ini dibatalkan.')
      : 'Pengajuan pengembalian sedang kami tinjau. Hasilnya dikabari lewat email.';
    return `<p class="order-luar">${icon('alert')} <span>${esc(pesan)}</span></p>`;
  }

  const idx = TAHAP.findIndex(t => t.kunci === pesanan.status);
  const mulai = new Date(pesanan.tanggal);

  return `<div class="tracker">${TAHAP.map((t, i) => {
    const kelas = i < idx ? 'is-done' : i === idx ? 'is-current' : '';
    const tgl = new Date(mulai); tgl.setDate(tgl.getDate() + i);
    const tampilTgl = i <= idx ? formatTanggal(tgl) : '—';
    return `<div class="tracker__step ${kelas}">
      <span class="tracker__dot">${icon(i <= idx ? 'check' : t.ikon)}</span>
      <div class="tracker__label">${t.label}</div>
      <div class="tracker__date">${tampilTgl}</div>
    </div>`;
  }).join('')}</div>`;
}

/** Daftar barang; tombol ulasan hanya muncul bila pesanan sudah sampai. */
function orderLinesHTML(pesanan, denganUlasan) {
  return pesanan.items.map(it => {
    const sudah = Reviews.exists(pesanan.id, it.productId);
    const petani = getPetani(it.petaniId);
    let aksi = '';
    if (denganUlasan && pesanan.status === 'selesai') {
      aksi = sudah
        ? `<span class="badge badge--success">${icon('check')} Sudah diulas</span>`
        : `<a class="btn btn--secondary btn--sm btn--pill"
             href="review.html?order=${encodeURIComponent(pesanan.id)}&product=${encodeURIComponent(it.productId)}">Beri Ulasan</a>`;
    }
    return `<div class="order-line">
      <img src="${esc(it.gambar)}" alt="" width="64" height="64">
      <div>
        <div><a href="product.html?id=${encodeURIComponent(it.productId)}">${esc(it.nama)}</a></div>
        <p class="order-line__meta">${petani ? esc(petani.nama) + ' · ' : ''}${it.qty} × ${formatRupiah(it.harga)}</p>
        ${/* Pesanan lama dibuat sebelum pengiriman dipilih per barang, jadi
             barisnya hanya muncul kalau datanya memang ada. */ ''}
        ${it.kirim ? `<p class="order-line__meta order-line__kirim">${icon('truck')}
          <span>${esc(it.kirim)}${it.kirimEstimasi ? ' · ' + esc(it.kirimEstimasi) : ''}</span></p>` : ''}
      </div>
      <div class="order-line__price t-num">${formatRupiah(it.harga * it.qty)}</div>
      ${aksi ? `<div class="order-line__act">${aksi}</div>` : ''}
    </div>`;
  }).join('');
}

function biayaHTML(pesanan) {
  return `
    <div class="summary__row"><span>Subtotal</span>
      <span class="t-num">${formatRupiah(pesanan.subtotal)}</span></div>
    <div class="summary__row"><span>Ongkos kirim</span>
      <span class="t-num">${pesanan.ongkir === 0 ? 'Gratis' : formatRupiah(pesanan.ongkir)}</span></div>
    <div class="summary__total"><span>Total</span>
      <strong class="t-num">${formatRupiah(pesanan.total)}</strong></div>`;
}

function tidakDitemukan($content) {
  $content.innerHTML = `<div class="empty">
    <span class="empty__icon">${icon('box')}</span>
    <h1>Pesanan tidak ditemukan</h1>
    <p>Pesanan yang kamu cari tidak ada di riwayat peramban ini.</p>
    <a class="btn btn--primary" href="profile.html#pembelian">Lihat Riwayat Pesanan</a>
  </div>`;
}

