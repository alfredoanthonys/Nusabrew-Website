/* ==========================================================================
   NusaBrew — Keranjang
   Satu sumber kebenaran untuk isi keranjang (PRD.md prinsip 3, F5).
   Badge navbar, mini keranjang, halaman keranjang, dan ringkasan checkout
   semuanya membaca dari sini. Tidak ada total yang ditulis manual di HTML.

   Keranjangnya sekarang ada di basis data, satu baris per (pengguna, produk).
   Yang dibaca berkas ini adalah salinannya di memori (NB.data.keranjang) yang
   diisi NB.bootstrap() — jadi seluruh pembacaan di bawah tetap SINKRON, persis
   seperti waktu isinya masih di localStorage. Yang berubah cuma penulisannya.

   Pola penulisannya sama di semua metode: salinan lokal diubah lebih dulu
   supaya layar langsung bereaksi, permintaannya menyusul, lalu jawaban server
   menggantikan salinan itu. Metode yang menulis mengembalikan Promise, tapi
   TIDAK harus ditunggu — pemanggil yang cuma menekan tombol boleh
   mengabaikannya, dan galatnya sudah ditampilkan lewat toast dari sini.

   Butuh: store.js, storage.js, data.js
   ========================================================================== */

const Cart = {
  /** @returns {{productId: string, qty: number, pilih: boolean}[]} */
  items() {
    /* Keranjang menempel pada akun: tanpa sesi ia selalu kosong — badge, mini
       keranjang, dan halaman keranjang ikut kosong. Isinya tidak dibuang,
       hanya tidak terbaca, jadi barangnya kembali begitu pemiliknya masuk. */
    if (!Session.isIn()) return [];
    /* Baris yang produknya tidak ada di katalog dibuang: produk bisa saja
       dinonaktifkan admin sesudah masuk keranjang. */
    return NB.data.keranjang.filter(i => i && getProduk(i.productId));
  },

  /** Baris keranjang yang sudah digabung dengan data produknya. */
  detailed() {
    return this.items().map(i => {
      const p = getProduk(i.productId);
      return { ...i, produk: p, subtotal: p.harga * i.qty };
    });
  },

  /* Baris yang centangnya menyala — inilah yang benar-benar dibayar. Semua
     uang di halaman keranjang dan checkout dihitung dari sini, bukan dari
     seluruh isi keranjang. */
  dipilih() { return this.detailed().filter(l => l.pilih); },

  /* Jumlah seluruh barang di keranjang. Dipakai badge navbar: badge menghitung
     isi keranjang, bukan isi tagihan, jadi ia tidak ikut turun saat centang
     dilepas. */
  count() { return this.items().reduce((n, i) => n + i.qty, 0); },

  /* Jumlah barang yang tercentang — angka yang muncul di baris Subtotal. */
  countDipilih() { return this.items().reduce((n, i) => n + (i.pilih ? i.qty : 0), 0); },

  subtotal() { return this.dipilih().reduce((n, l) => n + l.subtotal, 0); },

  /* Tarif per kiriman, bukan per pesanan: tiap produk berangkat dari kebun
     petaninya sendiri, dan di checkout jenis pengirimannya pun dipilih satu
     per satu. Angka di halaman keranjang karena itu memakai tarif baku untuk
     tiap baris — persis yang ditagih kalau pembeli tidak mengubah apa pun di
     checkout. Yang menghitung tagihan sungguhannya tetap server. */
  ongkir() {
    const lines = this.dipilih();
    if (!lines.length) return 0;
    if (this.subtotal() >= ONGKIR_GRATIS) return 0;
    return getPengiriman(PENGIRIMAN_BAKU).tarif * lines.length;
  },

  total() { return this.subtotal() + this.ongkir(); },

  isEmpty() { return this.items().length === 0; },

  /* Beda dengan isEmpty(): keranjang boleh berisi tapi tidak ada satu pun yang
     dicentang. Dalam keadaan itu tombol checkout dimatikan. */
  adaPilihan() { return this.items().some(i => i.pilih); },

  semuaDipilih() {
    const items = this.items();
    return items.length > 0 && items.every(i => i.pilih);
  },

  /* --- Penulisan --------------------------------------------------------- */

  setPilih(productId, on) {
    return NB.tulis('keranjang',
      list => list.map(i => (i.productId === productId ? { ...i, pilih: !!on } : i)),
      () => API.patch('/keranjang/' + encodeURIComponent(productId), { pilih: !!on })
    ).catch(e => NB.keluhkan(e, 'Gagal mengubah centang barang.'));
  },

  setPilihSemua(on) {
    return NB.tulis('keranjang',
      list => list.map(i => ({ ...i, pilih: !!on })),
      () => API.post('/keranjang/pilih', { pilih: !!on })
    ).catch(e => NB.keluhkan(e, 'Gagal mengubah centang barang.'));
  },

  /**
   * Menambah produk; kalau sudah ada, kuantitasnya ditambah, bukan baris baru.
   *
   * Nilai kembaliannya SINKRON dan tetap sama dengan versi lama —
   * true | 'stok' | 'masuk' | false — karena pemanggilnya memakainya untuk
   * memilih pesan yang muncul, langsung di dalam penangan klik. Pemeriksaan
   * stok di sini cuma untuk memilih pesan itu; yang benar-benar menentukan
   * tetap server, dan kalau keputusannya berbeda, jawaban server yang menang.
   *
   * @returns {true|'stok'|'masuk'|false}
   */
  add(productId, qty = 1) {
    if (!Session.isIn()) return 'masuk';

    const produk = getProduk(productId);
    if (!produk) return false;

    const lama = this.items().find(i => i.productId === productId);
    const diminta = (lama ? lama.qty : 0) + qty;
    const akhir = Math.min(diminta, produk.stok);

    NB.tulis('keranjang',
      list => lama
        ? list.map(i => (i.productId === productId ? { ...i, qty: akhir, pilih: true } : i))
        : [{ productId, qty: akhir, pilih: true }, ...list],
      () => API.post('/keranjang', { productId, qty })
    ).catch(e => NB.keluhkan(e, 'Gagal menambahkan barang ke keranjang.'));

    return akhir < diminta ? 'stok' : true;
  },

  setQty(productId, qty) {
    const produk = getProduk(productId);
    if (!produk) return;
    const bersih = Math.max(1, Math.min(produk.stok, Math.floor(qty) || 1));

    return NB.tulis('keranjang',
      list => list.map(i => (i.productId === productId ? { ...i, qty: bersih } : i)),
      () => API.patch('/keranjang/' + encodeURIComponent(productId), { qty: bersih })
    ).catch(e => NB.keluhkan(e, 'Gagal mengubah jumlah barang.'));
  },

  /**
   * Menambah beberapa produk sekaligus, dan MENUNGGU sampai semuanya tersimpan.
   *
   * Dipakai "Beli Lagi" di halaman profil, yang langsung berpindah ke halaman
   * keranjang sesudahnya. add() biasa mengembalikan nilai sinkron dan
   * membiarkan permintaannya berjalan di latar; kalau halamannya keburu
   * berpindah, permintaan itu ikut dibatalkan peramban dan sebagian barang
   * tidak pernah sampai ke keranjang.
   *
   * @param {{productId: string, qty: number}[]} daftar
   * @returns {Promise<{ok: boolean, adaYangDipotong: boolean}>}
   */
  async tambahBanyak(daftar) {
    if (!Session.isIn()) return { ok: false, adaYangDipotong: false };

    let adaYangDipotong = false;
    let ok = true;
    /* Berurutan, bukan Promise.all: tiap permintaan menjawab dengan seluruh
       isi keranjang, dan dua jawaban yang tiba bersamaan akan saling menimpa —
       yang terakhir menang, dan barang dari yang lain hilang dari salinan
       lokal sampai halaman dimuat ulang. */
    for (const { productId, qty } of daftar) {
      try {
        const jawab = await NB.tulis('keranjang', null,
          () => API.post('/keranjang', { productId, qty }));
        if (jawab && jawab.dipotong) adaYangDipotong = true;
      } catch {
        ok = false;
      }
    }
    return { ok, adaYangDipotong };
  },

  remove(productId) {
    return NB.tulis('keranjang',
      list => list.filter(i => i.productId !== productId),
      () => API.hapus('/keranjang/' + encodeURIComponent(productId))
    ).catch(e => NB.keluhkan(e, 'Gagal menghapus barang dari keranjang.'));
  },

  clear() {
    return NB.tulis('keranjang',
      () => [],
      () => API.hapus('/keranjang')
    ).catch(e => NB.keluhkan(e, 'Gagal mengosongkan keranjang.'));
  }
};
