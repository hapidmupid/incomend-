# **desain.md — Panduan Sistem Desain UI/UX Incomend**

# **1\. Filosofi Desain & Arah Visual**

* **Karakter Visual:** Clean, Sporty-Modern, dan Campus-Friendly — dirancang khusus agar menarik bagi mahasiswa/Gen Z sekaligus mencerminkan identitas organisasi olahraga (UKM O-MACO).  
* **Prinsip Utama:**  
  * **Kejelasan Status Sekilas:** Status barang (*Available/Unavailable*) dan status peminjaman (*Pending*, *Approved*, *Returned*, *Validated*) harus langsung terbaca lewat *color-coded badge* tanpa perlu membaca paragraf panjang.  
  * **Minim Friksi:** Formulir pengajuan dibuat ringkas agar target waktu pengajuan 3–5 menit benar-benar tercapai.  
  * **Adaptif & Responsif:** Nyaman digunakan dari laptop (pengurus mengelola tabel data) maupun smartphone (mahasiswa meminjam barang di lapangan).

# **2\. Design Tokens (CSS Custom Properties)**

Simpan definisi berikut di `css/tokens.css` agar seluruh halaman konsisten:

```
:root {
  /* Brand Colors - Merah & Hitam dengan latar putih bersih */
  --color-primary: #b91c1c;        /* Merah utama (aksi primer) */
  --color-primary-hover: #991b1b;
  --color-primary-soft: #fee2e2;
  --color-accent: #111827;         /* Hitam (aksen & CTA sekunder) */

  /* Neutral Colors */
  --bg-page: #f8fafc;              /* Latar belakang halaman */
  --bg-surface: #ffffff;           /* Kartu, modal, sidebar */
  --border-color: #e2e8f0;
  --text-main: #0f172a;
  --text-muted: #64748b;

  /* Semantic / Status Colors */
  --status-available-bg: #fee2e2;  --status-available-text: #b91c1c;
  --status-pending-bg: #fef9c3;    --status-pending-text: #854d0e;
  --status-approved-bg: #dbeafe;   --status-approved-text: #1e40af;
  --status-returned-bg: #f3e8ff;   --status-returned-text: #6b21a8;
  --status-danger-bg: #fee2e2;     --status-danger-text: #991b1b;

  /* Typography */
  --font-sans: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  --text-xs: 0.75rem;   /* 12px - Badge, caption */
  --text-sm: 0.875rem;  /* 14px - Body tabel, label form */
  --text-base: 1rem;    /* 16px - Body utama */
  --text-lg: 1.25rem;   /* 20px - Judul kartu/modal */
  --text-xl: 1.5rem;    /* 24px - Judul halaman */

  /* Spacing, Radius & Elevation */
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-pill: 9999px;
  --shadow-sm: 0 1px 3px rgba(15, 23, 42, 0.08);
  --shadow-md: 0 8px 24px rgba(15, 23, 42, 0.12);
}
```

# **3\. Sistem Tata Letak (Layout) & Responsivitas**

Aplikasi menggunakan pola App Shell yang berubah otomatis berdasarkan ukuran layar:

* **Desktop (≥ 1024px):**  
  * **Sidebar Kiri (260px, fixed):** Logo Incomend, role badge aktif (mis. "Ketua Umum"), daftar menu navigasi sesuai RBAC, dan pintasan Profil/Logout di bagian bawah.  
  * **Topbar (64px):** Judul halaman aktif, kolom pencarian cepat, dan ikon lonceng Notifikasi dengan indikator titik merah (*unread badge*).  
  * **Main Content Area:** Maksimal lebar 1200px dengan padding 24px–32px, menggunakan CSS Grid (`repeat(auto-fill, minmax(260px, 1fr))`) untuk katalog barang.  
* **Tablet & Mobile (\< 1024px):**  
  * Sidebar disembunyikan menjadi *slide-over drawer* (tombol hamburger di Topbar) atau *Bottom Navigation Bar* (maksimal 4–5 menu utama) agar mudah dijangkau ibu jari.  
  * Tabel data peminjaman/riwayat dibungkus `.table-responsive` (`overflow-x: auto`) atau diubah menjadi tampilan *stacked card* pada layar \< 640px.

