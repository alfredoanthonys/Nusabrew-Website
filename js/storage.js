/* ==========================================================================
   NusaBrew — Keadaan Pengguna
   Sesi, buku alamat, pesanan, dan ulasan. Semuanya sekarang tersimpan di
   server; berkas ini yang membacanya dari cache di memori (js/store.js) dan
   menuliskannya lewat API.

   Bentuk pembacaannya sengaja tidak berubah dari versi localStorage —
   `Orders.all()`, `Alamat.utama()`, `Reviews.exists()` tetap sinkron dan tetap
   mengembalikan objek dengan nama field yang sama, karena dipanggil dari
   dalam perulangan render. Yang berubah cuma penulisannya: semua async, dan
   yang menentukan boleh-tidaknya adalah server.

   localStorage masih dipakai untuk dua hal, keduanya kenyamanan murni:
   email "ingat saya", dan salinan data pengguna supaya header bisa digambar
   tanpa menunggu jaringan lebih dulu.

   Butuh: api.js, store.js
   ========================================================================== */

const NB_KEYS = {
  user:       'nusabrew.user',
  emailIngat: 'nusabrew.emailIngat'
};

const Storage = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      const val = JSON.parse(raw);
      return val === null || val === undefined ? fallback : val;
    } catch (e) {
      console.warn('[NusaBrew] gagal membaca penyimpanan:', key, e);
      return fallback;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn('[NusaBrew] gagal menulis penyimpanan:', key, e);
      return false;
    }
  },

  remove(key) {
    try { localStorage.removeItem(key); return true; }
    catch (e) { console.warn('[NusaBrew] gagal menghapus:', key, e); return false; }
  }
};

/* --- Sesi pengguna (PRD.md F8) -------------------------------------------
   Sesi yang sebenarnya ada di server: cookie httpOnly yang menunjuk ke satu
   baris di tabel `session`. Yang tersimpan di localStorage cuma SALINAN data
   pengguna, supaya renderHeader() punya sesuatu untuk digambar.

   Salinan itu tidak pernah menentukan apa pun. NB.bootstrap() menanyakan sesi
   yang sungguhan ke server di awal tiap halaman dan menimpanya lewat
   terapkan(); menyunting salinannya di localStorage tidak membuat siapa pun
   jadi masuk. */
const Session = {
  /** Salinan lokal — sinkron, jadi bisa dipanggil dari mana saja saat menggambar. */
  get() { return Storage.get(NB_KEYS.user, null); },

  isIn() { return this.get() !== null; },

  /** Menulis salinan lokal dan memberi tahu halaman.
   *  Namanya bukan login(): ini tidak membuat sesi apa pun. */
  simpan(user) {
    Storage.set(NB_KEYS.user, user);
    document.dispatchEvent(new CustomEvent('nb:session'));
  },

  /** Menyamakan salinan lokal dengan jawaban server. Dipanggil NB.bootstrap(). */
  terapkan(user) {
    if (JSON.stringify(this.get()) === JSON.stringify(user)) return false;
    if (user) Storage.set(NB_KEYS.user, user);
    else Storage.remove(NB_KEYS.user);
    document.dispatchEvent(new CustomEvent('nb:session'));
    return true;
  },

  /** Masuk. Melempar ApiError kalau ditolak — pemanggil yang menampilkannya. */
  async masuk(email, sandi) {
    let user;
    try {
      const res = await API.post('/auth/login', { email, sandi });
      user = res.user;
    } catch (e) {
      if (NB.isStaticMode || e.status === 0) {
        user = {
          id: 'demo-user',
          nama: (email && email.split('@')[0]) || 'Pengguna Demo',
          email: email || 'demo@nusabrew.id',
          role: email && email.includes('admin') ? 'admin' : 'buyer'
        };
      } else {
        throw e;
      }
    }
    this.simpan(user);
    /* Keranjang, alamat, dan pesanan milik akun ini belum ada di memori:
       halaman ini dimuat saat pemiliknya masih tamu. */
    await NB.segarkan();
    return user;
  },

  /** Daftar. Server langsung membuatkan sesinya juga. */
  async daftar(data) {
    let user;
    try {
      const res = await API.post('/auth/register', data);
      user = res.user;
    } catch (e) {
      if (NB.isStaticMode || e.status === 0) {
        user = {
          id: 'demo-user-' + Date.now(),
          nama: data.nama || 'Pengguna Baru',
          email: data.email,
          role: 'buyer'
        };
      } else {
        throw e;
      }
    }
    this.simpan(user);
    await NB.segarkan();
    return user;
  },

  /** Keluar. Sesi di server dihapus lebih dulu, baru salinan lokalnya. */
  async keluar() {
    try { await API.post('/auth/logout'); }
    catch { /* Abaikan bila server offline */ }
    finally {
      Storage.remove(NB_KEYS.user);
      /* Data akun sebelumnya dibuang dari memori juga. Tanpa ini, badge
         keranjang di halaman yang sama masih menghitung barang milik orang
         yang baru saja keluar. */
      NB.data.keranjang = [];
      NB.data.alamat = [];
      NB.data.pesanan = [];
      document.dispatchEvent(new CustomEvent('nb:session'));
      document.dispatchEvent(new CustomEvent('nb:cart'));
      document.dispatchEvent(new CustomEvent('nb:orders'));
    }
  },

  /** Menyunting biodata sendiri. */
  async ubah(patch) {
    let user;
    try {
      const res = await API.patch('/auth/profil', patch);
      user = res.user;
    } catch (e) {
      if (NB.isStaticMode || e.status === 0) {
        user = { ...(this.get() || {}), ...patch };
      } else {
        throw e;
      }
    }
    this.simpan(user);
    return user;
  },

  /** Mengunggah foto profil. `berkas` adalah File dari <input type="file">. */
  async unggahFoto(berkas) {
    const fd = new FormData();
    fd.append('foto', berkas);
    try {
      const { user } = await API.unggah('/auth/profil/foto', fd);
      this.simpan(user);
      return user;
    } catch (e) {
      if (NB.isStaticMode || e.status === 0) {
        return this.get();
      }
      throw e;
    }
  }
};

