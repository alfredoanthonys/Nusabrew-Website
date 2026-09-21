# NusaBrew — Design System

**Versi:** 2.2 (setelah implementasi)
**Tanggal:** 24 Agustus 2026
**Status:** Terimplementasi — dokumen ini mencerminkan kode yang berjalan
**Dokumen terkait:** [PRD.md](PRD.md)

Dokumen ini adalah kontrak visual. Saat implementasi, tidak ada warna, ukuran font, atau jarak yang boleh ditulis sebagai angka mentah — semuanya mengacu ke token di sini.

---

## 1. Arah desain

**Warm editorial, dengan ritme terang–gelap.** NusaBrew menjual produk pertanian yang punya cerita, bukan komoditas. Halaman bernapas: latar krem hangat, teks nyaris hitam, ruang kosong yang lega, dan foto yang dibiarkan besar.

Ritmenya diambil dari referensi: bagian terang bergantian dengan **panel gelap espresso bersudut sangat membulat**. Panel gelap dipakai untuk momen yang perlu ditekankan — alasan membeli langsung dari petani, dan testimoni. Sisanya terang dan lapang.

Emas `#D4AA27` tetap menjadi identitas NusaBrew, tetapi perannya dipertegas.

### 1.1 Aturan emas — paling penting di dokumen ini

> **Emas tidak pernah menjadi warna teks. Emas adalah warna permukaan.**

Judul dan teks isi selalu nyaris hitam di latar terang, atau krem di panel gelap. Emas dipakai untuk: tombol utama, badge dan pil, lingkaran ikon, keadaan aktif, isian kartu aksen, dan garis penekan.

Aturan ini menyelesaikan masalah kontras sekaligus membuat desainnya lebih tenang. Emas jadi terasa disengaja karena jumlahnya sedikit — satu aksi utama per bagian, bukan taburan warna di mana-mana.

### 1.2 Lakukan / Jangan

| Lakukan | Jangan |
| --- | --- |
| Judul nyaris hitam `--ink-900` di latar terang | Judul berwarna emas |
| Judul krem `--panel-text` di panel gelap | Teks emas di latar apa pun |
| Emas untuk satu aksi utama per bagian | Emas untuk banyak elemen sekaligus di satu layar |
| Sudut membulat besar (20–40px) pada kartu dan panel | Sudut tajam atau radius kecil yang malu-malu |
| Biarkan foto kebun dan petani tampil besar | Foto kecil-kecil berjejer tanpa hierarki |
| Krem `--surface` sebagai latar halaman | Putih murni sebagai latar utama halaman |
| Selang-seling bagian terang dan panel gelap | Tiga panel gelap berturut-turut |
| Beri ruang antar bagian (80–96px desktop) | Memadatkan konten seperti katalog grosir |

### 1.3 Yang diambil dari referensi

Dua referensi (Paulvante dan Agrovia) diterjemahkan ke palet NusaBrew — hijau tua mereka menjadi espresso, lime mereka menjadi emas:

| Dari referensi | Diterapkan sebagai |
| --- | --- |
| Pil label kecil di atas judul bagian | **Pil eyebrow** (§6.2) di setiap bagian |
| Judul besar kiri + paragraf kanan | **Header bagian dua kolom** (§6.3) |
| Panel gelap membulat besar | **Panel gelap** espresso (§6.5) |
| Kartu fitur 2×2 dengan satu kartu beraksen | **Kisi fitur dalam panel** (§6.6), satu kartu emas |
| Baris langkah dengan tombol panah bundar | **Baris langkah** (§6.7) |
| Kolase foto asimetris | **Mosaik gambar** (§6.8) |
| Deret statistik selang-seling foto | **Strip statistik** (§6.9) |
| Akordeon FAQ | **Akordeon** (§6.10) |
| Kartu data melayang di atas foto | **Kartu melayang** (§6.12), dipakai untuk ketertelusuran |
| Wordmark raksasa di dasar footer | **Wordmark footer** (§6.13) |
| Deret logo partner | Diganti **strip daerah** — NusaBrew tidak memalsukan logo merek lain |
| Navbar pil melayang | Tidak dipakai. Marketplace butuh kolom pencarian permanen; gaya pil tetap hidup sebagai penanda link aktif |

---

## 2. Warna

Didefinisikan sebagai custom property di `:root` dalam `css/tokens.css`.

```css
:root {
  /* Emas — identitas NusaBrew. Warna permukaan, bukan warna teks. */
  --gold-100: #FBF1D4;   /* latar badge, blok tersorot */
  --gold-300: #E6C857;   /* garis dekoratif, hover di panel gelap */
  --gold-500: #D4AA27;   /* PRIMER — tombol, kartu aksen, ikon bundar */
  --gold-600: #B88E12;   /* hover */
  --gold-700: #A47C0F;   /* ditekan, cincin fokus */

  /* Ink — teks di permukaan terang */
  --ink-900: #14100A;    /* judul — nyaris hitam, sedikit hangat */
  --ink-700: #4A382A;    /* teks isi */
  --ink-500: #6B5844;    /* teks sekunder, meta */
  --ink-300: #9C8C7A;    /* placeholder, nonaktif */

  /* Permukaan terang */
  --surface:       #FFFFFF;  /* latar halaman & navbar — putih */
  --surface-card:  #FFFFFF;
  --surface-sunk:  #F4F4F5;  /* pita bagian, isian form — abu netral */
  --border:        #E6DCC8;
  --border-strong: #D3C4A6;

  /* Panel gelap — espresso */
  --panel:        #211A11;
  --panel-soft:   #2C2317;   /* kartu di dalam panel */
  --panel-text:   #FDFAF3;
  --panel-muted:  #C9BCA8;
  --panel-line:   rgba(253, 250, 243, 0.16);

  /* Semantik */
  --success: #4A7C59;
  --danger:  #B3261E;
  --star:    #E0A82E;
  --danger-soft: #F09B95;  /* ikon error di panel gelap & toast */
}
```

### 2.1 Pasangan yang sudah diverifikasi

Seluruh angka di bawah dihitung dengan rumus kontras WCAG, bukan perkiraan.

| Latar depan | Latar belakang | Rasio | Status |
| --- | --- | --- | --- |
| `--ink-900` | `--surface` | 18,95 | ✅ AAA |
| `--ink-700` | `--surface` | 11,11 | ✅ AAA |
| `--ink-500` | `--surface` | 6,76 | ✅ AA |
| `--ink-900` | `--surface-sunk` | 17,24 | ✅ AAA |
| `--ink-700` | `--surface-sunk` | 10,11 | ✅ AAA |
| `--ink-500` | `--surface-sunk` | 6,15 | ✅ AA |
| `--panel-text` | `--panel` | 16,51 | ✅ AAA |
| `--panel-muted` | `--panel` | 9,21 | ✅ AA |
| `--ink-900` | `--gold-500` | 8,64 | ✅ AAA |
| `--ink-900` | `--gold-100` | 16,80 | ✅ AAA |
| `--danger` | `--surface` | 6,27 | ✅ AA |
| `--success` | `--surface` | 4,66 | ✅ AA |
| `--gold-700` | `--surface-card` | 3,84 | ⚠️ hanya border/ikon/cincin fokus |
| `--ink-300` | `--surface` | 3,13 | ⚠️ hanya placeholder & nonaktif |

Tidak ada baris "emas sebagai teks" di tabel ini, karena kasusnya tidak ada.

### 2.2 Pemakaian