# **4\. Peta Navigasi UI per Role (RBAC)**

| Role | Menu Sidebar Utama | Fokus Tampilan Dashboard |
| :---- | :---- | :---- |
| **Peminjam** | Beranda, Katalog Barang, Peminjaman Saya, Riwayat, Profil | Kartu status peminjaman aktif \+ tombol cepat "Pinjam Barang". Notifikasi diakses via lonceng topbar kanan atas. |
| **Ketua Umum** | Beranda, Pengajuan Peminjaman, Katalog Barang, Kelola Sarpras, Data Peminjam, Riwayat, Profil | Jumlah pengajuan *Pending* yang butuh persetujuan \+ daftar antrean terbaru. Notifikasi diakses via lonceng topbar kanan atas. |
| **Sarpras** | Beranda, Kelola Katalog, Laporan & Validasi, Data Peminjam, Riwayat, Profil | Total stok *Available* vs *Unavailable* \+ daftar barang berstatus *Returned* yang butuh validasi. Notifikasi diakses via lonceng topbar kanan atas. |

# **5\. Spesifikasi Komponen UI Utama**

* **Kartu Barang (`.item-card`):** Menampilkan foto/ikon kategori olahraga, nama barang, badge status (Tersedia / Tidak Tersedia), jumlah stok yang tersedia, serta tombol aksi kontekstual ("Pinjam" untuk Peminjam; "Edit / Ubah Status / Hapus" untuk Sarpras). Tidak ada field kondisi barang pada katalog.  
* **Badge Status (`.badge`):** Berbentuk pill (`border-radius: 9999px`) dengan teks semi-bold 12px:  
  * **Tersedia / Validated:** Merah lembut / brand badge.  
  * **Menunggu Persetujuan:** Kuning lembut.  
  * **Disetujui:** Biru lembut.  
  * **Menunggu Validasi Sarpras:** Ungu lembut.  
  * **Ditolak / Dibatalkan / Tidak Tersedia:** Merah lembut.  
* **Modal Konfirmasi & Input Alasan (`.modal-overlay`):** Digunakan untuk seluruh titik keputusan di Activity Diagram. Dilengkapi judul jelas, teks pertanyaan (mis. "Apakah Anda yakin ingin membatalkan peminjaman?"), textarea wajib isi khusus untuk Alasan Pembatalan (Peminjam) dan Alasan Penolakan (Ketum), serta tombol Batal (sekunder) dan Yakin (primer/bahaya).  
* **Toast Notification (`.toast`):** Muncul di pojok kanan atas selama 3,5 detik untuk umpan balik sistem (contoh: "Pengajuan peminjaman berhasil", "Data tidak boleh kosong", "Status barang berhasil diubah").  
* **Template Surat Peminjaman (`surat-peminjaman.html` \+ `print.css`):** Menggunakan tata letak formal A4 (kop surat UKM O-MACO Fasilkom UNEJ, nomor surat, tabel barang yang dipinjam dari BorrowingDetail, tanggal pinjam/kembali, dan kolom tanda tangan Ketua Umum & Peminjam). Saat dicetak (`@media print`), seluruh tombol navigasi disembunyikan (`display: none`).

# **6\. State Antarmuka & Micro-Interaction**

* **Empty State:** Jika daftar katalog, peminjaman, atau notifikasi kosong, tampilkan ilustrasi/ikon sederhana \+ teks informatif (contoh: "Belum ada pengajuan peminjaman aktif" \+ tombol arah ke Katalog).  
* **Validation State:** Input yang kosong atau tidak valid diberi border merah (`--status-danger-text`) dan teks bantuan tepat di bawah kolom input.  
* **Disabled State:** Tombol "Pinjam" pada barang *Unavailable*, tombol "Unduh Surat" pada peminjaman *Pending*, dan tombol "Validasi Pengembalian" sebelum peminjam konfirmasi tetap menampilkan visual feedback nonaktif atau memunculkan pesan peringatan sesuai alur Activity Diagram.

