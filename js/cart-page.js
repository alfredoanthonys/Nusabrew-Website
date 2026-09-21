/* ==========================================================================
   NusaBrew — Halaman Keranjang
   Seluruh angka dihitung dari Cart, tidak ada total yang ditulis manual
   (PRD.md F5, prinsip 2).
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  /* Katalog dan keadaan akun datang dari server dalam satu permintaan. Ditunggu
     di sini, sekali, supaya semua pembacaan di bawahnya tetap bisa sinkron. */
  await NB.bootstrap();

  initChrome('cart.html');

  document.getElementById('steps').innerHTML = stepsBarHTML(0);
  const $body  = document.getElementById('cart-body');

  function render() {
    const lines = Cart.detailed();

    if (!lines.length) {
      $body.innerHTML = `
      <section class="page-head"><h1 class="t-display">Keranjang</h1></section>
      <div class="empty">
        <span class="empty__icon">${icon('cart')}</span>
        <h2>Keranjang kamu masih kosong</h2>
        <p>Yuk, temukan kopi dan teh terbaik langsung dari petani lokal.</p>
        <a class="btn btn--primary btn--lg btn--pill" href="shop.html">Mulai Belanja</a>
      </div>`;
      return;
    }

    const ongkir = Cart.ongkir();
    const sisa   = ONGKIR_GRATIS - Cart.subtotal();

    /* Sepuluh produk terlaris yang belum ada di keranjang — cukup untuk mengisi
       tiga baris kisi (4 + 4 + 2 di layar lebar). Yang sudah masuk keranjang
       dibuang supaya tidak menawarkan barang yang sama dua kali. */
    const diKeranjang = new Set(lines.map(l => l.produk.id));
    const rekomendasi = PRODUK
      .filter(x => !diKeranjang.has(x.id))
      .sort((a, b) => b.terjual - a.terjual)
      .slice(0, 10);

    $body.innerHTML = `<div class="split">
      <section aria-label="Barang di keranjang">
        <h1 class="t-display cart-title">Keranjang</h1>
        <div class="cart-head">
          <label class="cart-pick cart-head__all">
            <input type="checkbox" class="js-pick-all" ${Cart.semuaDipilih() ? 'checked' : ''}>
            <span>Pilih Semua (<b class="t-num">${Cart.count()}</b> barang)</span>
          </label>
          <button type="button" class="cart-head__clear js-cart-clear">
            ${icon('trash')} Hapus Semua</button>
        </div>
        <div class="cart-lines">
          ${lines.map(l => {
            const petani = getPetani(l.produk.petaniId);
            return `<div class="cart-line${l.pilih ? '' : ' is-unpicked'}">
              <label class="cart-pick cart-line__pick">
                <input type="checkbox" class="js-pick" data-id="${esc(l.produk.id)}"
                  ${l.pilih ? 'checked' : ''}
                  aria-label="Ikutkan ${esc(l.produk.nama)} ke checkout">
              </label>
              <img class="cart-line__img" src="${esc(l.produk.gambar)}" alt="" width="80" height="80">
              <div class="cart-line__main">
                <div class="cart-line__top">
                  <h3><a href="product.html?id=${encodeURIComponent(l.produk.id)}">${esc(l.produk.nama)}</a></h3>
                  <span class="cart-line__sub t-num">${formatRupiah(l.subtotal)}</span>
                </div>
                <div class="cart-line__bottom">
                  <p class="cart-line__meta">${esc(petani.nama)} · ${esc(l.produk.berat)}
                    · <span class="t-num">${formatRupiah(l.produk.harga)}</span></p>
                  <div class="cart-line__ctrl">
                    <button class="cart-line__del js-cart-remove" data-id="${esc(l.produk.id)}"
                      aria-label="Hapus ${esc(l.produk.nama)} dari keranjang">${icon('trash')}</button>
                    ${qtyHTML(l.produk.id, l.qty, l.produk.stok)}
                  </div>
                </div>
              </div>
            </div>`;
          }).join('')}
        </div>
      </section>

      <aside class="summary summary--sticky" aria-label="Ringkasan pesanan">
        <h2>Ringkasan</h2>
        ${sisa > 0 ? `<div class="free-ship">${icon('truck')}
          <span>Tambah <b class="t-num">${formatRupiah(sisa)}</b> lagi untuk gratis ongkir.</span>
        </div>` : `<div class="free-ship">${icon('check')}
          <span>Kamu dapat <b>gratis ongkir</b>.</span></div>`}

        <div class="summary__row"><span>Subtotal (${Cart.countDipilih()} barang)</span>
          <span class="t-num">${formatRupiah(Cart.subtotal())}</span></div>
        <div class="summary__row"><span>Ongkos kirim</span>
          <span class="t-num">${ongkir === 0 ? 'Gratis' : formatRupiah(ongkir)}</span></div>

        <div class="summary__total">
          <span>Total</span>
          <strong class="t-num">${formatRupiah(Cart.total())}</strong>
        </div>

        ${Cart.adaPilihan()
          ? `<a class="btn btn--primary btn--lg btn--block" href="checkout.html">Lanjut ke Checkout</a>`
          : `<button class="btn btn--primary btn--lg btn--block" type="button" disabled
               aria-disabled="true">Lanjut ke Checkout</button>
             <p class="summary__note">${icon('alert')}
               <span>Pilih dulu barang yang mau dibayar.</span></p>`}
        <p class="summary__note">${icon('shield')}
          <span>Pembayaran diamankan enkripsi. Data kartumu tidak kami simpan.</span></p>
      </aside>
    </div>

    <!-- Rekomendasi: produk terlaris yang belum ada di keranjang. Kartunya
         memakai varian bertombol supaya bisa ditambahkan tanpa keluar dari
         halaman ini. -->
    ${rekomendasi.length ? `
    <section class="section rekomendasi">
      <div class="section-head section-head--ringkas">
        <div>
          <h2 class="section-head__title">Rekomendasi Untukmu</h2>
        </div>
      </div>
      <div class="product-grid">
        ${rekomendasi.map(r => productCardHTML(r, { aksi: true })).join('')}
      </div>
    </section>` : ''}`;
  }

  /* Hapus semua: dipasang di $body sekali, bukan di tombolnya, supaya tetap
     hidup setelah render() menulis ulang isinya. */
  $body.addEventListener('click', e => {
    if (e.target.closest('.js-cart-clear')) Cart.clear();
  });

  /* Centang pilih-barang, dengan alasan yang sama dititipkan ke $body: tiap
     perubahan memicu nb:cart, dan render() mengganti seluruh isi keranjang —
     penangan yang menempel di kotak centangnya sendiri akan ikut terbuang. */
  $body.addEventListener('change', e => {
    const semua = e.target.closest('.js-pick-all');
    if (semua) { Cart.setPilihSemua(semua.checked); return; }
    const satu = e.target.closest('.js-pick');
    if (satu) Cart.setPilih(satu.dataset.id, satu.checked);
  });

  document.addEventListener('nb:cart', render);
  render();
});
