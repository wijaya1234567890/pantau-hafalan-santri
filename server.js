#!/usr/bin/env node
/* Pantau Hafalan Santri - server kecil tanpa dependensi (hanya Node.js bawaan).
 *
 * Menjalankan:   node server.js
 * Tambah akun:   node server.js adduser <nama> <kata sandi>   (akun sudah ada = ganti kata sandi)
 * Hapus akun:    node server.js deluser <nama>
 * Daftar akun:   node server.js users
 *
 * Pengaturan lewat environment variable (semuanya opsional):
 *   PORT          port server (bawaan 3000)
 *   HOST          alamat dengar (bawaan 0.0.0.0)
 *   DATA_DIR      folder penyimpanan data (bawaan ./data)
 *   TRUST_PROXY=1 percayai header X-Forwarded-For (pakai jika di belakang proxy/hosting)
 *   ADMIN_USER, ADMIN_PASS  akun pertama bila belum ada akun sama sekali
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const util = require('util');
const scrypt = util.promisify(crypto.scrypt);

const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const SESSION_MS = 7 * 24 * 3600 * 1000;
const MAX_BODY = 2 * 1024 * 1024;
const LOGIN_WINDOW = 10 * 60 * 1000;
const LOGIN_MAX_FAIL = 8;

fs.mkdirSync(DATA_DIR, { recursive: true });
const F_USERS = path.join(DATA_DIR, 'users.json');
const F_DB = path.join(DATA_DIR, 'db.json');
const F_SECRET = path.join(DATA_DIR, 'secret.key');

const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/* ---------- berkas ---------- */
function readJson(f, def) {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return def; throw e; }
}
function writeJson(f, obj, mode) {
  const t = f + '.tmp';
  fs.writeFileSync(t, JSON.stringify(obj), { mode: mode || 0o644 });
  fs.renameSync(t, f);
}

/* ---------- akun ---------- */
let users = readJson(F_USERS, {});
let usersMtime = 0;
const mtimeOf = () => { try { return fs.statSync(F_USERS).mtimeMs; } catch (e) { return 0; } };
usersMtime = mtimeOf();
// Baca ulang users.json bila berubah (mis. kata sandi diganti lewat terminal saat server berjalan)
function refreshUsers() {
  const m = mtimeOf();
  if (m !== usersMtime) { try { users = readJson(F_USERS, {}); usersMtime = m; } catch (e) { /* pakai data lama */ } }
}
const saveUsers = () => { writeJson(F_USERS, users, 0o600); usersMtime = mtimeOf(); };
const USER_RE = /^[a-z0-9._-]{3,32}$/;
const getUser = (n) => { refreshUsers(); return typeof n === 'string' && hasOwn(users, n) ? users[n] : null; };

async function makeHash(pw) {
  const salt = crypto.randomBytes(16);
  const h = await scrypt(pw, salt, 64);
  return { salt: salt.toString('hex'), hash: h.toString('hex') };
}
const DUMMY = { salt: '00'.repeat(16), hash: '00'.repeat(64) };
async function checkPw(u, pw) {
  const rec = u || DUMMY; // tetap hitung agar waktu respons sama untuk akun yang tidak ada
  const h = await scrypt(pw, Buffer.from(rec.salt, 'hex'), 64);
  const ok = crypto.timingSafeEqual(h, Buffer.from(rec.hash, 'hex'));
  return !!u && ok;
}
function randomPw() {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
  let s = '';
  for (let i = 0; i < 12; i++) s += abc[crypto.randomInt(abc.length)];
  return s;
}
async function setUserPw(name, pw) {
  if (!USER_RE.test(name)) throw new Error('Nama pengguna: 3-32 karakter, hanya huruf kecil, angka, titik, garis bawah, atau strip.');
  if (typeof pw !== 'string' || pw.length < 8 || pw.length > 200) throw new Error('Kata sandi minimal 8 karakter.');
  const h = await makeHash(pw);
  users[name] = { salt: h.salt, hash: h.hash, created: (users[name] && users[name].created) || new Date().toISOString() };
  saveUsers();
}

