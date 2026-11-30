# **projek.md — Spesifikasi Teknis Incomend**

# **1\. Gambaran Umum Proyek**

* **Nama Aplikasi:** Incomend — Sistem Informasi Manajemen Inventaris dan Peminjaman Barang Berbasis Web App pada UKM O-MACO Fasilkom Universitas Jember.  
* **Sponsor Proyek:** Ega Felix Cavan (Ketua Umum UKM O-MACO Fasilkom UNEJ).  
* **Tujuan Utama:** Menyediakan katalog inventaris real-time, memangkas waktu pengajuan peminjaman dari 15–30 menit menjadi 3–5 menit, menurunkan kesalahan pencatatan manual sekitar 75%, dan mengganti surat cetak menjadi surat digital (PDF).  
* **Target Pengguna:** Civitas akademika UNEJ serta civitas/UKM olahraga dari kampus lain di wilayah Jember.  
* **Bahasa Utama:** Bahasa Indonesia.

# **2\. Arsitektur & Stack Teknologi**

Karena implementasi menggunakan web natif tanpa framework, arsitektur dirancang modular agar mudah diuji di browser sekaligus siap disambungkan ke backend di kemudian hari:

* **Markup:** HTML5 Semantik (dipisah per halaman dan peran agar struktur DOM ringan).  
* **Styling:** CSS3 Natif dengan CSS Variables (`:root`), Flexbox, CSS Grid, dan `@media print` untuk cetak surat peminjaman.  
* **Logic:** Vanilla JavaScript (ES6 Modules) dengan pemisahan layer antara UI (DOM rendering), Business Logic, dan Data/Storage Service.  
* **Penyimpanan Data (Mode Prototipe vs Produksi):**  
  * **Tahap Awal (Pure Frontend):** Menggunakan `localStorage` yang dibungkus dalam modul `js/services/storage.js` dengan seed data awal dari Object Diagram (akun Felix, Jul, Galang, dan item Bola Futsal).  
  * **Tahap Produksi:** Cukup mengganti isi fungsi di `js/services/api.js` menjadi `fetch()` ke REST API backend tanpa mengubah kode UI.  
* **Catatan Keterbatasan Browser (Penting):**  
  * **SMTP Email:** JavaScript di sisi klien (browser) tidak dapat terhubung langsung ke server SMTP secara aman karena berisiko membocorkan `api_key`. Untuk versi murni frontend, fungsi `sendEmail()` disimulasikan dengan mencatat log ke `localStorage` \+ menampilkan Toast notifikasi; untuk produksi, wajib dihubungkan ke endpoint backend atau layanan relay seperti EmailJS.  
  * **Unduh Surat PDF:** Diimplementasikan secara natif menggunakan halaman pratinjau surat \+ `window.print()` dengan aturan `@media print` (atau opsi tambahan pustaka ringan seperti `html2pdf.js` jika ingin tombol unduh langsung).

# **3\. Struktur Direktori Proyek**

