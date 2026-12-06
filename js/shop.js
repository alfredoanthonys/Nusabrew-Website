/* ==========================================================================
   NusaBrew — Belanja
   Pencarian, filter jenis di sidebar, dan pindah halaman. Semua digabung dan
   diterapkan tanpa memuat ulang halaman (PRD.md F2).
   ========================================================================== */

const PER_HAL = 10;  /* dua baris penuh di kisi lima kolom */

const state = {
  q: '',
  kategori: 'semua',
  jenis: new Set(),    /* nama jenis yang dicentang; kosong = semua jenis */
  petani: null,        /* datang dari tautan (?petani=), bukan dipilih di sidebar */
  hal: 0              /* halaman katalog yang sedang dilihat, mulai dari 0 */
};

/* Urutan katalog: paling banyak terjual lebih dulu, selalu.

   Baris "Urutkan" di atas kisi sudah dilepas — pengunjung tidak lagi memilih
   urutannya. Yang tersisa justru urutan yang dulu jadi bawaannya, jadi kisi
   ini tampil persis sama dengan tampilan pertama halaman Belanja sebelum
   baris itu ada. */
function urutkan(hasil) {
  return hasil.sort((a, b) => (b.terjual || 0) - (a.terjual || 0));
}

document.addEventListener('DOMContentLoaded', async () => {
  /* Katalog dan keadaan akun datang dari server dalam satu permintaan. Ditunggu
     di sini, sekali, supaya semua pembacaan di bawahnya tetap bisa sinkron. */
  await NB.bootstrap();

  initChrome('shop.html');

  const $q       = document.getElementById('q');
  const $grid    = document.getElementById('grid');
  const $count   = document.getElementById('count');
  const $chips   = document.getElementById('chips');
  const $pager   = document.getElementById('pager');
  const $pagerSt = document.getElementById('pager-status');
  const $prev    = document.getElementById('prev');
  const $next    = document.getElementById('next');
  const $filters = document.getElementById('filters');
  const $toggle  = document.getElementById('filters-toggle');

  /* --- Keadaan awal dari URL: ?kategori=kopi atau ?q=gayo --- */
  const pKat = param('kategori');
  if (pKat === 'kopi' || pKat === 'teh') state.kategori = pKat;
  /* ?jenis=Arabika datang dari tautan di halaman lain. */
  const pJenis = param('jenis');
  if (pJenis && PRODUK.some(p => p.jenis === pJenis)) state.jenis.add(pJenis);
  const pQ = param('q');
  if (pQ) { state.q = pQ; $q.value = pQ; }
  /* Filter petani datang dari kartu petani di beranda dan dari halaman detail
     produk. Id yang tidak valid diabaikan supaya katalog tidak jadi kosong
     tanpa penjelasan. */
  const pPetani = param('petani');
  if (pPetani && getPetani(pPetani)) state.petani = pPetani;

  /* --- Isi opsi filter dari data --- */
  /* Sidebar bertingkat: judul kategori (Kopi/Teh) lalu jenis di bawahnya.
     Baris "Semua ..." memilih kategorinya tanpa mempersempit ke satu jenis. */
  const $jenis = document.getElementById('f-jenis');
  const $clear = document.getElementById('clear-all');
  const $lihat  = document.getElementById('filters-lihat');
  const $jumlah = document.getElementById('filters-jumlah');

  /* Kotak centang jenis, dikelompokkan per kategori. Jumlahnya dihitung dari
     PRODUK supaya angka di sebelah label tidak pernah basi. */
  function renderJenisNav() {
    const grup = [
      { kat: 'kopi', judul: 'Kopi' },
      { kat: 'teh',  judul: 'Teh' }
    ];
    $jenis.innerHTML = grup.map(g => `
      <div class="filters__group">
        <h3>${g.judul}</h3>
        ${getJenisList(g.kat).map(j => `
          <label class="filters__opt">
            <input type="checkbox" name="jenis" value="${esc(j.jenis)}"
              ${state.jenis.has(j.jenis) ? 'checked' : ''}>
            <span>${esc(j.jenis)}</span><span class="filters__count">${j.jumlah}</span>
          </label>`).join('')}
      </div>`).join('');
  }
  renderJenisNav();

  /* --- Penyaringan --- */
  function saring() {
    const q = state.q.trim().toLowerCase();
    const hasil = PRODUK.filter(p => {
      if (state.kategori !== 'semua' && p.kategori !== state.kategori) return false;
      if (state.jenis.size && !state.jenis.has(p.jenis)) return false;
      if (state.petani && p.petaniId !== state.petani) return false;
      if (!q) return true;
      const petani = getPetani(p.petaniId);
      /* Pencarian mencakup nama produk, petani, daerah, dan catatan rasa */
      const teks = [p.nama, p.ringkas, p.asal, petani.nama, ...(p.catatan || [])]
        .join(' ').toLowerCase();
      return teks.includes(q);
    });

    return urutkan(hasil);
  }

  /* Ada penyaringan yang sedang berjalan? Dipakai chip dan tombol Bersihkan. */
  function adaFilter() {
    return Boolean(state.q || state.jenis.size || state.petani ||
                   state.kategori !== 'semua');
  }

  /* Baris jumlah hanya muncul saat ada penyaringan. Tanpa filter apa pun,
     "Menampilkan 6 dari 20 produk" cuma mengulang apa yang sudah terlihat. */
  function tampilkanJumlah() { return adaFilter(); }

  /* --- Chip filter aktif --- */
  function renderChips() {
    const chips = [];
    if (state.q) chips.push({ tipe: 'q', label: `"${state.q}"` });
    if (state.kategori !== 'semua')
      chips.push({ tipe: 'kategori', label: state.kategori === 'kopi' ? 'Kopi' : 'Teh' });
    state.jenis.forEach(j => chips.push({ tipe: 'jenis', val: j, label: j }));
    if (state.petani)
      chips.push({ tipe: 'petani', label: getPetani(state.petani).nama });

    $chips.innerHTML = chips.map(c => `<span class="chip">${esc(c.label)}
      <button type="button" data-tipe="${c.tipe}" data-val="${esc(c.val || '')}"
        aria-label="Hapus filter ${esc(c.label)}">${icon('close')}</button></span>`).join('');

    $clear.hidden = !adaFilter();
  }

  /* --- Render --- */
  function render() {
    const hasil = saring();
    const totalHal = Math.max(1, Math.ceil(hasil.length / PER_HAL));
    /* Filter yang menyempit bisa membuat halaman yang sedang dilihat hilang;
       kalau begitu mundur ke halaman terakhir yang masih ada. */
    if (state.hal > totalHal - 1) state.hal = totalHal - 1;
    const mulai  = state.hal * PER_HAL;
    const potong = hasil.slice(mulai, mulai + PER_HAL);

    if (!hasil.length) {
      $grid.innerHTML = `<div class="empty empty--grid">
        <span class="empty__icon">${icon('search')}</span>
        <h3>Produk tidak ditemukan</h3>
        <p>Coba ubah kata kunci atau lepas beberapa filter yang sedang aktif.</p>
        <button class="btn btn--primary" id="empty-reset">Atur Ulang Filter</button>
      </div>`;
      document.getElementById('empty-reset').addEventListener('click', resetSemua);
    } else {
      $grid.innerHTML = potong.map(productCardHTML).join('');
    }

    const f = state.petani ? getPetani(state.petani) : null;
    const adaJumlah = Boolean(hasil.length && tampilkanJumlah());
    $count.innerHTML = adaJumlah
      ? `Menampilkan <strong>${potong.length}</strong> dari <strong>${hasil.length}</strong> produk`
        + (f ? ` dari <strong>${esc(f.nama)}</strong> · ${esc(f.daerah)}` : '')
      : '';
    /* Baris kosong tidak boleh menyisakan celah — lihat .results-bar--kosong
       di css/pages/shop.css untuk alasan kenapa ini kelas, bukan :has(:empty). */
    $count.parentElement.classList.toggle('results-bar--kosong', !adaJumlah);

    /* Panah disembunyikan kalau semuanya muat di satu halaman, dan dimatikan
       di ujung supaya tidak terasa rusak saat ditekan. */
    $pager.hidden = hasil.length <= PER_HAL;
    $pagerSt.textContent = `Halaman ${state.hal + 1} dari ${totalHal}`;
    $prev.disabled = state.hal === 0;
    $next.disabled = state.hal >= totalHal - 1;
    renderChips();

    /* Lembar filter (layar kecil): lencana jumlah jenis di tombol ikon, dan
       tombol kaki lembar menyebut berapa produk yang akan terlihat. */
    $jumlah.hidden = !state.jenis.size;
    $jumlah.textContent = state.jenis.size || '';
    $toggle.setAttribute('aria-label', state.jenis.size
      ? `Buka filter (${state.jenis.size} dipilih)` : 'Buka filter');
    $lihat.textContent = hasil.length ? `Lihat ${hasil.length} produk` : 'Tidak ada produk';
  }

  function resetSemua() {
    state.q = ''; state.kategori = 'semua'; state.jenis.clear();
    state.petani = null; state.hal = 0;
    $q.value = '';
    $jenis.querySelectorAll('input[name="jenis"]').forEach(i => { i.checked = false; });
    render();
  }

  /* --- Peristiwa --- */
  let debounce;
  document.getElementById('search-form')
    .addEventListener('submit', e => e.preventDefault());

  $q.addEventListener('input', e => {
    clearTimeout(debounce);
    const nilai = e.target.value;
    debounce = setTimeout(() => { state.q = nilai; state.hal = 0; render(); }, 200);
  });

  $jenis.addEventListener('change', e => {
    const cb = e.target.closest('input[name="jenis"]');
    if (!cb) return;
    if (cb.checked) state.jenis.add(cb.value); else state.jenis.delete(cb.value);
    state.hal = 0; render();
  });

  $clear.addEventListener('click', resetSemua);

  /* Pindah halaman: kisi lama memudar keluar dulu, baru isinya diganti dan
     kisi baru memudar masuk. Di sela keduanya pandangan dilompatkan ke atas
     kisi tanpa animasi gulir. Angkanya disamakan dengan durasi kisi-keluar
     di shop.css. */
  const DUR_KELUAR = 170;
  let sedangGanti = false;

  function pindahHal(arah) {
    if (sedangGanti) return;          /* klik beruntun diabaikan */
    sedangGanti = true;

    $grid.classList.remove('is-ganti');
    $grid.classList.add('is-keluar');

    setTimeout(() => {
      state.hal += arah;
      render();

      /* Lompat ke atas kisi, bukan digulir: perpindahannya terjadi selagi
         kisinya tidak terlihat, jadi tidak ada yang terasa melompat. */
      const batas = parseFloat(getComputedStyle(document.documentElement)
        .getPropertyValue('--header-h')) || 0;
      const atas = $grid.getBoundingClientRect().top + window.scrollY - batas - 24;
      if (window.scrollY > atas) window.scrollTo({ top: atas, behavior: 'auto' });

      /* Kelasnya dilepas lalu dipasang lagi setelah reflow dipaksa, kalau
         tidak animasinya hanya berjalan sekali. */
      $grid.classList.remove('is-keluar');
      void $grid.offsetWidth;
      $grid.classList.add('is-ganti');
      sedangGanti = false;
    }, DUR_KELUAR);
  }
  $prev.innerHTML = icon('arrowL');
  $next.innerHTML = icon('arrowR');
  $prev.addEventListener('click', () => pindahHal(-1));
  $next.addEventListener('click', () => pindahHal(1));

  $chips.addEventListener('click', e => {
    const b = e.target.closest('button[data-tipe]');
    if (!b) return;
    const { tipe, val } = b.dataset;
    if (tipe === 'q') { state.q = ''; $q.value = ''; }
    if (tipe === 'kategori') state.kategori = 'semua';
    if (tipe === 'jenis') {
      state.jenis.delete(val);
      const cb = [...$jenis.querySelectorAll('input[name="jenis"]')].find(i => i.value === val);
      if (cb) cb.checked = false;
    }
    if (tipe === 'petani') state.petani = null;
    state.hal = 0; render();
  });

  /* Lembar filter di layar kecil: dibuka tombol ikon di kiri bilah cari,
     ditutup lewat tirai, tombol silang, tombol "Lihat produk", atau Esc.
     Di desktop sidebarnya selalu tampil, jadi kelas is-open tidak berefek. */
  const $tutup  = $filters.querySelector('.filters__tutup');

  function bukaFilter() {
    $filters.classList.add('is-open');
    $toggle.setAttribute('aria-expanded', 'true');
    document.documentElement.style.overflow = 'hidden';  /* halaman tidak ikut tergulir */
    $tutup.focus();
  }
  function tutupFilter() {
    if (!$filters.classList.contains('is-open')) return;
    $filters.classList.remove('is-open');
    $toggle.setAttribute('aria-expanded', 'false');
    document.documentElement.style.overflow = '';
    $toggle.focus();
  }
  $toggle.addEventListener('click', bukaFilter);
  $filters.addEventListener('click', e => {
    if (e.target.closest('[data-tutup-filter]')) tutupFilter();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') tutupFilter();
  });
  /* Layar dilebarkan sampai sidebar muncul lagi: lepas kunci gulir halaman. */
  matchMedia('(min-width: 1025px)').addEventListener('change', e => {
    if (e.matches && $filters.classList.contains('is-open')) {
      $filters.classList.remove('is-open');
      $toggle.setAttribute('aria-expanded', 'false');
      document.documentElement.style.overflow = '';
    }
  });

  render();
});
