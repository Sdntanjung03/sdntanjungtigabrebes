// Alamat bersih untuk menu di satu halaman: /beranda, /profil, /galeri, /kontak, /spmb
const bagian = ['beranda', 'profil', 'spmb', 'galeri', 'kontak'];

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
    try { history.pushState(null, '', nama); } catch {} // gagal jika dibuka langsung dari file
    geser(nama);
  });
});

// Tombol Kembali / Maju di browser
addEventListener('popstate', () => {
  if (location.hash) return; // link #bagian sudah digulir sendiri oleh browser
  const nama = location.pathname.split('/').pop();
  geser(bagian.includes(nama) ? nama : 'beranda');
});

// Datang dari profil.html, kontak.html, atau tautan lama (#profil, #kontak)
const awal = location.hash.slice(1);
if (bagian.includes(awal)) {
  try { history.replaceState(null, '', awal); } catch {}
  addEventListener('load', () => geser(awal));
}

// Menu #bagian (Guru, Informasi): digulir sendiri supaya tidak bentrok dengan tombol Kembali / Maju
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const tujuan = document.getElementById(a.getAttribute('href').slice(1));
    if (!tujuan || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    tujuan.scrollIntoView();
    a.blur(); // tutup menu Informasi
    try { history.pushState(null, '', a.getAttribute('href')); } catch {}
  });
});
