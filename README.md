# Pantau Hafalan Santri

Website dengan **login pengelola** dan **mode pengunjung**, tanpa Firebase.
Hanya butuh Node.js 18 ke atas. Tidak ada paket tambahan yang perlu di-install.

## Menjalankan

1. Pastikan file ini satu folder: `server.js`, `index.html`, `script.js`, `style.css`, `logo.baru.png`.
2. Jalankan: `node server.js`
3. Buka `http://localhost:3000`

Saat pertama kali jalan, server membuat akun `admin` dengan kata sandi acak dan menampilkannya
**sekali** di terminal. Catat kata sandi itu.

## Mengelola akun (di terminal)

| Perintah | Fungsi |
|---|---|
| `node server.js adduser guru1 sandirahasia` | Tambah akun (atau ganti kata sandi bila sudah ada) |
| `node server.js deluser guru1` | Hapus akun |
| `node server.js users` | Lihat daftar akun |

Nama pengguna: huruf kecil, angka, titik, garis bawah, strip (3 sampai 32 karakter). Kata sandi minimal 8 karakter.

## Aturan akses

- **Login**: bisa menambah/menghapus santri dan setoran.
- **Pengunjung**: hanya bisa melihat. Aturan ini dijaga di server, bukan hanya di tampilan.

## Pengaturan (environment variable, opsional)

| Nama | Fungsi |
|---|---|
| `PORT` | Port server (bawaan 3000) |
| `DATA_DIR` | Folder data (bawaan `./data`) |
| `TRUST_PROXY=1` | Aktifkan bila di belakang proxy/hosting, agar batas percobaan login membaca IP asli |
| `ADMIN_USER`, `ADMIN_PASS` | Akun pertama untuk hosting tanpa terminal (dipakai hanya jika belum ada akun) |

## Data

Semua data tersimpan di folder `data/` (`db.json`, `users.json`, `secret.key`). **Backup folder ini**, dan jangan
dibagikan (berisi kata sandi ter-hash dan kunci sesi). Di hosting, pasang folder ini di disk permanen.
Pasang HTTPS di hosting agar kata sandi tidak terkirim polos.
