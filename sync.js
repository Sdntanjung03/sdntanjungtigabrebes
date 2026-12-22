// Sinkronisasi jadwal bel ke Supabase. localStorage tetap jadi cadangan saat offline.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase-config.js';

const K_SESI = 'sb_sesi', K_TUNDA = 'sb_tunda';
const aktifSb = !!(SUPABASE_URL && SUPABASE_ANON_KEY);
const $ = (id) => document.getElementById(id);
const baca = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const tulis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* */ } };

let app, sesi = baca(K_SESI), tunda = !!baca(K_TUNDA), sibuk = false, lagi = false, terakhir = '', timer;

const status = (t) => { $('sbStatus').textContent = t; };
function tampil() {
  $('sbForm').hidden = !aktifSb || !!sesi;
  $('sbKeluar').hidden = !sesi;
}
function setSesi(s) {
  sesi = s ? { access: s.access_token, refresh: s.refresh_token, exp: Date.now() + s.expires_in * 1000 } : null;
  tulis(K_SESI, sesi); tampil();
}
function api(path, opt = {}, token) {
  return fetch(SUPABASE_URL.replace(/\/+$/, '') + path, {
    ...opt, cache: 'no-store',
    headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}), ...opt.headers },
  });
}
const auth = (jenis, isi) => api('/auth/v1/token?grant_type=' + jenis, { method: 'POST', body: JSON.stringify(isi) });

async function token() {
  if (sesi && Date.now() > sesi.exp - 60000) {
    const r = await auth('refresh_token', { refresh_token: sesi.refresh });
    if (r.ok) setSesi(await r.json());
    else if (r.status === 400 || r.status === 401) setSesi(null);
    else throw new Error('sesi');
  }
  return sesi && sesi.access;
}

async function sinkron() {
  if (!aktifSb) return;
  if (sibuk) { lagi = true; return; }
  sibuk = true;
  try {
    const t = await token();
    if (tunda && !t) { status('⚠️ Perubahan hanya tersimpan di perangkat ini. Masuk sebagai admin agar tersimpan online.'); return; }
    let kirim = tunda;
    if (!kirim) {
      const r = await api('/rest/v1/bel_pengaturan?id=eq.utama&select=data');
      if (!r.ok) throw new Error(r.status);
      const [baris] = await r.json();
      // jangan timpa bila pengguna sedang mengetik atau baru saja mengubah
      if (tunda || document.activeElement?.closest('#belJadwalList')) return;
      if (baris) { app.terapkan(baris.data); terakhir = JSON.stringify(app.ambil()); }
      else if (t) kirim = true;
      else { status('Belum ada jadwal online. Masuk sebagai admin untuk mengunggahnya.'); return; }
    }
    if (kirim) {
      const data = app.ambil(), teks = JSON.stringify(data);
      const r = await api('/rest/v1/bel_pengaturan', {
        method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ id: 'utama', data, updated_at: new Date().toISOString() }),
      }, t);
      if (!r.ok) throw new Error(r.status);
      terakhir = teks;
      tunda = JSON.stringify(app.ambil()) !== teks; tulis(K_TUNDA, tunda);
      if (tunda) lagi = true;
    }
    status('✅ Tersinkron dengan Supabase ' + new Date().toLocaleTimeString('id-ID'));
  } catch (e) {
    status(['401', '403'].includes(e.message)
      ? '❌ Ditolak: akun ini tidak berhak mengubah jadwal (cek email di supabase.sql).'
      : '⚠️ Belum tersambung ke Supabase. Jadwal aman di perangkat ini, akan dicoba lagi.');
  } finally {
    sibuk = false;
    if (lagi) { lagi = false; sinkron(); }
  }
}

export function berubah() {
  if (!app || !aktifSb || JSON.stringify(app.ambil()) === terakhir) return;
  tunda = true; tulis(K_TUNDA, true);
  clearTimeout(timer); timer = setTimeout(sinkron, 500);
}

export function mulaiSync(a) {
  app = a; terakhir = JSON.stringify(app.ambil()); tampil();
  if (!aktifSb) { status('Supabase belum diatur (isi supabase-config.js).'); return; }
  $('sbForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const r = await auth('password', { email: $('sbEmail').value.trim(), password: $('sbSandi').value });
      if (!r.ok) { status('❌ Email atau kata sandi salah.'); return; }
      setSesi(await r.json()); $('sbSandi').value = ''; sinkron();
    } catch { status('⚠️ Tidak bisa menghubungi Supabase.'); }
  });
  $('sbKeluar').addEventListener('click', () => { setSesi(null); status('Sudah keluar.'); });
  addEventListener('online', sinkron);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sinkron(); });
  setInterval(sinkron, 30000);
  sinkron();
}