/* ---------- sesi (cookie bertanda tangan, tahan restart server) ---------- */
let SECRET;
try { SECRET = fs.readFileSync(F_SECRET, 'utf8').trim(); } catch (e) {
  if (e.code !== 'ENOENT') throw e;
}
if (!SECRET) {
  SECRET = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(F_SECRET, SECRET, { mode: 0o600 });
}
const sign = (s) => crypto.createHmac('sha256', SECRET).update(s).digest('base64url');
function makeToken(name) {
  const p = Buffer.from(JSON.stringify({ u: name, e: Date.now() + SESSION_MS, v: users[name].hash.slice(0, 12) })).toString('base64url');
  return p + '.' + sign(p);
}
function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((kv) => {
    const i = kv.indexOf('=');
    if (i < 0) return;
    try { out[kv.slice(0, i).trim()] = decodeURIComponent(kv.slice(i + 1).trim()); } catch (e) { /* abaikan */ }
  });
  return out;
}
function userFrom(req) {
  const c = parseCookies(req).sid;
  if (!c) return null;
  const i = c.indexOf('.');
  if (i < 1) return null;
  const p = c.slice(0, i);
  const a = Buffer.from(c.slice(i + 1));
  const b = Buffer.from(sign(p));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  let d;
  try { d = JSON.parse(Buffer.from(p, 'base64url').toString('utf8')); } catch (e) { return null; }
  const u = getUser(d && d.u);
  if (!u || !(d.e > Date.now()) || d.v !== u.hash.slice(0, 12)) return null; // ganti sandi = semua sesi lama tidak berlaku
  return d.u;
}
const isHttps = (req) => !!(req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https');
function sidCookie(req, val, maxAge) {
  return 'sid=' + val + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + maxAge + (isHttps(req) ? '; Secure' : '');
}

/* ---------- pembatas percobaan login ---------- */
const fails = new Map();
const clientIp = (req) => (TRUST_PROXY && req.headers['x-forwarded-for'] ? String(req.headers['x-forwarded-for']).split(',')[0].trim() : req.socket.remoteAddress) || '?';
function limited(ip) {
  const f = fails.get(ip);
  if (!f) return false;
  if (Date.now() - f.t > LOGIN_WINDOW) { fails.delete(ip); return false; }
  return f.n >= LOGIN_MAX_FAIL;
}
function addFail(ip) {
  const f = fails.get(ip);
  if (!f || Date.now() - f.t > LOGIN_WINDOW) fails.set(ip, { n: 1, t: Date.now() });
  else f.n++;
}
setInterval(() => { const now = Date.now(); fails.forEach((f, k) => { if (now - f.t > LOGIN_WINDOW) fails.delete(k); }); }, 60000).unref();

/* ---------- data santri & setoran ---------- */
let db = readJson(F_DB, null) || {};
db.santri = db.santri || {};
db.setoran = db.setoran || {};
const saveDb = () => writeJson(F_DB, db);

class Bad extends Error {}
const bad = (m) => { throw new Bad(m); };
function str(v, max, req, nama) {
  if (v == null) v = '';
  if (typeof v !== 'string') bad(nama + ' tidak valid.');
  v = v.trim();
  if (req && !v) bad(nama + ' wajib diisi.');
  if (v.length > max) bad(nama + ' terlalu panjang (maks ' + max + ' karakter).');
  return v;
}
function num(v, min, max, nama) {
  if (typeof v === 'string' && v.trim() === '') bad(nama + ' tidak valid.');
  v = Number(v);
  if (!Number.isFinite(v) || v < min || v > max) bad(nama + ' harus antara ' + min + ' dan ' + max + '.');
  return v;
}
function int(v, min, max, nama) {
  v = num(v, min, max, nama);
  if (!Number.isInteger(v)) bad(nama + ' harus bilangan bulat.');
  return v;
}
function cleanSantri(r) {
  const o = { nama: str(r.nama, 60, true, 'Nama'), halaqah: str(r.halaqah, 40, false, 'Halaqah'), target: num(r.target, 1, 100, 'Target'), dasar: {} };
  if (r.dasar != null) {
    if (typeof r.dasar !== 'object' || Array.isArray(r.dasar)) bad('Data hafalan dasar tidak valid.');
    Object.keys(r.dasar).forEach((k) => {
      const j = Number(k);
      if (!Number.isInteger(j) || j < 1 || j > 30) bad('Nomor juz tidak valid.');
      o.dasar[j] = num(r.dasar[k], 0, 20, 'Halaman hafalan dasar');
    });
  }
  if (r.contoh === true) o.contoh = true;
  return o;
}
function cleanSetoran(r) {
  const tgl = typeof r.tanggal === 'string' ? r.tanggal : '';
  const d = new Date(tgl + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl) || isNaN(d) || d.toISOString().slice(0, 10) !== tgl) bad('Tanggal tidak valid.');
  if (d.getTime() > Date.now() + 2 * 864e5) bad('Tanggal tidak boleh melewati hari ini.');
  if (typeof r.santriId !== 'string' || !ID_RE.test(r.santriId)) bad('Santri tidak valid.');
  if (r.jenis !== 'ziyadah' && r.jenis !== 'murajaah') bad('Jenis setoran tidak valid.');
  if (!['lancar', 'cukup', 'ulang'].includes(r.nilai)) bad('Nilai kelancaran tidak valid.');
  const dari = int(r.dari, 1, 286, 'Ayat awal');
  const sampai = int(r.sampai, 1, 286, 'Ayat akhir');
  if (sampai < dari) bad('Ayat akhir harus sama atau setelah ayat awal.');
  const o = {
    santriId: r.santriId, tanggal: tgl, jenis: r.jenis,
    juz: int(r.juz, 1, 30, 'Juz'), surah: int(r.surah, 1, 114, 'Surah'),
    dari, sampai, halaman: num(r.halaman, 0.25, 20, 'Jumlah halaman'),
    nilai: r.nilai, catatan: str(r.catatan, 300, false, 'Catatan'),
  };
  if (r.contoh === true) o.contoh = true;
  return o;
}
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
const CLEAN = { santri: cleanSantri, setoran: cleanSetoran };
const isCol = (c) => c === 'santri' || c === 'setoran';