```
incomend-web/
├── index.html                    # Landing page publik + tombol Login/Register
├── login.html                    # Halaman Login (semua role)
├── register.html                 # Halaman Registrasi (khusus Peminjam)
├── pages/
│   ├── peminjam/
│   │   ├── dashboard.html        # Beranda & ringkasan status peminjaman
│   │   ├── katalog.html          # Katalog barang & form ajukan peminjaman
│   │   ├── peminjaman.html       # Daftar peminjaman aktif, batal, surat, kembalikan
│   │   ├── riwayat.html          # Riwayat peminjaman selesai/ditolak/dibatalkan
│   │   └── profil.html           # Lihat/edit akun & logout
│   ├── ketum/
│   │   ├── dashboard.html        # Ringkasan pengajuan menunggu persetujuan
│   │   ├── pengajuan.html        # Daftar & detail pengajuan (Setujui/Tolak)
│   │   ├── katalog.html          # Lihat katalog barang (read-only)
│   │   ├── akun-sarpras.html     # Kelola (lihat & edit) akun Sarpras
│   │   ├── akun-peminjam.html    # Lihat daftar & detail akun Peminjam
│   │   ├── riwayat.html          # Riwayat seluruh peminjaman
│   │   └── profil.html           # Lihat/edit akun Ketum & logout
│   ├── sarpras/
│   │   ├── dashboard.html        # Ringkasan stok & pengembalian perlu validasi
│   │   ├── katalog.html          # CRUD barang & ubah status barang
│   │   ├── laporan.html          # Laporan peminjaman & validasi pengembalian
│   │   ├── akun-peminjam.html    # Lihat daftar & detail akun Peminjam
│   │   ├── riwayat.html          # Riwayat seluruh peminjaman
│   │   └── profil.html           # Lihat/edit akun Sarpras & logout
│   └── shared/
│       ├── notifikasi.html       # Halaman daftar & detail notifikasi (semua role)
│       └── surat-peminjaman.html # Template surat digital siap cetak/PDF
├── css/
│   ├── tokens.css                # Variabel warna, tipografi, spacing, radius
│   ├── global.css                # Reset CSS, base typography, utility classes
│   ├── layout.css                # Sidebar, topbar, grid utama, responsive nav
│   ├── components.css            # Button, card, badge, table, modal, toast, form
│   ├── auth.css                  # Styling khusus landing, login, register
│   └── print.css                 # Styling khusus @media print surat PDF
└── js/
    ├── config/
    │   └── seed.js               # Data awal (Felix, Jul, Galang, Bola Futsal)
    ├── services/
    │   ├── storage.js            # Wrapper localStorage (CRUD entitas)
    │   ├── auth.js               # Login, register, logout, RBAC route guard
    │   └── emailMock.js          # Simulasi SMTP Email & pencatatan Notification
    ├── utils/
    │   ├── validator.js          # Cek null, format email, validasi tanggal/qty
    │   └── ui.js                 # Helper modal konfirmasi, toast, format tanggal
    └── pages/                    # Script spesifik per halaman/fitur
```

# **4\. Matriks Hak Akses (RBAC) & Pemetaan 22 Fitur**

Sistem menerapkan Role-Based Access Control (RBAC) sehingga menu dan halaman otomatis beradaptasi sesuai role yang sedang login.

| Modul | Fitur (Sesuai Use Case & Activity) | Peminjam | Ketua Umum | Sarpras | Memicu SMTP Email |
| :---- | :---- | :---- | :---- | :---- | :---- |
| Auth | Registrasi Akun | Ya | Tidak | Tidak | Tidak |
| Auth | Login & Logout | Ya | Ya | Ya | Tidak |
| Akun | Lihat & Ubah Profil Sendiri | Ya | Ya | Ya | Tidak |
| Akun | Lihat & Ubah Data Akun Sarpras | Tidak | Ya | Tidak | Tidak |
| Akun | Lihat Data Akun Peminjam | Tidak | Ya | Ya | Tidak |
| Katalog | Lihat Daftar & Detail Barang | Ya | Ya | Ya | Tidak |
| Katalog | Tambah, Ubah, Hapus (Soft-Delete), Ubah Status Barang | Tidak | Tidak | Ya | Tidak |
| Peminjaman | Buat Pengajuan Peminjaman | Ya | Tidak | Tidak | Tidak |
| Peminjaman | Lihat Data / Laporan Peminjaman | Ya | Ya | Ya | Tidak |
| Peminjaman | Batalkan Peminjaman (isi alasan) | Ya | Tidak | Tidak | Ya |
| Peminjaman | Unduh Surat Peminjaman (PDF) | Ya | Tidak | Tidak | Tidak |
| Peminjaman | Konfirmasi Pengajuan (Setujui / Tolak \+ alasan) | Tidak | Ya | Tidak | Ya |
| Pengembalian | Konfirmasi Pengembalian Barang | Ya | Tidak | Tidak | Ya |
| Pengembalian | Validasi Pengembalian Barang | Tidak | Tidak | Ya | Ya |
| Monitoring | Lihat Riwayat Peminjaman & Notifikasi | Ya | Ya | Ya | Tidak |

# **5\. Skema Data (JSON) & Siklus Status (State Machine)**

Struktur objek JavaScript diselaraskan langsung dengan Class Diagram dan Object Diagram:

