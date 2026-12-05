/* ==========================================================================
   NusaBrew — Sambungan ke Server (cache di memori)

   Masalah yang dipecahkan berkas ini: seluruh js/*.js membaca datanya secara
   SINKRON, dari dalam perulangan render. `getProduk(id)` dipanggil di tengah
   template string; `Orders.all()` dipanggil saat menyusun kartu pesanan. Kalau
   tiap pembacaan itu jadi permintaan jaringan sendiri, ke-13 modul halaman
   harus ditulis ulang jadi async — dan itu berarti menulis ulang hampir
   seluruh front-end yang sudah jadi.

   Jalan keluarnya: satu permintaan di awal halaman yang mengambil SEMUANYA
   sekaligus, lalu disimpan di memori. Pembacanya tetap sinkron persis seperti
   dulu. Yang async cuma penulisannya.

       document.addEventListener('DOMContentLoaded', async () => {
         await NB.bootstrap();     // <- satu baris ini, di tiap halaman
         initChrome('shop.html');
         ...
       });

   Penulisan memakai pola yang sama di mana-mana (lihat NB.tulis): ubah
   salinan lokal lebih dulu supaya layar langsung bereaksi, kirim ke server,
   lalu ganti salinan lokal dengan jawaban server. Kalau permintaannya gagal,
   salinan lokal ditarik ulang dari server — bukan ditambal balik dengan
   tebakan. Yang tampil di layar selalu berakhir sama dengan yang tersimpan.

   Butuh: api.js, data.js, storage.js
   ========================================================================== */