/* Terapkan perubahan pada salinan, periksa semuanya, baru simpan (semua berhasil atau tidak sama sekali). */
function applyOps(put, del) {
  const w = { santri: Object.assign({}, db.santri), setoran: Object.assign({}, db.setoran) };
  let saved = null;
  ['santri', 'setoran'].forEach((col) => {
    put.forEach((p) => {
      if (p.col !== col) return;
      const rec = CLEAN[col](p.rec);
      rec.id = p.id;
      w[col][p.id] = rec;
      saved = rec;
    });
  });
  del.forEach((d) => {
    if (d.col === 'santri') {
      delete w.santri[d.id];
      Object.keys(w.setoran).forEach((k) => { if (w.setoran[k].santriId === d.id) delete w.setoran[k]; });
    } else delete w.setoran[d.id];
  });
  Object.keys(w.setoran).forEach((k) => { if (!hasOwn(w.santri, w.setoran[k].santriId)) bad('Santri untuk setoran ini tidak ditemukan.'); });
  db = { santri: w.santri, setoran: w.setoran };
  saveDb();
  return saved;
}
function checkItem(it, needRec) {
  if (!it || typeof it !== 'object' || !isCol(it.col) || typeof it.id !== 'string' || !ID_RE.test(it.id)) bad('Permintaan tidak valid.');
  if (needRec && (!it.rec || typeof it.rec !== 'object' || Array.isArray(it.rec))) bad('Permintaan tidak valid.');
}