* `users`: `{ id_account, name, username, email, password, role: "peminjam" | "ketum" | "sarpras", organization_name? }`  
* `items`: `{ id_item, item_name, quantity, description, status: "Available" | "Unavailable" }` (katalog hanya mengenal Tersedia/Tidak Tersedia; penghapusan data memakai penanda internal `Deleted` yang tidak ditampilkan di katalog).  
* `borrowings`: `{ id_borrowing, id_account, institution_name, organization_name, borrowing_date, return_date, status: "Pending" | "Approved" | "Rejected" | "Cancelled" | "Returned" | "Validated", stock_deducted, file_pdf, reason? }`  
* `borrowing_details`: `{ id_detail, id_borrowing, id_item, quantity }`  
* `returns`: `{ id_return, id_borrowing, return_date, condition, status: "Waiting Validation" | "Validated" }`  
* `notifications`: `{ id_notification, id_account, title, message, date, status: "Terkirim" | "Dibaca" }`

## **Alur Transisi Status (State Machine):**

1. Peminjam mengajukan barang berstatus `Available` \$\\rightarrow\$ status peminjaman `Pending`; stok langsung dikurangi sesuai jumlah pinjaman (jika habis, status katalog menjadi `Unavailable`).  
2. Jika Peminjam membatalkan sebelum disetujui \$\\rightarrow\$ status `Cancelled` dan stok dikembalikan.  
3. Ketum meninjau pengajuan: jika ditolak \$\\rightarrow\$ `Rejected` dan stok dikembalikan; jika disetujui \$\\rightarrow\$ `Approved` (stok tetap terkunci, surat PDF aktif).  
4. Peminjam mengonfirmasi pengembalian \$\\rightarrow\$ status `Returned` (menunggu konfirmasi Sarpras).  
5. Sarpras memvalidasi pengembalian \$\\rightarrow\$ status `Validated`, stok dikembalikan, dan status katalog kembali `Available` bila masih ada stok.

# **6\. Aturan Validasi & Bisnis Kunci**

* **Validasi Form Ketat:** Setiap form wajib mengecek null/empty terlebih dahulu sebelum cek validitas format (email, jumlah \$\\le\$ stok, tanggal kembali \$\\ge\$ tanggal pinjam), lalu menampilkan pesan error spesifik tanpa menghapus isian pengguna.  
* **Konfirmasi Aksi Kritis:** Aksi ubah profil, edit/hapus barang, batal pinjam, setujui/tolak pengajuan, konfirmasi/validasi pengembalian, dan logout wajib memunculkan modal pop-up konfirmasi ("Yakin / Tidak").  
* **Proteksi Status:**  
  * Barang tidak bisa dipinjam jika status bukan `Available`.  
  * Peminjaman yang sudah `Approved` tidak bisa dibatalkan.  
  * Surat PDF hanya bisa diunduh dan pengembalian hanya bisa dikonfirmasi jika status sudah `Approved`.  
  * Sarpras hanya bisa memvalidasi pengembalian jika Peminjam sudah mengonfirmasi pengembalian.

# **7\. Roadmap Implementasi**

1. **Fase 1 — Fondasi & Auth:** Buat `tokens.css`, `global.css`, `components.css`, `storage.js`, `seed.js`, `auth.js`, lalu bangun `index.html`, `login.html`, dan `register.html` lengkap dengan RBAC route guard.  
2. **Fase 2 — Katalog & Manajemen Barang (Sarpras):** Bangun `layout.css` (sidebar/topbar dinamis sesuai role) dan halaman katalog untuk semua role, termasuk fitur CRUD \+ ubah status barang untuk Sarpras.  
3. **Fase 3 — Siklus Peminjaman & Pengembalian:** Implementasikan form pengajuan (Peminjam), pembatalan beralasan, persetujuan/penolakan Ketum, konfirmasi pengembalian Peminjam, dan validasi Sarpras.  
4. **Fase 4 — Surat PDF, Notifikasi, & Kelola Akun:** Buat template `surat-peminjaman.html` \+ `print.css`, integrasikan `emailMock.js` ke halaman `notifikasi.html`, serta lengkapi halaman kelola akun Sarpras/Peminjam dan riwayat.  
5. **Fase 5 — Pengujian End-to-End:** Uji seluruh skenario positif dan negatif (data kosong, status tidak sesuai, lintas role, dan tampilan mobile).

