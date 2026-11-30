# Incomend

Prototype web native untuk manajemen inventaris dan peminjaman barang UKM O-MACO Fasilkom Universitas Jember. Implementasi mengikuti `projek.md` dan `desain.md` tanpa framework maupun backend.

## Menjalankan aplikasi

ES Modules perlu dibuka melalui HTTP server, bukan langsung melalui `file://`.

```bash
python -m http.server 8000
```

Lalu buka [http://localhost:8000](http://localhost:8000).

Alternatif lain dapat memakai ekstensi **Live Server** di editor kode.

## Akun demo

| Peran | Username | Kata sandi |
|---|---|---|
| Ketua Umum | `felix` | `felix123` |
| Sarpras | `jul` | `jul123` |
| Peminjam | `galang` | `galang123` |

Tombol akun demo juga tersedia pada halaman login untuk mengisi kredensial secara otomatis.

## Fitur utama

- Registrasi peminjam, login, logout, route guard, dan RBAC tiga peran.
- Katalog real-time dengan status hanya **Tersedia / Tidak Tersedia** (tanpa field kondisi); CRUD, soft-delete, dan perubahan status oleh Sarpras.
- Form pengajuan memuat instansi/fakultas (wajib) dan organisasi (opsional untuk civitas FASILKOM/individu, wajib diisi untuk fakultas/instansi di luar FASILKOM).
- Stok langsung berkurang saat pengajuan dibuat dan dikembalikan saat dibatalkan, ditolak, atau divalidasi setelah pengembalian.
- Alur status lengkap: `Pending → Approved/Rejected/Cancelled → Returned → Validated`.
- Pembatalan dan penolakan dengan alasan wajib.
- Konfirmasi serta validasi pengembalian dengan proteksi status.
- Surat peminjaman A4 yang dapat dicetak atau disimpan sebagai PDF.
- Notifikasi dan simulasi email yang dicatat pada localStorage.
- Profil, data akun, laporan, riwayat, pencarian, filter, empty state, toast, dan modal konfirmasi.
- App shell responsif dengan sidebar desktop, drawer, serta navigasi bawah pada perangkat mobile.

## Penyimpanan prototype

Data disimpan di browser dengan kunci localStorage `incomend_database_v1` (format versi 3). Data dari versi sebelumnya otomatis dimigrasikan agar stok langsung terpotong saat pengajuan, kembali saat pengembalian, dan field kondisi barang dihapus. Kata sandi pada prototype juga tersimpan lokal dalam bentuk teks biasa dan **bukan** pola yang boleh dipakai untuk produksi. Untuk memulai lagi dari seed data, hapus Site Data/localStorage untuk origin aplikasi.

Pengiriman email saat ini merupakan simulasi di `js/services/emailMock.js`. Integrasi produksi perlu menggantinya dengan endpoint backend atau relay email yang aman.

## Pengujian

Pemeriksaan sintaks:

```bash
node --check js/pages/catalog.js
```

Pemeriksaan seluruh referensi lokal:

```bash
node tests/check-references.mjs
```

Smoke test browser end-to-end (memerlukan Chrome atau Edge):

```bash
node tests/run-smoke.mjs
```

Smoke test menggunakan profil browser sementara. Ia memverifikasi seluruh halaman, RBAC, pembatalan, penolakan, persetujuan, pengembalian, validasi, notifikasi, email mock, dan surat digital tanpa mengubah data browser utama.