/* --- Buku alamat pengiriman (dipakai checkout) ---------------------------
   Pembeli boleh menyimpan lebih dari satu alamat dan memilih salah satunya
   saat checkout. Persis satu alamat berstatus utama, dan yang menjaga aturan
   itu sekarang server — Postgres tidak bisa memaksakannya lewat batasan biasa,
   jadi rute alamat menegakkannya di dalam transaksi. */
const Alamat = {
  all() { return NB.data.alamat; },
  get(id) { return this.all().find(a => a.id === id) || null; },

  /** Alamat yang dipakai kalau pembeli belum memilih sendiri. */
  utama() {
    const list = this.all();
    return list.find(a => a.utama) || list[0] || null;
  },

  /** @returns {Promise<object>} alamat yang baru tersimpan */
  async add(data) {
    const { alamat } = await API.post('/alamat', data);
    NB.data.alamat = alamat;
    NB.umumkan('alamat');
    /* Yang baru selalu yang terakhir: rutenya mengurutkan menurut waktu buat. */
    return alamat[alamat.length - 1];
  },

  async update(id, data) {
    const { alamat } = await API.patch('/alamat/' + encodeURIComponent(id), data);
    NB.data.alamat = alamat;
    NB.umumkan('alamat');
    return alamat.find(a => a.id === id) || null;
  },

  async setUtama(id) {
    const { alamat } = await API.post(`/alamat/${encodeURIComponent(id)}/utama`);
    NB.data.alamat = alamat;
    NB.umumkan('alamat');
  },

  async hapus(id) {
    const { alamat } = await API.hapus('/alamat/' + encodeURIComponent(id));
    NB.data.alamat = alamat;
    NB.umumkan('alamat');
  }
};

/* --- Pesanan -------------------------------------------------------------
   Status pesanan: belum-bayar → dikemas → dikirim → selesai, dengan dua jalur
   keluar: dibatalkan dan pengembalian. Yang menulis 'dikirim' adalah admin
   atau tugas terjadwal di server — di versi localStorage transisi itu tidak
   pernah ada, jadi pesanan mentok di 'dikemas' dan seluruh fitur ulasan tidak
   pernah bisa dijangkau. */
