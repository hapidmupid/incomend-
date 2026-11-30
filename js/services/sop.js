import { icon, openModal } from "../utils/ui.js";
import { updateById } from "./storage.js";
import { getCurrentUser } from "./auth.js";

function sopHTML() {
  return `
  <div class="sop-content">
    <div class="sop-header-banner">
      ${icon("shield")}
      <div>
        <h3>STANDAR OPERASIONAL PROSEDUR (SOP) &amp; KETENTUAN PEMINJAMAN INVENTARIS</h3>
        <p>UKM Olahraga (O-MACO) — Fakultas Ilmu Komputer Universitas Jember</p>
      </div>
    </div>

    <section class="sop-section">
      <h4>1. Syarat dan Ketentuan Peminjam</h4>
      <ol class="sop-list">
        <li>Peminjam wajib merupakan <strong>civitas akademika Universitas Jember (UNEJ)</strong> yang aktif.</li>
        <li>Peminjam dari lingkungan <strong>Fasilkom UNEJ</strong> diperbolehkan mengajukan peminjaman atas nama <strong>individu (pribadi)</strong> maupun <strong>organisasi/UKM</strong>.</li>
        <li>Peminjam dari <strong>luar Fasilkom UNEJ</strong> wajib mengajukan peminjaman atas nama <strong>organisasi/instansi/UKM</strong> dengan mencantumkan nama organisasi secara jelas.</li>
        <li>Akun peminjam harus berstatus <strong>Aktif</strong> dan tidak sedang terdaftar dalam status <em>Blacklist</em>.</li>
      </ol>
    </section>

    <section class="sop-section">
      <h4>2. Ketentuan Barang Inventaris</h4>
      <ol class="sop-list">
        <li>Barang yang dapat dipinjam hanya barang inventaris <strong>aset tetap/pinjaman milik UKM O-MACO</strong> (tidak mencakup barang habis pakai).</li>
        <li>Peminjaman hanya dapat dilakukan apabila barang berstatus <strong>Tersedia</strong> pada katalog sistem Incomend dan jumlah yang diminta <strong>tidak melebihi stok</strong> yang tersedia.</li>
        <li>Peminjam bertanggung jawab penuh atas <strong>keutuhan, kebersihan, dan keamanan</strong> barang sejak serah terima hingga dikembalikan.</li>
      </ol>
    </section>

    <section class="sop-section">
      <h4>3. Prosedur Pengajuan dan Pengambilan Barang</h4>
      <ol class="sop-list">
        <li>
          <strong>Pengecekan &amp; Registrasi:</strong> Calon peminjam mengecek ketersediaan stok barang melalui katalog daring Incomend dan melakukan registrasi/login akun.
        </li>
        <li>
          <strong>Pengisian Formulir Pengajuan:</strong> Peminjam mengisi formulir pengajuan daring secara lengkap dan benar, meliputi:
          <ul class="sop-sublist">
            <li>Identitas peminjam (Nama lengkap, NIM, Nomor HP aktif, Fakultas, Jenis peminjam: Individu/Organisasi, serta Nama Organisasi bagi peminjam luar Fasilkom).</li>
            <li>Rincian barang dan jumlah yang dipinjam.</li>
            <li>Tujuan kegiatan peminjaman.</li>
            <li>Tanggal pinjam dan tanggal kembali.</li>
          </ul>
        </li>
        <li>
          <strong>Persetujuan Ketua Umum:</strong> Pengajuan akan diperiksa dan diputuskan (<em>Disetujui / Ditolak</em>) oleh Ketua Umum UKM O-MACO. Notifikasi keputusan dikirimkan otomatis melalui email peminjam.
        </li>
        <li>
          <strong>Pembatalan:</strong> Peminjam diperbolehkan membatalkan pengajuan melalui sistem selama status peminjaman masih <em>Diajukan</em> atau <em>Disetujui</em> (sebelum pengambilan barang).
        </li>
        <li>
          <strong>Pengambilan Barang:</strong> Setelah pengajuan berstatus <em>Disetujui</em>, peminjam mengambil barang di Sekretariat UKM O-MACO sesuai jadwal yang disepakati.
        </li>
      </ol>
    </section>

    <section class="sop-section">
      <h4>4. Ketentuan Masa Pinjam dan Pengembalian</h4>
      <ol class="sop-list">
        <li>Lama peminjaman wajib mematuhi <strong>tanggal pinjam</strong> dan <strong>tanggal kembali</strong> yang tercantum pada pengajuan yang telah disetujui.</li>
        <li>Sistem akan mengirimkan <strong>email pengingat otomatis</strong> pada H-1 sebelum batas tanggal pengembalian.</li>
        <li>Peminjam wajib mengembalikan seluruh barang ke <strong>Sekretariat UKM O-MACO</strong> tepat waktu.</li>
        <li>Bagian Sarana dan Prasarana (Sarpras) akan melakukan <strong>pemeriksaan kondisi fisik</strong> barang saat pengembalian untuk menetapkan status kondisi barang (<em>Baik, Rusak Ringan, atau Rusak Berat</em>) sebelum peminjaman dinyatakan <em>Selesai</em>.</li>
      </ol>
    </section>

    <section class="sop-section">
      <h4>5. Ketentuan Pelanggaran dan Sanksi</h4>
      <p class="sop-lead">Setiap pelanggaran terhadap ketentuan peminjaman akan dicatat dalam sistem dan dikenakan sanksi sebagai berikut:</p>
      <div class="sop-table-wrap">
        <table class="sop-table">
          <thead>
            <tr>
              <th>Jenis Pelanggaran</th>
              <th>Kriteria</th>
              <th>Sanksi yang Diberlakukan</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Keterlambatan Pengembalian</strong></td>
              <td>Melewati tanggal kembali yang disetujui dan peminjaman belum diselesaikan.</td>
              <td>Akun peminjam otomatis dikenakan status <strong><em>Blacklist</em></strong> (diblokir dari layanan peminjaman berikutnya).</td>
            </tr>
            <tr>
              <td><strong>Kerusakan Ringan</strong></td>
              <td>Barang mengalami lecet/kerusakan minor berdasarkan pemeriksaan Sarpras, tetapi masih dapat digunakan/berfungsi.</td>
              <td>Peminjam diberikan sanksi <strong>Peringatan</strong> resmi yang tercatat pada riwayat akun dan log sistem.</td>
            </tr>
            <tr>
              <td><strong>Kerusakan Berat / Hilang</strong></td>
              <td>Barang rusak parah sehingga tidak dapat berfungsi seperti semula atau hilang.</td>
              <td>Peminjam <strong>wajib mengganti</strong> dengan barang yang sama persis (merk/tipe/spesifikasi setara) dan <strong>tidak dapat diganti dengan uang</strong>.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="sop-note">
        <strong>${icon("alert")} Ketentuan Khusus Penggantian Barang (Rusak Berat / Hilang):</strong>
        <ul>
          <li>Batas waktu penggantian barang maksimal <strong>1 minggu (7 hari kalender)</strong> terhitung sejak berakhirnya masa peminjaman.</li>
          <li>Pengecualian batas waktu dapat diberikan oleh Sarpras dengan pencatatan alasan resmi apabila barang memerlukan waktu pemesanan khusus (misalnya <em>pre-order</em> maksimal 1 bulan).</li>
        </ul>
      </div>
    </section>
  </div>`;
}

