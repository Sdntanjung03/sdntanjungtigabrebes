// Alamat bersih untuk menu di satu halaman: /beranda, /profil, /galeri, /kontak
const bagian = ['beranda', 'profil', 'galeri', 'kontak'];

function geser(nama) {
  if (nama === 'beranda') window.scrollTo(0, 0);
  else document.getElementById(nama).scrollIntoView();
}

document.querySelectorAll('a[href]').forEach(a => {
  const nama = a.getAttribute('href');
  if (!bagian.includes(nama)) return;
  a.addEventListener('click', e => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    history.pushState(null, '', nama);
    geser(nama);
  });
});

// Tombol Kembali / Maju di browser
addEventListener('popstate', () => {
  const nama = location.pathname.split('/').pop();
  geser(bagian.includes(nama) ? nama : 'beranda');
});

// Datang dari profil.html, kontak.html, atau tautan lama (#profil, #kontak)
const awal = location.hash.slice(1);
if (bagian.includes(awal)) {
  history.replaceState(null, '', awal);
  addEventListener('load', () => geser(awal));
}
