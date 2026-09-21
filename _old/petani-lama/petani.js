/* ==========================================================================
   NusaBrew — Daftar Petani (PRD.md F4)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initChrome('petani.html');

  const $grid  = document.getElementById('grid');
  const $count = document.getElementById('count');
  const pilih  = new Set();

  const provinsi = [...new Set(PETANI.map(p => p.provinsi))].sort((a, b) => a.localeCompare(b, 'id'));
  document.getElementById('f-provinsi').innerHTML = provinsi.map(pr => {
    const n = PETANI.filter(p => p.provinsi === pr).length;
    return `<label class="filters__opt">
      <input type="checkbox" value="${esc(pr)}">
      <span>${esc(pr)}</span><span class="filters__count">${n}</span>
    </label>`;
  }).join('');

  function render() {
    const hasil = pilih.size ? PETANI.filter(p => pilih.has(p.provinsi)) : PETANI;
    $count.innerHTML = `Menampilkan <strong>${hasil.length}</strong> dari <strong>${PETANI.length}</strong> petani`;

    $grid.innerHTML = hasil.length
      ? hasil.map(farmerCardHTML).join('')
      : `<div class="empty" style="grid-column:1/-1">
          <span class="empty__icon">${icon('pin')}</span>
          <h3>Belum ada petani di daerah itu</h3>
          <p>Coba lepas filter provinsi untuk melihat semua petani mitra.</p>
        </div>`;
  }

  document.getElementById('f-provinsi').addEventListener('change', e => {
    if (e.target.checked) pilih.add(e.target.value); else pilih.delete(e.target.value);
    render();
  });

  document.getElementById('filters-toggle').addEventListener('click', e => {
    const open = document.getElementById('filters').classList.toggle('is-open');
    e.currentTarget.setAttribute('aria-expanded', String(open));
  });

  render();
});