/* ---------- HTTP ---------- */
class HttpErr extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
function secHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Content-Security-Policy', CSP);
}
function send(res, status, obj, headers) {
  const body = JSON.stringify(obj);
  res.writeHead(status, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': Buffer.byteLength(body) }, headers || {}));
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    const ct = String(req.headers['content-type'] || '');
    if (!ct.toLowerCase().startsWith('application/json')) return reject(new HttpErr(415, 'Format permintaan tidak didukung.'));
    let n = 0; const ch = []; let over = false;
    req.on('data', (c) => { if (over) return; n += c.length; if (n > MAX_BODY) { over = true; reject(new HttpErr(413, 'Data terlalu besar.')); return; } ch.push(c); });
    req.on('end', () => {
      if (over) return;
      try { const s = Buffer.concat(ch).toString('utf8'); resolve(s ? JSON.parse(s) : {}); } catch (e) { reject(new HttpErr(400, 'Format data tidak valid.')); }
    });
    req.on('error', reject);
  });
}
function checkOrigin(req) {
  const o = req.headers.origin;
  if (!o) return;
  let h = null;
  try { h = new URL(o).host; } catch (e) { /* h tetap null */ }
  if (h !== req.headers.host) throw new HttpErr(403, 'Permintaan ditolak.');
}
function needUser(req) {
  const u = userFrom(req);
  if (!u) throw new HttpErr(401, 'Anda belum masuk atau sesi sudah berakhir. Silakan masuk lagi.');
  return u;
}

async function api(req, res, p) {
  const m = req.method;
  if (m !== 'GET' && m !== 'HEAD') checkOrigin(req);

  if (p === '/api/me' && m === 'GET') {
    const u = userFrom(req);
    return send(res, 200, { user: u ? { username: u } : null });
  }
  if (p === '/api/data' && m === 'GET') { // terbuka untuk pengunjung (hanya baca)
    return send(res, 200, { santri: Object.values(db.santri), setoran: Object.values(db.setoran) });
  }
  if (p === '/api/login' && m === 'POST') {
    const ip = clientIp(req);
    if (limited(ip)) throw new HttpErr(429, 'Terlalu banyak percobaan masuk. Tunggu beberapa menit lalu coba lagi.');
    const b = await readBody(req);
    const name = String((b && b.username) || '').trim().toLowerCase();
    const pw = String((b && b.password) || '');
    if (!name || !pw) throw new HttpErr(400, 'Isi nama pengguna dan kata sandi.');
    const ok = pw.length <= 200 && (await checkPw(getUser(name), pw));
    if (!ok) { addFail(ip); throw new HttpErr(401, 'Nama pengguna atau kata sandi salah.'); }
    fails.delete(ip);
    return send(res, 200, { user: { username: name } }, { 'Set-Cookie': sidCookie(req, makeToken(name), SESSION_MS / 1000) });
  }
  if (p === '/api/logout' && m === 'POST') {
    return send(res, 200, { ok: true }, { 'Set-Cookie': sidCookie(req, '', 0) });
  }

  const mm = p.match(/^\/api\/(santri|setoran)\/([A-Za-z0-9][A-Za-z0-9_-]{0,63})$/);
  if (mm && m === 'PUT') {
    needUser(req);
    const rec = await readBody(req);
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) throw new HttpErr(400, 'Format data tidak valid.');
    const saved = applyOps([{ col: mm[1], id: mm[2], rec }], []);
    return send(res, 200, { record: saved });
  }
  if (mm && m === 'DELETE') {
    needUser(req);
    applyOps([], [{ col: mm[1], id: mm[2] }]);
    return send(res, 200, { ok: true });
  }
  if (p === '/api/bulk' && m === 'POST') {
    needUser(req);
    const b = await readBody(req);
    const put = Array.isArray(b.put) ? b.put : [];
    const del = Array.isArray(b.del) ? b.del : [];
    if (put.length + del.length > 3000) throw new HttpErr(413, 'Terlalu banyak data sekaligus.');
    put.forEach((it) => checkItem(it, true));
    del.forEach((it) => checkItem(it, false));
    applyOps(put, del);
    return send(res, 200, { ok: true });
  }
  throw new HttpErr(404, 'Tidak ditemukan.');
}

