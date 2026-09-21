/* ==========================================================================
   NusaBrew — Halaman 404
   Dulu berupa <script> sebaris di dalam 404.html. Dipindah ke berkas sendiri
   supaya Content-Security-Policy situs bisa melarang skrip sebaris sama
   sekali — satu-satunya di seluruh situs, dan satu pengecualian di CSP membuka
   pintu untuk semua yang lain.
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  await NB.bootstrap();
  initChrome('');
  document.getElementById('nf-icon').innerHTML = icon('search');
  document.getElementById('nf-search-icon').outerHTML = icon('search', { cls: 'search__icon' });
});