| Peran | Token |
| --- | --- |
| Latar halaman & navbar | `--surface` (putih) |
| Kartu, panel form | `--surface-card` |
| Bagian berselang, isian form | `--surface-sunk` |
| Judul | `--ink-900` |
| Teks isi | `--ink-700` |
| Meta (tanggal, berat, jumlah ulasan) | `--ink-500` |
| Harga | `--ink-900`, bobot 700 |
| Tombol utama | latar `--gold-500`, teks `--ink-900` |
| Cincin fokus | `--gold-700` |
| Latar panel gelap | `--panel` |
| Judul & teks di panel gelap | `--panel-text` |
| Teks sekunder di panel gelap | `--panel-muted` |
| Kartu aksen di panel gelap | latar `--gold-500`, teks `--ink-900` |
| Badge Kopi | teks `--ink-900` di `--gold-100` |
| Badge Teh | teks `--success` di `#EAF2EC` |
| Bintang rating | `--star` terisi, `--border-strong` kosong |

---

## 3. Tipografi

Sans-serif saja. Kehangatan dibawa oleh warna dan foto, bukan oleh huruf dekoratif.

### 3.1 Keluarga huruf

```css
--font-display: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
--font-body:    "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
```

**Plus Jakarta Sans** — judul dan angka besar, bobot 600/700/800. Dirancang sebagai tipografi resmi kota Jakarta, jadi membawa identitas Indonesia yang selaras dengan misi NusaBrew, dan bentuk geometris-humanisnya terasa ramah di ukuran besar.

**Inter** — teks isi dan seluruh elemen antarmuka, bobot 400/500/600. Sudah dipakai di situs lama dan merupakan pilihan standar antarmuka marketplace modern karena keterbacaannya di ukuran kecil.

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
```

**Bobot yang boleh ditulis di CSS hanya yang ada di `wght@` itu** — display
600/700/800, body 400/500/600. Bobot lain tidak gagal dengan berisik: peramban
diam-diam memakai muka terdekat yang ada, jadi `font-weight: 500` pada display
tampil 600 dan `700` pada body tampil 600. Kalau butuh bobot baru, tambahkan
dulu ke `wght@` di `<link>` ke-15 halaman, jangan cuma ke CSS-nya. Karena
`<b>` dan `<strong>` bawaannya 700, `base.css` menyetel keduanya ke 600.

### 3.2 Skala

| Peran | Ukuran | Line-height | Bobot | Keluarga | Tracking |
| --- | --- | --- | --- | --- | --- |
| Display XL (hero) | 4.5rem / 72px | 1.02 | 800 | display | −0.03em |
| Display (judul bagian besar) | 3rem / 48px | 1.08 | 600¹ | display | −0.025em |
| H1 | 2.5rem / 40px | 1.12 | 700 | display | −0.02em |
| H2 | 2rem / 32px | 1.2 | 700 | display | −0.015em |
| H3 | 1.25rem / 20px | 1.35 | 700 | display | −0.01em |
| Body besar | 1.125rem / 18px | 1.7 | 400 | body | 0 |
| Body | 1rem / 16px | 1.65 | 400 | body | 0 |
| Small | 0.875rem / 14px | 1.5 | 400 | body | 0 |
| Caption | 0.75rem / 12px | 1.4 | 500 | body | 0.02em |
| Micro (badge jumlah) | 0.6875rem / 11px | 1 | 600 | body | 0 |
| Label tombol | 0.9375rem / 15px | 1 | 600 | body | 0.01em |

¹ `.t-display` memakai bobot **600**, bukan 800: 800 membuat jaraknya terhadap teks isi (400) terlalu jauh dan terasa berat. Sempat ditulis 500, tapi 500 tidak ikut diunduh (lihat §3.1) sehingga yang tampil selalu 600 — angkanya lalu disamakan dengan kenyataannya. Judul hero `.t-display-xl` tetap 800, dan H1–H3 tetap 700.

Skala Display sengaja besar — referensi mengandalkan judul berukuran dominan, dan itulah yang memberi kesan editorial.

**Mobile (≤640px):** Display XL → 2.75rem, Display → 2rem, H1 → 1.75rem, H2 → 1.5rem. Sisanya tetap.

### 3.3 Aturan

- Makin besar ukuran, makin rapat tracking. Teks isi **tidak pernah** diberi letter-spacing.
- Panjang baris teks isi maksimal 70 karakter (`max-width: 65ch`).
- Harga, kuantitas, subtotal, dan nomor pesanan memakai `--font-body` dengan `font-variant-numeric: tabular-nums`.
- Judul tidak ditulis kapital semua. Pengecualian: pil eyebrow, caption, dan wordmark footer.
- Penekanan di dalam judul dilakukan lewat **bobot atau baris baru**, bukan lewat warna emas.

---

## 4. Jarak, radius, bayangan, gerak

### 4.1 Jarak — basis 4px

```css
--space-1: 4px;    --space-2: 8px;    --space-3: 12px;   --space-4: 16px;
--space-5: 20px;   --space-6: 24px;   --space-8: 32px;   --space-10: 40px;
--space-12: 48px;  --space-16: 64px;  --space-20: 80px;  --space-24: 96px;
```

Jarak antar bagian halaman: `--space-24` (96px) di desktop, `--space-12` (48px) di mobile.
Padding dalam panel gelap: `--space-16` di desktop, `--space-6` di mobile.

### 4.2 Radius

Radius besar adalah ciri utama referensi. Skalanya dinaikkan dari draf sebelumnya.

```css
--r-sm:   8px;    /* badge, chip */
--r-md:   12px;   /* tombol, input */
--r-lg:   20px;   /* kartu produk, kartu fitur */
--r-xl:   28px;   /* gambar besar, mosaik */
--r-2xl:  40px;   /* panel gelap, sudut hero */
--r-full: 999px;  /* pil, avatar, tombol bundar */
```

### 4.3 Bayangan — berona cokelat, bukan hitam

```css
--shadow-sm: 0 1px 2px rgba(20, 16, 10, 0.06);
--shadow-md: 0 4px 16px rgba(20, 16, 10, 0.08);
--shadow-lg: 0 16px 40px rgba(20, 16, 10, 0.14);
```

`sm` kartu diam · `md` kartu saat hover · `lg` drawer, modal, kartu melayang.

### 4.4 Gerak

```css
--dur-fast: 150ms;   --dur-base: 250ms;   --dur-slow: 400ms;
--ease: cubic-bezier(0.4, 0, 0.2, 1);
```

Hanya `transform` dan `opacity` yang dianimasikan.

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 5. Tata letak

- **Container:** `max-width: 1240px`, margin auto, padding samping `--space-6`; di ≤640px `--space-4`.
- **Container sempit** untuk teks panjang: `max-width: 760px`.
- **Full-bleed:** hero dan CTA penutup melebar penuh dan rata tepi. Sudut membulat pernah tersedia lewat `.bleed--rounded`; tidak ada yang memakainya, jadi kelasnya sudah dilepas.
- **Panel gelap:** berada di dalam container, bukan melebar penuh — sehingga krem halaman terlihat sebagai bingkai di kiri-kanannya. Ini yang membuat sudut `--r-2xl` terbaca.

### Breakpoint (mobile-first)

| Nama | Rentang | Perilaku |
| --- | --- | --- |
| Mobile | ≤ 640px | 1 kolom; nav jadi hamburger; header bagian menumpuk; filter bisa dilipat; ringkasan checkout naik ke atas |
| Tablet | 641–1024px | Grid produk 2 kolom; kisi fitur 2×2 tetap |
| Desktop | ≥ 1025px | Grid produk 3–4 kolom; sidebar filter tetap; ringkasan checkout sticky |

Tiga titik di atas yang menyangga tata letak halaman. Di luar itu ada beberapa
titik setempat yang menangani satu komponen saja — 480px (kisi produk jadi satu
kolom), 560px, 769px (kepala bagian dua kolom, strip statistik), 860px, dan
901px (kisi di beranda dan halaman Tentang). Titik setempat dipakai kalau satu
komponen pecah lebih dulu dari halamannya; kalau yang berubah tata letak
halaman, pakai tiga titik utama di tabel.

Grid produk: `repeat(auto-fill, minmax(260px, 1fr))`.

---

## 6. Komponen

Semua elemen interaktif wajib punya cincin fokus:

```css
:focus-visible { outline: 2px solid var(--gold-700); outline-offset: 2px; }
```

Di dalam panel gelap, cincin fokus memakai `--gold-300` agar tetap terlihat.

### 6.1 Tombol

| Varian | Latar | Teks | Border |
| --- | --- | --- | --- |
| Primer | `--gold-500` | `--ink-900` | — |
| Sekunder | transparan | `--ink-900` | 1.5px `--border-strong` |
| Ghost | transparan | `--ink-700` | — |
| Di panel gelap — primer | `--gold-500` | `--ink-900` | — |
| Di panel gelap — sekunder | transparan | `--panel-text` | 1.5px `--panel-line` |
| Danger | transparan | `--danger` | 1.5px `--danger` |

**Keadaan.** Hover: primer → `--gold-600`; sekunder → latar `--gold-100`. Ditekan: `--gold-700` + `translateY(1px)`. Nonaktif: `opacity: 0.45`, `cursor: not-allowed`. Memuat: teks diganti spinner, lebar dikunci.

**Ukuran.** sm 36px · md 44px (baku) · lg 52px. Radius `--r-full` untuk tombol CTA di halaman pemasaran, `--r-md` untuk tombol fungsional (form, keranjang, checkout). Bobot 600, `--font-body`.

Di mobile, tombol utama pada form dan kartu melebar penuh.

### 6.2 Pil eyebrow

Kapsul kecil berbingkai di atas setiap judul bagian — penanda ritme yang dipakai konsisten di seluruh situs.

```
( Belanja Cerdas )
```

Padding `--space-2 --space-4`, radius `--r-full`, ukuran Caption, bobot 500, `text-transform: uppercase`.
Di latar terang: border 1px `--border-strong`, teks `--ink-700`, latar transparan.
Di panel gelap: border 1px `--panel-line`, teks `--panel-muted`.

### 6.3 Header bagian dua kolom

```
( Pil Eyebrow )