/**
 * Open SOP modal.
 * @param {object} options
 * @param {boolean} options.mustAccept – true = show agree checkbox & block close until accepted
 * @param {function} options.onAccepted – called after user accepts (only when mustAccept)
 */
export function openSOPModal({ mustAccept = false, onAccepted = null } = {}) {
  const checkboxHTML = mustAccept ? `
    <div class="sop-accept-row">
      <label class="sop-accept-label">
        <input type="checkbox" id="sop-accept-check">
        <span>Saya telah membaca, memahami, dan <strong>menyetujui seluruh SOP &amp; Ketentuan Peminjaman</strong> UKM O-MACO di atas.</span>
      </label>
      <p class="field-error" data-sop-error></p>
    </div>` : "";

  const footerHTML = mustAccept
    ? `<button class="btn btn-primary btn-lg btn-block" type="button" data-sop-agree disabled>${icon("check")} Saya Setuju &amp; Lanjutkan</button>`
    : `<button class="btn btn-secondary" type="button" data-modal-close>Tutup</button>`;

  const modal = openModal({
    title: "SOP & Ketentuan Peminjaman",
    description: "Standar Operasional Prosedur resmi UKM Olahraga MACO Fasilkom UNEJ.",
    large: true,
    body: sopHTML() + checkboxHTML,
    footer: footerHTML,
    onOpen: (overlay, close) => {
      if (!mustAccept) return;

      /* Prevent closing via overlay click, X button, or Escape when mustAccept */
      const originalClose = close;
      const preventClose = (event) => {
        event.stopPropagation();
        event.preventDefault();
      };

      /* Override X button */
      const closeBtn = overlay.querySelector("[data-modal-close]");
      if (closeBtn) closeBtn.style.display = "none";

      /* Override overlay click */
      overlay.addEventListener("click", (event) => {
        if (event.target === overlay) preventClose(event);
      }, true);

      /* Override escape */
      overlay.addEventListener("keydown", (event) => {
        if (event.key === "Escape") preventClose(event);
      }, true);

      const checkbox = overlay.querySelector("#sop-accept-check");
      const agreeBtn = overlay.querySelector("[data-sop-agree]");
      const errorEl = overlay.querySelector("[data-sop-error]");

      checkbox.addEventListener("change", () => {
        agreeBtn.disabled = !checkbox.checked;
        if (checkbox.checked && errorEl) errorEl.textContent = "";
      });

      agreeBtn.addEventListener("click", () => {
        if (!checkbox.checked) {
          if (errorEl) errorEl.textContent = "Anda harus menyetujui SOP & Ketentuan untuk melanjutkan.";
          return;
        }

        /* Mark SOP as accepted in user record */
        const user = getCurrentUser();
        if (user) {
          updateById("users", user.id_account, {
            sop_accepted: true,
            sop_accepted_at: new Date().toISOString()
          });
        }

        originalClose();
        if (typeof onAccepted === "function") onAccepted();
      });
    }
  });

  return modal;
}

/**
 * Check if current user needs to accept SOP.
 * Shows forced modal if they haven't accepted yet.
 */
export function checkSOPAcceptance() {
  const user = getCurrentUser();
  if (!user || user.role !== "peminjam") return;
  if (user.sop_accepted) return;

  openSOPModal({
    mustAccept: true,
    onAccepted: () => {
      /* Page continues normally after acceptance */
    }
  });
}