const NB = {
  /** Sudah pernah selesai memuat? Dipakai penulis untuk menolak jalan duluan. */
  siap: false,

  /* Keadaan milik pengguna. storage.js dan cart.js membacanya lewat NB.data,
     bukan lewat localStorage lagi. */
  data: {
    keranjang: [],   /* [{ productId, qty, pilih }] */
    alamat: [],      /* [{ id, nama, telepon, alamat, patokan, kota, provinsi, kodepos, utama }] */
    pesanan: []      /* [{ id, tanggal, status, items, ... }] */
  },

  _janji: null,

  /**
   * Mengambil seluruh keadaan awal halaman. Aman dipanggil berkali-kali:
   * panggilan kedua dan seterusnya menunggu janji yang sama.
   * @returns {Promise<boolean>} true bila datanya benar-benar datang
   */
  bootstrap() {
    if (!this._janji) this._janji = this._muat();
    return this._janji;
  },

  /** Mengambil ulang semuanya dari nol, mis. sesudah masuk atau keluar. */
  segarkan() {
    this._janji = null;
    return this.bootstrap();
  },

  isStaticMode: false,

  /** Alamat versi lengkap (server + basis data) di Render. Ganti di sini saja
   *  kalau Render memberi nama lain. Dipakai banner mode demo di ui.js. */
  URL_LIVE: 'https://nusabrew.onrender.com',

  async _muat() {
    let d;
    try {
      d = await API.get('/bootstrap');
    } catch (e) {
      /* Bila server API tidak tersedia (misal di-host statis di GitHub Pages / Vercel untuk portofolio),
         muat data demo statis dari data/bootstrap.json agar UI/UX tetap berfungsi penuh. */
      try {
        const fallbackRes = await fetch('data/bootstrap.json');
        if (fallbackRes.ok) {
          d = await fallbackRes.json();
          this.isStaticMode = true;
          /* Sama seperti server: pengunjung datang sebagai tamu, dan keranjang,
             alamat, serta pesanan milik masing-masing akun. Tidak ada yang
             dimasukkan otomatis — masuk lewat halaman Masuk dengan akun demo. */
          d.user = DemoLokal.sesiSah();
          Session.terapkan(d.user);   /* buang sesi lama yang akunnya tidak ada */
          d.keranjang = DemoLokal.baca('keranjang', []);
          d.alamat = DemoLokal.baca('alamat', d.user ? [
            {
              id: 'demo-addr-1',
              nama: d.user.nama || 'Budi Santoso',
              telepon: d.user.telepon || '08123456789',
              alamat: 'Jl. Melati No. 12, RT 01 / RW 04',
              patokan: 'Pagar hitam depan pos satpam',
              kota: 'Jakarta Selatan',
              provinsi: 'DKI Jakarta',
              kodepos: '12190',
              utama: true
            }
          ] : []);
          d.pesanan = DemoLokal.baca('pesanan', []);
        } else {
          throw e;
        }
      } catch (errFallback) {
        console.error('[NusaBrew] gagal memuat data dari server:', e);
        if (typeof Toast !== 'undefined') {
          Toast.error('Gagal memuat data dari server. Coba muat ulang halamannya, ya.');
        }
        this.siap = false;
        return false;
      }
    }

    PRODUK = d.produk || [];
    PETANI = d.petani || [];
    ULASAN = d.ulasan || [];
    if (d.pengiriman && d.pengiriman.length) PENGIRIMAN = d.pengiriman;

    /* Aturan yang menentukan angka di layar diambil dari server, supaya tidak
       bisa berbeda dari aturan yang dipakai menagih. */
    if (d.konfigurasi) {
      ONGKIR_GRATIS     = d.konfigurasi.ongkirGratis;
      PENGIRIMAN_BAKU   = d.konfigurasi.pengirimanBaku;
      BATAS_BAYAR_MENIT = d.konfigurasi.batasBayarMenit;
    }

    this.data.keranjang = d.keranjang || [];
    this.data.alamat    = d.alamat || [];
    this.data.pesanan   = d.pesanan || [];

    /* Sesi ikut datang di jawaban yang sama, jadi tidak perlu permintaan
       /auth/me terpisah — dan header tidak perlu digambar dua kali. */
    Session.terapkan(d.user || null);

    this.siap = true;
    return true;
  },

  /**
   * Menjalankan satu penulisan ke server dan menjaga salinan lokal tetap benar.
   *
   * @param {string}   kunci   'keranjang' | 'alamat' | 'pesanan'
   * @param {Function} ubahLokal  perubahan optimistis; boleh null
   * @param {Function} kirim      () => Promise<jawaban server>
   * @param {Function} [baca]     mengambil larik baru dari jawaban server
   * @returns {Promise<any>} jawaban server; melempar ApiError kalau ditolak
   */
  async tulis(kunci, ubahLokal, kirim, baca) {
    const sebelum = this.data[kunci];
    if (ubahLokal) {
      this.data[kunci] = ubahLokal(sebelum.slice());
      NB.umumkan(kunci);
    }

    if (this.isStaticMode) {
      // Dalam mode statis tanpa server, simpan langsung ke localStorage demo
      DemoLokal.simpan(kunci, this.data[kunci]);
      return { [kunci]: this.data[kunci] };
    }

    try {
      const jawab = await kirim();
      const baru = baca ? baca(jawab) : jawab && jawab[kunci];
      if (Array.isArray(baru)) { this.data[kunci] = baru; NB.umumkan(kunci); }
      return jawab;
    } catch (e) {
      /* Perubahan optimistisnya dibatalkan dengan cara MEMBACA ULANG dari
         server, bukan dengan mengembalikan salinan lama: kalau yang menolak
         adalah aturan server (stok habis, alamat terhapus di tab lain), maka
         salinan lama itu sendiri sudah ikut salah. */
      if (ubahLokal) { this.data[kunci] = sebelum; NB.umumkan(kunci); }
      this.tarikUlang(kunci);
      throw e;
    }
  },

  /** Mengambil ulang satu bagian saja, tanpa memuat seluruh katalog lagi. */
  async tarikUlang(kunci) {
    const jalur = { keranjang: '/keranjang', alamat: '/alamat', pesanan: '/pesanan' }[kunci];
    if (!jalur || !Session.isIn()) return;
    try {
      const d = await API.get(jalur);
      if (Array.isArray(d[kunci])) { this.data[kunci] = d[kunci]; NB.umumkan(kunci); }
    } catch { /* tetap pakai yang ada; permintaan berikutnya akan mencoba lagi */ }
  },

  /* Nama peristiwanya dipertahankan apa adanya — 'nb:cart', 'nb:orders',
     'nb:alamat' — karena halaman-halaman sudah mendengarkannya sejak versi
     localStorage. */
  umumkan(kunci) {
    const nama = { keranjang: 'nb:cart', alamat: 'nb:alamat', pesanan: 'nb:orders' }[kunci];
    if (nama) document.dispatchEvent(new CustomEvent(nama));
  },

  /** Menampilkan galat dari server dengan cara yang sama di seluruh situs. */
  keluhkan(e, cadangan) {
    const pesan = (e && e.message) || cadangan || 'Ada yang bermasalah. Coba lagi sebentar lagi.';
    if (typeof Toast !== 'undefined') Toast.error(pesan);
    else console.error('[NusaBrew]', pesan);
  }
};