Judul Besar Dua                    Paragraf pendukung di kolom
Sampai Tiga Baris                  kanan, ukuran Body, warna
                                   --ink-500, maksimal 3 baris.
[ CTA + ↗ ]  (opsional)
```

Kiri ~55%, kanan ~40%, `gap: --space-16`. Menumpuk di ≤768px dengan paragraf di bawah judul.

### 6.4 Tombol CTA + panah

Satu pil emas, dengan lingkaran ikon **di dalam** pil di sisi kanan — bukan lingkaran terpisah di sebelahnya.

```
╭──────────────────────────╮
│  Belanja Sekarang   ( ↗ )│   ← lingkaran di dalam pil
╰──────────────────────────╯
```

Tinggi 60px (54px di mobile), padding `0 8px 0 --space-6`, radius `--r-full`, latar `--gold-500`, teks `--ink-900` bobot 600. Lingkaran 44px berlatar `--ink-900` dengan panah `--gold-500`. Varian `.cta--onDark` (di atas foto) memakai lingkaran `--surface-card` dengan panah `--ink-900`.

Saat hover: pil menjadi `--gold-600` dan lingkaran berputar 45°.

### 6.5 Panel gelap

Blok espresso bersudut sangat membulat yang memuat satu bagian penuh.

```
╭─────────────────────────────────────────────╮
│  ( Pil Eyebrow )                            │
│                                             │
│  Judul Panel              Paragraf kanan    │
│  Dua Baris                                  │
│                                             │
│  ┌───────────┐  ┌─────────┬─────────┐       │
│  │           │  │ EMAS    │ gelap   │       │
│  │  gambar   │  ├─────────┼─────────┤       │
│  │           │  │ gelap   │ gelap   │       │
│  └───────────┘  └─────────┴─────────┘       │
╰─────────────────────────────────────────────╯
```

Latar `--panel`, radius `--r-2xl`, padding `--space-16` (`--space-6` di mobile), di dalam container.
Seluruh teks di dalamnya memakai `--panel-text` / `--panel-muted`.

### 6.6 Kisi fitur dalam panel

Empat kartu 2×2. **Satu kartu** — biasanya yang pertama — berlatar `--gold-500` dengan teks `--ink-900`; sisanya `--panel-soft` dengan teks `--panel-text`.

Setiap kartu: chip ikon bundar 40px di atas, judul H3, satu kalimat penjelasan.
Chip ikon pada kartu emas berlatar `--ink-900` dengan ikon emas; pada kartu gelap berlatar `--gold-500` dengan ikon `--ink-900`.
Radius `--r-lg`, padding `--space-6`. Menjadi 1 kolom di ≤640px.

### 6.7 Baris langkah

Daftar langkah bernomor, masing-masing satu baris penuh dengan tombol panah bundar di kanan.

```
Ceritakan Kebutuhan Kamu                          ╭───╮
Pilih jenis kopi atau teh yang kamu cari.         │ ↗ │
                                                  ╰───╯