const Orders = {
  all() {
    /* Tenggat bayar ditegakkan server (tugas terjadwal tiap menit, dan sekali
       lagi tiap kali /api/bootstrap dipanggil). Tapi hitungan mundur di layar
       berjalan per detik, jadi ada celah sampai satu menit ketika kartunya
       sudah menunjukkan 00:00 sementara statusnya belum berubah. Di celah itu
       kartunya digambar sebagai batal — dan permintaan penyegaran dikirim,
       supaya alasannya ikut benar begitu jawabannya tiba. */
    const now = Date.now();
    let basi = false;
    const list = NB.data.pesanan.map(o => {
      if (o.status === 'belum-bayar' && o.batasBayar && new Date(o.batasBayar).getTime() < now) {
        basi = true;
        return { ...o, status: 'dibatalkan', alasanBatal: 'Batas waktu pembayaran habis.' };
      }
      return o;
    });
    if (basi) this._mintaSegar();
    return list;
  },

  /* Satu permintaan saja, bukan satu tiap kali daftarnya digambar ulang —
     Orders.all() dipanggil tiap detik selama hitungan mundur berjalan. */
  _mintaSegar() {
    if (this._menunggu) return;
    this._menunggu = true;
    setTimeout(() => {
      this._menunggu = false;
      NB.tarikUlang('pesanan');
    }, 1500);
  },

  get(id) { return this.all().find(o => o.id === id) || null; },

  /* Tindakan pembeli atas pesanannya. Masing-masing cuma meneruskan ke server;
     yang memeriksa status DAN kepemilikan ada di sana. Tombol yang salah
     tampil paling jauh menghasilkan pesan galat, bukan data yang salah. */
  async _aksi(id, jalur) {
    if (NB.isStaticMode) {
      const target = NB.data.pesanan.find(o => o.id === id);
      if (target) {
        if (jalur === 'bayar') target.status = 'dikemas';
        else if (jalur === 'batal') target.status = 'dibatalkan';
        else if (jalur === 'terima') target.status = 'selesai';
        Storage.set('nusabrew.demo_pesanan', NB.data.pesanan);
        NB.umumkan('pesanan');
        return target;
      }
    }
    const { pesanan } = await API.post(`/pesanan/${encodeURIComponent(id)}/${jalur}`);
    NB.data.pesanan = NB.data.pesanan.map(o => (o.id === pesanan.id ? pesanan : o));
    NB.umumkan('pesanan');
    return pesanan;
  },

  bayar(id)  { return this._aksi(id, 'bayar'); },
  batal(id)  { return this._aksi(id, 'batal'); },
  terima(id) { return this._aksi(id, 'terima'); },
  ajukanPengembalian(id) { return this._aksi(id, 'pengembalian'); },

  /** Membuat pesanan dari barang tercentang di keranjang. Server yang
   *  menghitung seluruh angkanya dan yang memberi nomor pesanannya. */
  async buat(pilihan) {
    if (NB.isStaticMode) {
      const now = new Date();
      const items = Cart.dipilih().map(l => ({
        productId: l.produk.id,
        namaProduk: l.produk.nama,
        gambar: l.produk.gambar,
        qty: l.qty,
        harga: l.produk.harga,
        subtotal: l.subtotal,
        petaniId: l.produk.petaniId,
        pengiriman: pilihan.pengiriman && pilihan.pengiriman[l.produk.id] ? pilihan.pengiriman[l.produk.id] : 'reguler'
      }));
      const subtotal = Cart.subtotal();
      const ongkir = Cart.ongkir();
      const total = subtotal + ongkir;
      const pesanan = {
        id: 'NB-' + Date.now().toString().slice(-6),
        tanggal: now.toISOString(),
        status: pilihan.metodeBayar === 'qris' || pilihan.metodeBayar === 'va' ? 'belum-bayar' : 'dikemas',
        batasBayar: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        metodeBayar: pilihan.metodeBayar || 'qris',
        alamatPengiriman: Alamat.get(pilihan.alamatId) || Alamat.utama() || {},
        items,
        subtotal,
        ongkir,
        total
      };
      NB.data.pesanan = [pesanan, ...NB.data.pesanan];
      Storage.set('nusabrew.demo_pesanan', NB.data.pesanan);
      NB.data.keranjang = NB.data.keranjang.filter(i => !i.pilih);
      Storage.set('nusabrew.demo_keranjang', NB.data.keranjang);
      NB.umumkan('pesanan');
      NB.umumkan('keranjang');
      return pesanan;
    }

    const { pesanan } = await API.post('/pesanan', pilihan);
    NB.data.pesanan = [pesanan, ...NB.data.pesanan];
    /* Baris yang tercentang sudah dihapus server sebagai bagian dari transaksi
       yang sama; salinan lokalnya menyusul. */
    NB.data.keranjang = NB.data.keranjang.filter(i => !i.pilih);
    NB.umumkan('pesanan');
    NB.umumkan('keranjang');
    return pesanan;
  }
};

/* --- Ulasan ---------------------------------------------------------------
   ULASAN di data.js berisi SEMUANYA. Yang di sini cuma yang lahir dari
   pembelian sungguhan — pasangannya getUlasanAwal(), yang mengembalikan yang
   tanpa nomor pesanan. Halaman produk menggabungkan keduanya dan memberi
   lencana "Pembeli terverifikasi" hanya pada yang punya orderId. */
const Reviews = {
  all() { return ULASAN.filter(r => r.orderId); },
  forProduct(productId) { return this.all().filter(r => r.productId === productId); },

  /** Apakah satu produk dalam satu pesanan sudah pernah diulas. */
  exists(orderId, productId) {
    return ULASAN.some(r => r.orderId === orderId && r.productId === productId);
  },

  async add(review) {
    if (NB.isStaticMode) {
      const ulasan = {
        id: 'demo-rev-' + Date.now(),
        ...review,
        tanggal: new Date().toISOString(),
        userName: (Session.get() || {}).nama || 'Pembeli Terverifikasi'
      };
      ULASAN = [ulasan, ...ULASAN];
      return ulasan;
    }
    const { ulasan } = await API.post('/ulasan', review);
    ULASAN = [ulasan, ...ULASAN];
    return ulasan;
  }
};