const FILES = { '/': 'index.html', '/index.html': 'index.html', '/style.css': 'style.css', '/script.js': 'script.js', '/logo.baru.png': 'logo.baru.png' };
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png' };
function serveStatic(req, res, p) {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end(); }
  const name = hasOwn(FILES, p) ? FILES[p] : null; // hanya berkas daftar putih yang dilayani (folder data/ dan server.js aman)
  if (!name) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Halaman tidak ditemukan.'); }
  fs.readFile(path.join(ROOT, name), (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Halaman tidak ditemukan.'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(name)] || 'application/octet-stream', 'Content-Length': buf.length, 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : buf);
  });
}

const server = http.createServer(async (req, res) => {
  secHeaders(res);
  try {
    const p = new URL(req.url, 'http://x').pathname;
    if (p.startsWith('/api/')) await api(req, res, p);
    else serveStatic(req, res, p);
  } catch (e) {
    if (e instanceof HttpErr) {
      if (e.status === 413) { res.setHeader('Connection', 'close'); res.on('finish', () => req.socket.destroy()); }
      return send(res, e.status, { error: e.message });
    }
    if (e instanceof Bad) return send(res, 400, { error: e.message });
    console.error(e);
    send(res, 500, { error: 'Terjadi kesalahan di server.' });
  }
});

/* ---------- perintah di terminal & start ---------- */
async function cli(a) {
  const [cmd, name, pw] = a;
  if (cmd === 'adduser') {
    if (!name || !pw) throw new Error('Pemakaian: node server.js adduser <nama> <kata sandi>');
    const baru = !getUser(name.toLowerCase());
    await setUserPw(name.toLowerCase(), pw);
    console.log((baru ? 'Akun dibuat: ' : 'Kata sandi diganti: ') + name.toLowerCase());
  } else if (cmd === 'deluser') {
    if (!name || !getUser(name.toLowerCase())) throw new Error('Akun tidak ditemukan.');
    if (Object.keys(users).length === 1) throw new Error('Tidak bisa menghapus akun terakhir.');
    delete users[name.toLowerCase()];
    saveUsers();
    console.log('Akun dihapus: ' + name.toLowerCase());
  } else if (cmd === 'users') {
    const k = Object.keys(users);
    console.log(k.length ? k.join('\n') : '(belum ada akun)');
  } else {
    throw new Error('Perintah tidak dikenal. Pilihan: adduser, deluser, users');
  }
}

async function bootstrap() {
  if (Object.keys(users).length) return;
  const name = (process.env.ADMIN_USER || 'admin').toLowerCase();
  const fromEnv = !!process.env.ADMIN_PASS;
  const pw = process.env.ADMIN_PASS || randomPw();
  await setUserPw(name, pw);
  console.log('\n==============================================');
  console.log(' Akun pertama dibuat');
  console.log('   Nama pengguna : ' + name);
  console.log('   Kata sandi    : ' + (fromEnv ? '(dari ADMIN_PASS)' : pw));
  if (!fromEnv) console.log(' Catat sekarang, kata sandi ini tidak ditampilkan lagi.');
  console.log(' Ganti/tambah akun: node server.js adduser <nama> <kata sandi>');
  console.log('==============================================\n');
}

(async () => {
  const a = process.argv.slice(2);
  if (a.length) {
    try { await cli(a); } catch (e) { console.error(e.message); process.exitCode = 1; }
    return;
  }
  await bootstrap();
  server.listen(PORT, HOST, () => console.log('Pantau Hafalan Santri berjalan di http://localhost:' + PORT));
})().catch((e) => { console.error(e); process.exit(1); });