──────────────────────────────────────────────────────
```

Judul H3 `--ink-900`, deskripsi Small `--ink-500`, garis bawah 1px `--border`.
Tombol bundar 40px: baris pertama/aktif berlatar `--gold-500`, sisanya berbingkai `--border-strong`.
Hover: seluruh baris bergeser `translateX(4px)` dan tombolnya menjadi emas.

### 6.9 Strip statistik

Empat sel dalam satu baris, selang-seling foto dan kartu angka:

```
┌────────┬─────────────┬────────┬─────────────┐
│ foto   │ 800+        │ foto   │ 3 JUTA+     │  ← satu kartu emas
│        │ Petani      │        │ Cangkir     │
└────────┴─────────────┴────────┴─────────────┘
```

Angka pada ukuran Display, `--font-display` bobot 800. Kartu emas memakai teks `--ink-900`; kartu biasa `--surface-card` dengan teks `--ink-900` dan judul kecil `--ink-500`. Radius `--r-lg`, tinggi seragam. Menjadi 2×2 di ≤768px.

**Varian di dalam panel gelap.** Halaman Tentang Kami memakai strip ini tanpa foto (`.stat-strip--ringkas`, empat kartu angka saja) dan meletakkannya di pita `.panel`. Di latar putih varian itu tidak bekerja: kartunya `--surface-card` yang juga putih, jadi yang memisahkannya dari halaman hanya garis `--border` setipis satu piksel, dan empat angka besar berbaris tanpa terbaca sebagai satu blok.

Di dalam `.panel`, kartunya beralih ke `--panel-soft` dengan garis `--panel-line`, angka dan labelnya `--panel-text`, keterangan kecilnya `--panel-muted`. Kartu aksennya tetap emas dengan tinta `--ink-900` — persis seperti di latar terang. Aturannya ditulis sebagai `.panel .stat-card` di `components.css`, bukan sebagai kelas halaman, supaya strip ini berperilaku benar di panel mana pun nanti.

Kartu putih di atas espresso sempat dipertimbangkan dan ditolak: tidak ada satu pun kartu putih di panel gelap mana pun di situs ini, dan angka sebesar ini tidak butuh kontras sekeras itu untuk terbaca.

### 6.10 Akordeon

Dipakai untuk FAQ dan filter yang bisa dilipat.

Baris: judul H3 di kiri, ikon `+` / `−` bundar di kanan, padding `--space-5`, garis bawah 1px `--border`.
Baris terbuka: latar `--surface-sunk`, radius `--r-lg`, ikon berubah `−` dan berlatar `--gold-500`, isi muncul dengan ukuran Body warna `--ink-700`.
Tombol memakai `aria-expanded` dan `aria-controls`; isi memakai `id` yang sesuai.

### 6.11 Kontrol carousel

Sepasang tombol bundar 48px berdampingan. Tombol aktif/berikutnya berlatar `--gold-500` dengan ikon `--ink-900`; tombol lainnya berbingkai (`--panel-line` di panel gelap, `--border-strong` di latar terang). Nonaktif saat mencapai ujung.

### 6.13 Wordmark footer

`NUSABREW` dalam `--font-display` bobot 800, ukuran `clamp(3rem, 16vw, 12rem)`, tracking `-0.04em`, warna `--panel-line`, dipotong di tepi bawah footer (`overflow: hidden`) sehingga terbaca sebagai tekstur, bukan sebagai judul. `aria-hidden="true"` karena murni dekoratif.

### 6.13b Ikon

Memakai **Lucide** — set ikon yang dipakai shadcn/ui. Diambil apa adanya supaya bentuknya persis seperti di shadcn, bukan gambar buatan sendiri.

Semua ikon 24×24, `fill="none"`, `stroke="currentColor"`, `stroke-width="2"`, ujung dan sambungan bulat. Didefinisikan sekali di objek `ICONS` pada `js/ui.js` dan dipanggil lewat `icon(nama)`; nama yang tidak dikenal memicu `console.warn`, bukan SVG kosong tanpa keluhan.

Karena mewarisi `currentColor`, ikon otomatis benar di latar terang maupun di panel gelap.

### 6.14 Navbar

Selebar halaman, **menempel di atas** (`position: sticky; top: 0; z-index: 100`), tinggi 76px (64px di mobile), latar **putih** `--surface`, border bawah 1px `--border`. Setelah digulir >20px, tambahkan `--shadow-sm`.

```
┌──────────────────────────────────────────────────────────────┐
│ [logo] NusaBrew  Beranda Belanja Tentang Jadi Mitra          │
│                        [🔍 Cari kopi atau teh...]   🛒²   👤 │
└──────────────────────────────────────────────────────────────┘
   ← kiri: logo + menu            kanan: pencarian, keranjang, profil →
```

**Susunan.** Logo dan menu rata kiri; pencarian, keranjang, dan profil rata kanan. Dicapai dengan `margin-right: auto` pada `.nav__links` — bukan `margin-left: auto` pada pencarian, supaya pencarian tetap menempel pada aksi di kanan.

**Link.** Tanpa pil dan tanpa garis bawah. Link biasa `--ink-500`; saat hover dan pada halaman aktif menjadi `--ink-900` — penandanya semata teks yang lebih hitam. `aria-current="page"` tetap dipasang untuk pembaca layar.

**Pencarian.** `flex: 0 1 300px`, latar `--surface-sunk`, radius `--r-full`, ikon kaca pembesar di kiri. Placeholder: "Cari kopi atau teh..." — tidak menyebut petani. Di ≤1024px berubah jadi ikon yang membuka overlay.

**Profil.** Tombol ikon bundar 44px, **ikon saja** — tanpa foto dan tanpa nama, baik sudah masuk maupun belum. Namanya dipindah ke `aria-label` agar pembaca layar tetap dapat konteks.

**Mobile (≤860px).** Menu pindah ke panel hamburger. Karena panel itu `position: fixed` dan keluar dari alur, `margin-right: auto` pada `.nav__links` tidak lagi mendorong apa pun — jadi `.nav__actions` diberi `margin-left: auto` dan tombol menu diberi `order: 3` supaya urutannya menjadi logo · aksi · tombol menu.

**Logo.** Berkas logo asli NusaBrew, lihat §10.2.

### 6.15 Kartu produk

```
┌──────────────────────────┐
│ ┌──────────────────────┐ │  gambar 4:3, radius --r-lg
│ │ (Kopi)      [gambar] │ │  badge kategori kiri atas
│ └──────────────────────┘ │
│ Biji Kopi Gayo           │  H3, --ink-900
│ Pak Ridwan · Aceh Tengah │  Small, --ink-500  ← WAJIB
│ ★ 4,8 (24)               │  Small
│                          │
│ Rp60.000        ╭──────╮ │  harga H3 bobot 700
│ 100 gr          │  +   │ │  tombol bundar emas
└─────────────────╰──────╯─┘
```

Latar `--surface-card`, radius `--r-lg`, border 1px `--border`, bayangan `--shadow-sm`.
Hover: `translateY(-6px)` + `--shadow-md`, gambar `scale(1.05)`, transisi `--dur-base`.
Tombol tambah berbentuk lingkaran emas 44px di pojok kanan bawah — lebih ringkas daripada tombol teks dan cocok dengan bahasa bentuk bundar di seluruh situs.
Seluruh kartu adalah link; tombol tambah menghentikan propagasi klik.

Baris petani wajib ada — penerapan langsung prinsip *asal-usul selalu terlihat*.

### 6.16 Kartu petani

Foto potret 4:5 radius `--r-xl`, nama H3, daerah dengan ikon pin `--ink-500`, jumlah produk, dan satu kalimat kutipan dipotong dua baris. Seluruh kartu menjadi link. Hover: foto `scale(1.04)`.

### 6.18 Isian form

- Tinggi 44px, padding `--space-3 --space-4`, radius `--r-md`.
- Latar `--surface-card`, border 1.5px `--border`, teks `--ink-900`, placeholder `--ink-300`.
- Fokus: border `--gold-500` + `box-shadow: var(--ring-gold)`. Cincinnya satu token di `tokens.css`, dipakai juga pil `.searchbar` dan stepper `.qty` yang isiannya tidak berbingkai sendiri.
- Error: border `--danger`, pesan di bawah isian dengan ikon, warna `--danger`, ukuran Small.
- Label di atas isian, Small, bobot 500, `--ink-700`, terhubung lewat `for` / `id`.
- Wajib ditandai `*` berwarna `--danger`. Hint di bawah, Caption, `--ink-500`.
- Isian error menerima `aria-invalid="true"` dan `aria-describedby`.

### 6.19 Rating bintang

**Tampilan.** Lima bintang 16px, terisi `--star`, kosong `--border-strong`, mendukung setengah bintang, diikuti angka dan jumlah ulasan `--ink-500`. Dibungkus `aria-label="Rating 4,8 dari 5"`.

**Masukan.** Lima bintang 32px sebagai `<button>` dalam `role="radiogroup"`. Hover dan fokus menampilkan pratinjau. Dioperasikan panah kiri/kanan. Label teks berubah mengikuti pilihan (Buruk / Cukup / Baik / Bagus / Luar Biasa).

### 6.20 Badge dan pil

Radius `--r-full`, padding `--space-1 --space-3`, Caption, bobot 500.

| Jenis | Warna |
| --- | --- |
| Kategori Kopi | `--ink-900` di `--gold-100` |
| Kategori Teh | `--success` di `#EAF2EC` |
| Petani Mitra | `--ink-900` di `--gold-100`, berikon |
| Stok menipis | `--danger` di `#FBEAE9` |
| Badge jumlah keranjang | `--ink-900` di `--gold-500`, lingkaran 18px di sudut ikon |

### 6.21 Baris keranjang

```
[img 80px]  Biji Kopi Gayo                    Rp60.000
            Pak Ridwan · 100 gr   [− 2 +]   Rp120.000   [🗑]
```

Dua baris di ≤640px. Dipisahkan garis 1px `--border`.

### 6.22 Stepper kuantitas

Tombol `−`, angka, tombol `+` menyatu. Tinggi 40px, border 1.5px `--border`, radius `--r-full`. Angka `tabular-nums`, lebar minimum 40px. `−` nonaktif saat qty 1; `+` nonaktif saat mencapai stok. Angka bisa diketik, divalidasi saat kehilangan fokus.

### 6.23 Mini keranjang

Panel gantung di bawah ikon keranjang di navbar — menggantikan drawer samping
yang pernah dirancang di sini. Isinya ringkasan saja: paling banyak empat baris
(nama, petani, berat, `qty × harga`), lalu keterangan "+n produk lainnya".
Mengubah jumlah dan menghapus barang dilakukan di halaman keranjang, dituju
lewat tautan "Lihat" di kepala panel.

Terbuka saat kursor menyentuh ikon, saat diklik, dan saat fokus papan ketik
masuk; tertutup oleh Escape, klik di luar, dan kursor yang menjauh (dengan jeda
180ms supaya tidak lenyap saat kursor menyeberangi celah ke panelnya). Latar
digelapkan `--ink-900` 45%, tapi tirainya `pointer-events: none` — ini panel
gantung, bukan dialog yang mengunci halaman.

Bandingkan dengan §11 Modal, yang memang mengunci: fokus terkurung, `body`
berhenti bergulir.

### 6.24 Keadaan kosong

Ikon bundar besar berlatar `--surface-sunk`, judul H3, satu kalimat `--ink-500`, satu tombol primer. Di tengah, padding vertikal `--space-24`.

### 6.25 Toast

Kanan bawah (tengah bawah di mobile), latar `--panel`, teks `--panel-text`, radius `--r-md`, `--shadow-lg`, hilang setelah 3 detik. Ikon kiri sesuai jenis. Ditumpuk vertikal. Wadah `role="status"` `aria-live="polite"`.

Toast menggantikan **seluruh** `alert()` dari versi lama.

### 6.26 Pelacak status pesanan

```
 ●━━━━━━━━●━━━━━━━━◉ ─ ─ ─ ─ ○
Diproses  Dikemas  Dikirim   Sampai
12 Agu    13 Agu   14 Agu     —
```

Selesai: lingkaran `--gold-500` dengan centang `--ink-900`, garis solid `--gold-500`.
Saat ini: lingkaran `--gold-500` dengan cincin `--gold-100`, label bobot 600.
Belum: lingkaran kosong border `--border-strong`, garis putus-putus, teks `--ink-300`.
Vertikal di ≤640px. Warna bukan satu-satunya penanda — ikon dan tanggal juga membedakan.

### 6.27 Breadcrumb

Small, `--ink-500`, dipisahkan `›`, halaman terakhir `--ink-900` tanpa link. Dibungkus `<nav aria-label="Breadcrumb">`.

### 6.28 Muat lebih banyak

Tombol sekunder di tengah bawah grid, "Muat Lebih Banyak", menampilkan 8 produk berikutnya. Disembunyikan saat semua hasil tampil.

---

## 7. Cetak biru halaman

### 7.1 Beranda

Terang dan gelap bergantian, mengikuti ritme referensi.

| # | Bagian | Isi |
| --- | --- | --- |
| 1 | **Navbar** | Sticky, selebar halaman |
| 2 | **Hero** | Full-bleed `Background 2.jpg`, sudut bawah `--r-2xl`, scrim gelap. Judul Display XL di kiri bawah ("Kopi & Teh Terbaik, Langsung dari Petani"); paragraf + CTA+panah di kanan bawah |
| 3 | **Strip daerah** | "Dipercaya 50.000+ pelanggan" + nama daerah mitra: Aceh · Toraja · Gayo · Wonosobo · Bandung. Latar `--surface-sunk` |
| 4 | **Intro** | Pil "Kenapa NusaBrew" + header dua kolom + CTA "Pelajari Lebih Lanjut" |
| 5 | **Strip statistik** | 4 sel: `petaniteh.jpg` / 800+ Petani / `petanikopi.jpg` / 3 Juta+ Cangkir (kartu emas) |
| 6 | **Kartu kategori** | Dua kartu besar: Kopi (`bijikopi.jpg`) dan Teh (`Kebun teh.jpg`) |
| 7 | **Produk Pilihan** | Pil + header + 4 kartu produk + "Lihat Semua Produk" |
| 8 | **Panel gelap — Kenapa Beli Langsung** | Gambar `petanikopi.jpg` kiri; kisi 2×2 kanan: Harga Adil (emas) · Ketertelusuran · Kualitas Terjaga · Dampak Langsung |
| 9 | **Cara Belanja** | Mosaik gambar kiri; 4 baris langkah kanan: Pilih Produk → Kenali Petaninya → Pesan & Bayar → Nikmati |
| 10 | **Kenali Petani Kami** | Pil + header + 3 kartu petani + link ke halaman Petani |
| 11 | **Panel gelap — Testimoni** | Kutipan besar kiri + nama/peran; kartu foto `foto1–3.jpg` kanan; kontrol carousel |
| 12 | **FAQ** | Pil + judul + akordeon 5 pertanyaan |
| 13 | **CTA penutup** | Full-bleed `kebunteh2.webp`, sudut `--r-2xl`, pil + judul Display + CTA+panah |
| 14 | **Footer** | Panel espresso, 4 kolom link, wordmark raksasa |

### 7.2 Belanja

1. Navbar · 2. Pita pembuka berfoto · 3. Dua kolom: sidebar filter jenis (dikelompokkan per kategori) + kolom hasil · 4. Bar pencarian lebar penuh di atas kolom hasil · 5. Chip filter aktif dan jumlah hasil di atas grid · 6. Grid produk enam per halaman dengan panah maju-mundur · 7. Footer

> Baris "Urutkan" yang dulu ada di antara bar pencarian dan chip sudah dilepas.
> Kisinya tetap terurut Terlaris, yang dulu jadi urutan bawaannya.

### 7.3 Detail produk

1. Breadcrumb · 2. Dua kolom: gambar radius `--r-xl` kiri; kanan → badge kategori, H1, rating, harga, berat, deskripsi singkat, stepper, tombol Tambah ke Keranjang, badge Petani Mitra · 3. Blok ketertelusuran (4 sel: daerah, ketinggian, proses, panen) di `--surface-sunk` radius `--r-xl` · 4. Kartu petani dengan foto dan CTA "Lihat Profil Petani" · 5. Deskripsi lengkap + catatan penyeduhan · 6. Ulasan: ringkasan rata-rata kiri, daftar kanan · 7. Produk lain dari petani ini · 8. Footer

### 7.5 Keranjang

1. Judul + jumlah barang · 2. Dua kolom: baris keranjang kiri; panel ringkasan sticky kanan (subtotal, ongkir, total, tombol Checkout) · 3. Link "Lanjut belanja" · 4. Keadaan kosong menggantikan seluruh isi bila kosong · 5. Footer

### 7.6 Checkout

1. Indikator langkah: Keranjang → **Checkout** → Selesai (langkah yang sudah lewat jadi tautan) · 2. Dua kolom: kolom kiri (Alamat Pengiriman dari buku alamat, Barang & Pengiriman dengan pilihan kurir per produk, Metode Pembayaran); ringkasan pesanan sticky kanan, tepi atasnya sejajar judul halaman · 3. Tombol "Buat Pesanan" · 4. Di ≤1024px ringkasan naik ke atas dan tombol menjadi bar menempel di bawah layar · 5. Footer

### 7.7 Profil pengguna

1. Dua kolom: menu profil sticky di kiri (avatar + nama + Ubah Profil, lalu Akun Saya dan Pembelian), panelnya di kanan · 2. Panel Akun Saya: kartu foto di kiri, daftar biodata dan kontak di kanan, tiap baris punya tautan Ubah/Tambah yang membuka dialog · 3. Panel Pembelian: tab status, kolom pencarian, lalu kartu pesanan (kepala: nomor + tanggal + status; isi: barang; kaki: total + tombol tindakan) · 4. Footer

### 7.8 Detail pesanan

1. Breadcrumb + nomor pesanan + pil status · 2. Pelacak status 4 langkah (Pembayaran → Dikemas → Dikirim → Selesai), diganti keterangan alasan untuk pesanan batal atau pengembalian · 3. Daftar barang dengan tombol "Beri Ulasan" bila sudah sampai · 4. Dua kolom: alamat + pembayaran kiri; rincian biaya kanan · 5. Footer

### 7.9 Gabung Jadi Mitra Petani

Halaman menghadap petani, bukan pembeli. Konversinya formulir pendaftaran di bawah, dengan jalur cepat WhatsApp/telepon/email di sebelahnya.

1. **Hero** `.bleed` foto panen kopi, judul Display XL "Kebunmu Layak Dikenal", CTA+panah "Hubungi Kami" (anchor ke blok kontak)
2. **Prosesnya** — foto potret kiri, 4 baris `.steps` kanan
3. **Syarat** — teks kiri, dua foto rasio 3:4 berdampingan kanan
4. **Kenapa Gabung** — panel gelap, pita `.untung`: empat ubin foto tegak
5. **Kontak** — judul di tengah, formulir pendaftaran, lalu jalur kontak cepat berjajar
6. Footer

**Kenapa bagian Kenapa Gabung bukan kisi kartu.** Isinya dulu empat `.feature-card` 2×2, bentuk yang sama dengan panel gelap di beranda dan Tentang Kami. Di halaman ini bentuk itu punya masalah tersendiri: tiga bagian sebelumnya sudah blok teks, dan kisi kartu membuat halaman ini tidak punya satu pun bagian yang dipimpin gambar padahal fotonya ada.

`.untung` adalah pita empat ubin foto tegak (3:4). Judulnya duduk di atas fotonya sendiri di balik kerudung gelap — resep gradiennya sama dengan `.bleed__scrim` — dan keterangannya di bawah bingkai, langsung di atas panel tanpa permukaan kartu di belakangnya. Tidak ada chip ikon: lingkaran emas di pojok tiap foto mengembalikan tampilan kartu yang justru dihindari bentuk ini.

**Ubin genap turun `--space-10`** mulai 1001px. Tanpa pergeseran itu empat ubin sejajar terbaca sebagai kisi kartu lagi, cuma dengan foto — persis yang bentuk ini hindari. Di 641–1000px dua kolom, dan di bawah 641px satu kolom dengan rasio dilandaikan ke 16:10 supaya satu ubin tidak setinggi layar.

**Fotonya tidak harfiah, dan itu disengaja.** "Tentukan harga sendiri" tidak punya wujud. Yang dipilih adegan terdekat dengan kalimatnya: pohon kopi penuh ceri merah, bukit teh yang memanjang sampai hilang di kabut, pemetik teh bercaping, dan barisan semak yang dipangkas rapi.

**Keempat fotonya hanya dipakai di sini.** Dua diambil dari berkas yang sudah ada tapi belum terpakai (`pohon-kopi-ceri-merah`, `bukit-teh-berkabut`), dua lagi dipotong 3:4 dari kandidat hero yang belum pernah jadi aset (`mitra-pemetik-teh` dari E, `mitra-barisan-teh` dari H).

**Peringatan saat menggantinya.** Mencari `assets/kebun/…` di dalam `*.html` dan `js/` tidak cukup untuk tahu sebuah foto masih menganggur atau tidak: enam foto petani dipasang lewat basis data (`server/prisma/seed-data.json`), jadi berkas seperti `petani-kopi-toraja.jpg` tampil di kartu petani seluruh situs tanpa pernah disebut sekali pun di repo bagian depan. Periksa `/api/bootstrap` juga.

### 7.10 Halaman tidak ditemukan

Satu blok `.empty` di tengah container sempit: angka "404" besar berwarna `--ink-300`, judul, satu paragraf, kolom pencarian ke `shop.html?q=`, lalu tiga tombol (Lihat Katalog primer, Kembali ke Beranda sekunder, Jadi Mitra Petani ghost). Header dan footer sama seperti halaman lain.

---

## 8. Struktur berkas

```
/
├── README.md               Ringkasan proyek + peta struktur
├── index.html  shop.html  product.html  mitra.html  404.html
├── cart.html  checkout.html  order-success.html  order-detail.html
├── profile.html  edit.html  review.html  about.html  login.html  register.html
├── css/
│   ├── tokens.css          Seluruh custom property; tidak ada aturan lain
│   ├── base.css            Reset, elemen HTML, kelas tipografi
│   ├── layout.css          Container, bagian, panel, navbar, footer
│   ├── components.css      Tombol, form, kartu, drawer, toast, akordeon, pelacak
│   └── pages/              home shop product cart order petani auth about
├── js/
│   ├── data.js             Wadah katalog (diisi server) + tim, testimoni, FAQ
│   ├── api.js              Pembungkus fetch: amplop galat + token CSRF
│   ├── store.js            NB.bootstrap() — cache di memori, pembaca sinkron
│   ├── storage.js          Session, Alamat, Orders, Reviews
│   ├── cart.js             State keranjang — satu sumber kebenaran
│   ├── ui.js               Header, footer, drawer, toast, ikon, pemformat, logo
│   ├── forms.js            Validator + tombol lihat kata sandi
│   ├── orders-ui.js        Pil status, pelacak, baris barang, rincian biaya
│   └── home shop product cart-page checkout order mitra about auth
│       profile edit review auth about        (satu modul per halaman)
├── assets/
│   ├── produk/             11 foto produk
│   ├── kebun/              6 foto kebun & pekerjaan bertani
│   ├── orang/              4 potret orang
│   └── arsip/              Berkas tidak dipakai (logo lama, award)
├── docs/                   PRD.md, DESIGN.md
└── _old/                   Versi lama — css-lama/, assets-asli/
```

Urutan pemuatan CSS di setiap halaman: `tokens` → `base` → `layout` → `components` → CSS halaman.

### 8.1 Header dan footer tanpa build tool

`js/ui.js` mengekspor `renderHeader()` dan `renderFooter()` yang mengembalikan **template string**. Setiap halaman hanya berisi:

```html
<header id="site-header"></header>
...
<footer id="site-footer"></footer>
```

> **Penting:** pakai template string, **jangan** `fetch()` berkas partial. Aturan ini lahir waktu proyek dibuka langsung lewat `file://`, di mana `fetch()` gagal. Sekarang situsnya disajikan Express dan `fetch()` berfungsi — tapi aturannya tetap dipegang: header dan footer digambar sebelum permintaan jaringan mana pun selesai, jadi tidak ada kerangka kosong yang sempat tampil.

Beri `min-height` pada `#site-header` agar konten tidak melompat saat JS selesai memuat.

### 8.1b Penanda versi aset (anti-cache)

Peramban meng-cache CSS dan JS dengan agresif, sehingga perubahan gaya sering tidak terlihat sampai hard-refresh — sumber kebingungan yang nyata saat mengembangkan tanpa build tool.

Karena itu setiap tautan CSS/JS di HTML membawa penanda versi: `href="css/tokens.css?v=1"`. Menjalankan `python3 bump-version.py` menaikkan angkanya di seluruh halaman sekaligus dan menyimpannya di `.assetver`.

**Jalankan skrip itu setiap kali CSS atau JS diubah.**

Jalur gambar yang tersimpan di **basis data** di luar jangkauan skrip itu — ia
hanya menyunting berkas `.html` dan `.js`. Untuk yang itu, `berversi()` di
`server/src/lib/config.ts` yang menempelkan `?v=N` saat menyajikannya, dengan
angka yang dibaca dari `.assetver` — berkas yang sama yang dipakai skrip itu.
Karena itu jalur gambar disimpan di basis data **tanpa** `?v=N`.

### 8.2 Aturan penulisan CSS

- Penamaan BEM ringan: `.product-card`, `.product-card__price`, `.product-card--unggulan`.
- Tidak ada warna, ukuran font, atau jarak mentah di luar `tokens.css`.
- Mobile-first, `min-width` media query.
- Kedalaman selektor maksimal dua tingkat.
- Tanpa `!important` kecuali di blok `prefers-reduced-motion`.

---

### Catatan: teks di atas foto

Warna teks di atas foto tidak bisa diasumsikan aman — kontrasnya bergantung pada
foto yang sedang dipakai. **Setiap kali gambar hero diganti, ukur ulang.**

Ukur dengan cara yang benar: ambil kotak elemen teksnya (`getBoundingClientRect`),
sembunyikan teksnya, screenshot tepat di kotak itu, lalu rata-ratakan warnanya.
Memotong gambar "kira-kira" di sekitar teks tidak sah — `sips --cropOffset`
menghitung offset dari **titik tengah**, bukan dari sudut kiri-atas, sehingga
sampelnya bisa jatuh di bagian foto yang sama sekali lain dan menghasilkan angka
yang menyesatkan.

Nilai terukur pada hero saat ini (potongan atas kebun teh, scrim standar):
paragraf putih `#FFFFFF` **11,04:1**, judul `--panel-text` **11,91:1** — keduanya lolos AA.

## 9. Dasar aksesibilitas

- **Kontras:** seluruh teks memenuhi WCAG AA. Tabel verifikasi di §2.1.
- **Fokus:** cincin fokus terlihat di setiap elemen interaktif; `--gold-300` di dalam panel gelap. `outline: none` tanpa pengganti dilarang.
- **Gambar:** `alt` bermakna; dekoratif `alt=""`.
- **Form:** setiap isian punya `<label for>`; error terhubung `aria-describedby` + `aria-invalid`.
- **Drawer:** `role="dialog"`, `aria-modal="true"`, fokus terkunci, Escape menutup, fokus dikembalikan.
- **Akordeon:** `aria-expanded` + `aria-controls`, dioperasikan Enter/Space.
- **Badge keranjang:** `aria-live="polite"`.
- **Ikon:** ikon tanpa teks diberi `aria-label`; ikon di samping teks `aria-hidden="true"`.
- **Wordmark footer:** `aria-hidden="true"`.
- **Heading:** satu `<h1>` per halaman, tingkat tidak melompat.
- **Skip link:** "Langsung ke konten" sebagai elemen fokusable pertama.
- **Warna bukan satu-satunya penanda** pada status pesanan, error form, dan stok.
- **Tidak ada `alert()`** — diganti validasi inline dan toast.

---

## 10. Aset

### 10.1 Pemetaan

Berkas sudah dirapikan: huruf kecil, kebab-case, ekstensi ganda dibereskan,
dan dikelompokkan per subjek. Berkas aslinya diarsipkan di `_old/assets-asli/`.

| Folder | Berkas | Dipakai untuk |
| --- | --- | --- |
| `produk/` | `kopi-arabica` `kopi-robusta` `kopi-gayo` `kopi-toraja` `biji-kopi-karung` `biji-kopi-sendok` `kopi-seduh` | 7 produk kopi |
| `produk/` | `teh-hijau` `teh-hitam` `teh-oolong` `teh-jasmine` | 4 produk teh |
| `kebun/` | `petani-kopi-gunung` | Hero beranda |
| `kebun/` | `panen-kopi` | Mosaik, Tentang Kami, kebun Pak Sugeng |
| `kebun/` | `kebun-teh` | Kartu kategori Teh, hero Tentang Kami, kebun Pak Darma |
| `kebun/` | `kebun-teh-pagi` | CTA penutup, produk Teh Putih, kebun Bu Ayu |
| `kebun/` | `petani-kopi` `petani-teh` | Strip statistik, panel gelap, kebun Pak Ridwan & Bu Ningsih |
| `orang/` | `testimoni-1..3` | Kartu testimoni beranda |
| `orang/` | `avatar-pengguna` | Avatar profil |
| `logo-nusabrew.png` `logo-nusabrew-wordmark.png` | — | Logo & wordmark, latar terang — §10.2 |
| `logo-nusabrew-wordmark-panel.png` | — | Wordmark varian latar gelap, bilah konsol admin — §10.2 |
| `arsip/` | `logo-lama` `award` | Tidak dipakai — lihat §10.2 dan §10.4 |

**Catatan keterbatasan aset.** Ada 12 produk tapi hanya 11 foto produk, sehingga
Teh Putih memakai foto kebun dari `kebun/`, dan Kopi Sindoro memakai foto kopi
seduh alih-alih biji. Keduanya terlihat berbeda dari kartu lain di grid. Kalau
nanti ada foto produk tambahan, keduanya yang pertama perlu diganti.

**Foto petani.** Berkas di `kebun/` adalah foto kebun dan pekerjaan bertani,
bukan potret orang tertentu — dan `alt`-nya menyebut kebun, bukan wajah. Bu
Marlina sengaja tanpa foto supaya avatar berinisial ikut teruji di halaman nyata.

### 10.2 Logo

Memakai **logo asli NusaBrew** — cangkir emas berdaun di dalam lingkaran.

Berkas aslinya (`assets/arsip/logo-lama.jpeg`) berformat JPEG berlatar putih, sehingga akan tampil sebagai kotak putih di footer espresso dan panel gelap. Karena itu dibuat turunan transparan **`assets/logo-nusabrew.png`** (147×145, ±21 KB): latar putihnya dijadikan transparan dengan ambang luminans dan tepinya dilembutkan, lalu dipotong rapat ke isi.

Dipasang lewat `logoMark()` di `js/ui.js` sebagai `<img class="brand__mark">` berukuran 34px, dipakai bersama wordmark "NusaBrew" sebagai teks `--font-display` bobot 800. Karena transparan, logo yang sama benar di navbar putih maupun di footer gelap.

Berkas asli tetap disimpan di `assets/arsip/` sebagai sumber bila kelak perlu dibuat ulang — idealnya diganti versi SVG bila filenya masih ada.

**Wordmark, dan kenapa ada dua varian.** Wordmark tipografi "nusabrew" punya dua tinta: "nusa" hampir hitam (`rgb(27,20,11)`) dan "brew" emas (`rgb(211,152,54)`), dengan daun di atas huruf w. Sumbernya `logo-nusabrew-typography.png` (666×160) di akar proyek, berlatar krem penuh `rgb(246,241,228)`.

| Berkas | Ukuran | Untuk | "nusa" | "brew" |
| --- | --- | --- | --- | --- |
| `assets/logo-nusabrew-wordmark.png` | 620×126 | Navbar toko & footer (latar terang) | 18,24:1 | 2,53:1 |
| `assets/logo-nusabrew-wordmark-panel.png` | 616×122 | Bilah konsol admin (latar `--panel`) | 16,51:1 | 6,81:1 |

Varian kedua ada karena tinta "nusa" (`rgb(27,20,11)`) dan bilah konsol `--panel` (`#211A11` = `rgb(33,26,17)`) praktis warna yang sama: **kontrasnya 1,06:1**, jadi separuh kata pertamanya hilang di sana — dan itu tetap terjadi walau latar kremnya ditransparankan lebih dulu. Menempelkan berkas aslinya apa adanya justru mengulang masalah kotak krem yang dijelaskan di atas.

Varian panel diturunkan dari berkas typography itu, bukan digambar ulang: latar kremnya dilepas dengan memproyeksikan tiap piksel ke garis krem→tinta (jadi tepi antialiasnya jadi alpha, bukan halo), "nusa" dibalik ke `--panel-text` `#FDFAF3`, dan **"brew" beserta daunnya dibiarkan emas aslinya** — 6,81:1 di `--panel`, sudah lolos AA. Warna mereknya tidak diubah; yang diubah hanya tinta yang tidak mungkin terbaca. Ini praktik baku sistem merek: latar gelap dapat logo versi terbalik, bukan logo yang berbeda.

Catatan yang mungkin mengejutkan: emas "brew" justru lebih terbaca di bilah konsol (6,81:1) daripada di navbar toko yang putih (2,53:1). Angka kedua tidak melanggar apa pun — WCAG 1.4.3 mengecualikan logotype dari syarat kontras teks — tapi ia menjelaskan kenapa emas di situs ini tidak pernah dipakai sebagai warna teks, hanya sebagai warna permukaan (§1.1).

Berkas panel dipotong pas ke kotak tintanya, jadi tidak ada bantalan kosong yang ikut terhitung saat tingginya dipatok CSS. Daunnya menambah 18px di atas blok huruf, jadi `.adm-topbar__word` mengoreksinya dengan `translateY(-7%)` — cara yang sama dipakai `.brand__word` di navbar toko.

### 10.2b Gambar hero

`assets/kebun/hero-kebun-teh.jpg` — 2400×1350, ±1,5 MB. Barisan teh berundak di lereng, tanpa orang di dalam bingkai. Diambil dari Unsplash (`photo-1684943093328`), Unsplash License: bebas dipakai termasuk untuk komersial, tanpa kewajiban atribusi.

**Sumbernya potret 2400×3200 dan dipotong ke lanskap dari bagian atas** (y=0, tinggi 1350 px). Pemetik pada foto aslinya berada sekitar 78% dari atas dan sengaja ditinggalkan di luar potongan — hero-nya murni lanskap kebun.

**Gambar CTA penutup adalah potongan bawah dari foto yang sama.**
`assets/kebun/hero-kebun-teh-bawah.jpg` — 2400×1350, ±1,1 MB, diambil dari potret
yang sama pada y=1849 sampai tepi bawah. Jadi beranda dibuka dan ditutup oleh satu
foto yang sama: hero memperlihatkan bagian atas lerengnya, CTA penutup memperlihatkan
lanjutannya di bawah. Skalanya sengaja dibiarkan sama (dua-duanya 2400 px lebar, rasio
16:9, `object-fit: cover` tanpa `object-position`), supaya barisan tehnya terbaca
menyambung, bukan seperti dua foto berbeda.

Di potongan bawah inilah pemetik yang ditinggalkan di luar hero muncul — kira-kira
40% dari atas bingkai, di atas blok teks yang duduk di bawah. Itu justru pas untuk
bagian penutup: ajakan terakhirnya soal petani, jadi orangnya kelihatan di sini.

Sebelumnya slot ini memakai `kebun/bukit-teh-berkabut.jpg` (1600×1066) — foto kebun
lain yang tidak berhubungan. Berkasnya masih ada di `assets/kebun/`, tapi sudah tidak
dipakai halaman mana pun.

**Kenapa gambar ini.** Hero harus langsung memberi tahu ini situs apa. Lanskap perbukitan hijau saja terbaca sebagai foto alam biasa — bisa jadi situs pariwisata. Gambar ini membawa dua hal sekaligus: ceri kopi merah yang tidak mungkin salah baca, dan petani yang sedang memanennya, yaitu inti pesan NusaBrew.

Gambar hero sebelumnya (`petani-kopi-gunung.jpg`) hanya 626×626 px sementara hero-nya selebar layar penuh — diperbesar sekitar 4×, itulah sumber buramnya. Untuk hero selebar layar, **minimum 2000 px** sisi terpanjang.

### 10.3 Avatar berinisial

Petani yang belum punya foto memakai avatar berinisial: huruf pertama nama
belakangnya di atas `--gold-100` dengan `--font-display` bobot 800. Dipakai di
kartu petani, halaman profil petani, dan kartu petani di detail produk.

### 10.4 `arsip/award.jpg` — sengaja tidak dipakai

Berkas ini adalah foto acara penghargaan sungguhan berisi orang-orang yang bisa
dikenali dan logo perusahaan lain di backdrop. Versi lama memakainya di halaman
Tentang Kami sebagai ilustrasi pencapaian NusaBrew. Itu menampilkan acara nyata
milik pihak lain seolah-olah milik NusaBrew, jadi berkasnya dipindahkan ke
`arsip/` dan halaman Tentang Kami memakai foto kebun.

### 10.5 Optimasi yang masih terbuka

Kompres ulang JPEG (`kebun-teh-pagi.webp` masih 400 KB) dan sediakan varian
ukuran. `loading="lazy"` serta `width`/`height` eksplisit sudah dipasang di
semua gambar di bawah lipatan layar.

## 11. Daftar periksa implementasi

- [x] Emas tidak pernah dipakai sebagai warna teks di mana pun
- [x] Judul `--ink-900` di latar terang, `--panel-text` di panel gelap
- [x] Tidak ada warna, ukuran font, atau jarak mentah di luar `tokens.css`
      *(kecuali tiga `clamp()` untuk tipografi fluid: wordmark footer, kutipan testimoni, kutipan petani)*
- [x] Setiap bagian punya pil eyebrow
- [x] Bagian terang dan panel gelap bergantian, tidak ada dua panel gelap berturut-turut
- [x] Setiap elemen interaktif punya cincin fokus terlihat
- [x] Setiap kartu produk mencantumkan nama petani dan daerahnya
- [x] Setiap halaman rapi di 360px, 768px, dan 1280px — diverifikasi tanpa overflow horizontal
- [x] Tidak ada `alert()` tersisa
- [x] Header dan footer bersumber dari `ui.js`
- [x] Logo berupa SVG inline, bukan `Logo.jpeg`
- [x] Seluruh teks antarmuka berbahasa Indonesia
- [x] Harga memakai `tabular-nums` dan format `Rp45.000`

---

*Dokumen ini menetapkan **bagaimana tampilannya**. Untuk **apa yang dibangun**, lihat [PRD.md](PRD.md).*
