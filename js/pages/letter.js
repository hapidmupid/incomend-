import { getBorrowingsDetailed, getUsersByRole, saveBorrowerSignature } from "../services/api.js";
import { requireAuth, urlFor } from "../services/auth.js";
import { borrowingNumber, escapeHTML, icon, openModal, showToast } from "../utils/ui.js";

const user = requireAuth();
const root = document.querySelector("#letter-root");

function formatIndonesianDate(value) {
  if (!value) return "4 Februari 2026";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  if (Number.isNaN(date.getTime())) return "4 Februari 2026";
  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

/* ─── Signature Pad Logic ─── */
function openSignaturePad(borrowingId, onSaved) {
  let currentTab = "draw";
  let uploadedDataUrl = null;
  let isDrawing = false;
  let lastX = 0;
  let lastY = 0;

  const modal = openModal({
    title: "Tanda Tangan Digital",
    description: "Gambar tanda tangan Anda di kanvas, atau unggah gambar tanda tangan.",
    large: true,
    body: `
      <div class="sigpad-tabs">
        <button class="sigpad-tab active" type="button" data-sig-tab="draw">${icon("edit")} Gambar TTD</button>
        <button class="sigpad-tab" type="button" data-sig-tab="upload">${icon("download")} Unggah Gambar</button>
      </div>

      <div class="sigpad-panel" data-sig-panel="draw">
        <p class="sigpad-hint">Gunakan mouse atau jari untuk menandatangani di area di bawah ini.</p>
        <div class="sigpad-canvas-wrap">
          <canvas id="sig-canvas" width="560" height="200"></canvas>
        </div>
        <div class="sigpad-draw-tools">
          <label class="sigpad-pen-size-label">
            Ketebalan pena:
            <input type="range" id="sig-pen-size" min="1" max="6" value="2.5" step="0.5">
          </label>
          <button class="btn btn-secondary btn-sm" type="button" data-sig-clear>${icon("trash")} Hapus</button>
        </div>
      </div>

      <div class="sigpad-panel" data-sig-panel="upload" style="display:none">
        <p class="sigpad-hint">Pilih file gambar tanda tangan Anda (PNG, JPG, atau WebP). Latar belakang putih akan otomatis dihapus.</p>
        <div class="sigpad-upload-zone" data-sig-dropzone>
          <input type="file" id="sig-file-input" accept="image/png,image/jpeg,image/webp" hidden>
          <div class="sigpad-upload-placeholder" data-sig-placeholder>
            ${icon("download")}
            <span>Klik untuk pilih file, atau seret gambar ke sini</span>
          </div>
          <div class="sigpad-upload-preview" data-sig-preview style="display:none">
            <img data-sig-preview-img alt="Preview tanda tangan">
          </div>
        </div>
        <button class="btn btn-secondary btn-sm" type="button" data-sig-reupload style="display:none;margin-top:8px">${icon("rotate")} Ganti Gambar</button>
      </div>
    `,
    footer: `
      <button class="btn btn-secondary" type="button" data-modal-close>Batal</button>
      <button class="btn btn-primary" type="button" data-sig-save>${icon("check")} Simpan Tanda Tangan</button>
    `,
    onOpen: (overlay, close) => {
      const canvas = overlay.querySelector("#sig-canvas");
      const ctx = canvas.getContext("2d");
      const penSizeInput = overlay.querySelector("#sig-pen-size");

      /* -- Canvas setup -- */
      function resizeCanvas() {
        const wrap = overlay.querySelector(".sigpad-canvas-wrap");
        const rect = wrap.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        const displayW = Math.min(rect.width, 580);
        const displayH = 200;
        canvas.style.width = displayW + "px";
        canvas.style.height = displayH + "px";
        canvas.width = displayW * dpr;
        canvas.height = displayH * dpr;
        ctx.scale(dpr, dpr);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = "#142c62";
      }
      resizeCanvas();

      function getPos(event) {
        const rect = canvas.getBoundingClientRect();
        const touch = event.touches?.[0];
        const clientX = touch ? touch.clientX : event.clientX;
        const clientY = touch ? touch.clientY : event.clientY;
        return { x: clientX - rect.left, y: clientY - rect.top };
      }

      function startDraw(event) {
        event.preventDefault();
        isDrawing = true;
        const pos = getPos(event);
        lastX = pos.x;
        lastY = pos.y;
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
      }

      function draw(event) {
        if (!isDrawing) return;
        event.preventDefault();
        const pos = getPos(event);
        ctx.lineWidth = Number(penSizeInput.value) || 2.5;
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
        lastX = pos.x;
        lastY = pos.y;
      }

      function endDraw(event) {
        if (!isDrawing) return;
        event.preventDefault();
        isDrawing = false;
        ctx.beginPath();
      }

      canvas.addEventListener("mousedown", startDraw);
      canvas.addEventListener("mousemove", draw);
      canvas.addEventListener("mouseup", endDraw);
      canvas.addEventListener("mouseleave", endDraw);
      canvas.addEventListener("touchstart", startDraw, { passive: false });
      canvas.addEventListener("touchmove", draw, { passive: false });
      canvas.addEventListener("touchend", endDraw);

      /* -- Clear -- */
      overlay.querySelector("[data-sig-clear]").addEventListener("click", () => {
        const dpr = window.devicePixelRatio || 1;
        ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
      });

      /* -- Tab switching -- */
      overlay.querySelectorAll("[data-sig-tab]").forEach((tab) => {
        tab.addEventListener("click", () => {
          currentTab = tab.dataset.sigTab;
          overlay.querySelectorAll("[data-sig-tab]").forEach((t) => t.classList.remove("active"));
          tab.classList.add("active");
          overlay.querySelectorAll("[data-sig-panel]").forEach((p) => {
            p.style.display = p.dataset.sigPanel === currentTab ? "" : "none";
          });
        });
      });

      /* -- Upload -- */
      const fileInput = overlay.querySelector("#sig-file-input");
      const dropzone = overlay.querySelector("[data-sig-dropzone]");
      const placeholder = overlay.querySelector("[data-sig-placeholder]");
      const preview = overlay.querySelector("[data-sig-preview]");
      const previewImg = overlay.querySelector("[data-sig-preview-img]");
      const reuploadBtn = overlay.querySelector("[data-sig-reupload]");

      function processFile(file) {
        if (!file || !file.type.startsWith("image/")) return;
        const reader = new FileReader();
        reader.addEventListener("load", () => {
          const img = new Image();
          img.addEventListener("load", () => {
            /* Remove white background */
            const tmpCanvas = document.createElement("canvas");
            tmpCanvas.width = img.naturalWidth;
            tmpCanvas.height = img.naturalHeight;
            const tmpCtx = tmpCanvas.getContext("2d");
            tmpCtx.drawImage(img, 0, 0);
            const imageData = tmpCtx.getImageData(0, 0, tmpCanvas.width, tmpCanvas.height);
            const data = imageData.data;
            for (let i = 0; i < data.length; i += 4) {
              if (data[i] > 230 && data[i + 1] > 230 && data[i + 2] > 230) {
                data[i + 3] = 0;
              }
            }
            tmpCtx.putImageData(imageData, 0, 0);
            uploadedDataUrl = tmpCanvas.toDataURL("image/png");
            previewImg.src = uploadedDataUrl;
            placeholder.style.display = "none";
            preview.style.display = "";
            reuploadBtn.style.display = "";
          });
          img.src = reader.result;
        });
        reader.readAsDataURL(file);
      }

      dropzone.addEventListener("click", (e) => {
        if (e.target.closest("[data-sig-reupload]")) return;
        fileInput.click();
      });
      fileInput.addEventListener("change", () => {
        if (fileInput.files[0]) processFile(fileInput.files[0]);
      });
      dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("dragover"); });
      dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
      dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("dragover");
        if (e.dataTransfer.files[0]) processFile(e.dataTransfer.files[0]);
      });
      reuploadBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        uploadedDataUrl = null;
        previewImg.src = "";
        placeholder.style.display = "";
        preview.style.display = "none";
        reuploadBtn.style.display = "none";
        fileInput.value = "";
        fileInput.click();
      });

      /* -- Save -- */
      overlay.querySelector("[data-sig-save]").addEventListener("click", () => {
        let dataUrl = null;

        if (currentTab === "draw") {
          /* Check if canvas is blank */
          const dpr = window.devicePixelRatio || 1;
          const w = canvas.width;
          const h = canvas.height;
          const pixels = ctx.getImageData(0, 0, w, h).data;
          let hasContent = false;
          for (let i = 3; i < pixels.length; i += 4) {
            if (pixels[i] > 0) { hasContent = true; break; }
          }
          if (!hasContent) {
            showToast("Kanvas masih kosong. Silakan gambar tanda tangan Anda terlebih dahulu.", "warning", "Belum ada tanda tangan");
            return;
          }

          /* Trim whitespace from drawn signature */
          const trimmed = trimCanvas(canvas);
          dataUrl = trimmed.toDataURL("image/png");
        } else {
          if (!uploadedDataUrl) {
            showToast("Belum ada gambar yang diunggah. Silakan pilih file tanda tangan Anda.", "warning", "Belum ada file");
            return;
          }
          dataUrl = uploadedDataUrl;
        }

        try {
          saveBorrowerSignature(borrowingId, dataUrl);
          close();
          showToast("Tanda tangan berhasil disimpan pada surat peminjaman.", "success", "Berhasil");
          if (typeof onSaved === "function") onSaved(dataUrl);
        } catch (error) {
          showToast(error.message, "error");
        }
      });
    }
  });
}

/* Trim transparent whitespace from canvas edges */
function trimCanvas(source) {
  const w = source.width;
  const h = source.height;
  const ctx = source.getContext("2d");
  const pixels = ctx.getImageData(0, 0, w, h).data;

  let top = h, left = w, right = 0, bottom = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const alpha = pixels[(y * w + x) * 4 + 3];
      if (alpha > 0) {
        if (y < top) top = y;
        if (y > bottom) bottom = y;
        if (x < left) left = x;
        if (x > right) right = x;
      }
    }
  }

  if (right <= left || bottom <= top) return source;

  const pad = 10;
  const cropX = Math.max(0, left - pad);
  const cropY = Math.max(0, top - pad);
  const cropW = Math.min(w, right - left + pad * 2);
  const cropH = Math.min(h, bottom - top + pad * 2);

  const trimmed = document.createElement("canvas");
  trimmed.width = cropW;
  trimmed.height = cropH;
  trimmed.getContext("2d").drawImage(source, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  return trimmed;
}

/* ─── Letter Render ─── */
if (user && root) {
  const id = new URLSearchParams(window.location.search).get("id");
  const borrowings = user.role === "peminjam"
    ? getBorrowingsDetailed({ userId: user.id_account })
    : getBorrowingsDetailed();
  const borrowing = borrowings.find((entry) => entry.id_borrowing === id);
  const allowedStatuses = ["Approved", "Returned", "Validated"];

  if (!borrowing || !allowedStatuses.includes(borrowing.status)) {
    root.innerHTML = `<div class="letter-page"><div class="card card-body" style="max-width:560px;margin:80px auto;text-align:center"><div class="empty-icon">${icon("alert")}</div><h1 style="font-size:1.5rem">Surat tidak tersedia</h1><p class="text-muted">Surat hanya dapat dibuka setelah pengajuan disetujui.</p><a class="btn btn-primary" href="${urlFor(user.role === "peminjam" ? "pages/peminjam/peminjaman.html" : "pages/ketum/pengajuan.html")}">${icon("arrowLeft")} Kembali</a></div></div>`;
  } else {
    renderLetter(borrowing);
  }
}

function renderLetter(borrowing) {
  const ketum = getUsersByRole("ketum")[0];
  const year = borrowing.created_at ? new Date(borrowing.created_at).getFullYear() : 2026;
  const rawNumber = borrowing.id_borrowing.replace(/^BRW-/, "").replace(/\D/g, "").slice(-3) || "117";
  const letterNumber = `${rawNumber}/UN25.15.MACO/KM/${year}`;
  const borrowerName = borrowing.borrower?.name || user.name || "Nama Peminjam";
  const borrowerNIM = borrowing.nim || borrowing.borrower?.nim || (user.id_account === borrowing.id_account ? user.nim : null) || "232410101050";
  const borrowerPhone = borrowing.phone || borrowing.borrower?.phone || (user.id_account === borrowing.id_account ? user.phone : null) || "081234567890";
  const purpose = borrowing.purpose || "Keperluan kegiatan inventaris UKM Olahraga MACO";
  const ketumName = ketum?.name || "Ega Felix Cavan";
  const ketumNIM = ketum?.nim || "232410102066";
  const letterDate = formatIndonesianDate(borrowing.created_at || borrowing.borrowing_date);

  const items = borrowing.details || [];
  const minRows = 5;
  const totalRows = Math.max(minRows, items.length);
  let tableRowsHTML = "";

  for (let i = 0; i < totalRows; i++) {
    const item = items[i];
    const rowNo = i + 1;
    const itemName = item?.item?.item_name || item?.item_name || "";
    const itemQty = item?.quantity ? String(item.quantity) : "";
    tableRowsHTML += `
      <tr>
        <td class="col-no">${rowNo}</td>
        <td class="col-item">${escapeHTML(itemName)}</td>
        <td class="col-qty">${escapeHTML(itemQty)}</td>
      </tr>`;
  }

  document.title = `Surat Permohonan Peminjaman ${rawNumber} · Incomend`;

  const backUrl = user.role === "peminjam"
    ? (borrowing.status === "Validated" ? urlFor("pages/peminjam/riwayat.html") : urlFor("pages/peminjam/peminjaman.html"))
    : urlFor("pages/ketum/riwayat.html");

  const isBorrower = user.id_account === borrowing.id_account;
  const hasSig = !!borrowing.signature_data;

  /* Peminjam signature area */
  const borrowerSignatureHTML = hasSig
    ? `<div class="signature-ttd-wrap">
        <img class="signature-ttd-img" src="${borrowing.signature_data}" alt="Tanda Tangan Peminjam">
      </div>`
    : `<div class="signature-blank-space" id="sig-area">
        ${isBorrower ? `<button class="btn btn-primary btn-sm sigpad-sign-btn no-print" type="button" data-open-sigpad>${icon("edit")} Tanda Tangani</button>` : ""}
      </div>`;

  /* Toolbar: sign button for peminjam who hasn't signed */
  const signToolbarBtn = isBorrower && !hasSig
    ? `<button class="btn btn-success" type="button" data-open-sigpad-toolbar>${icon("edit")} Tanda Tangani Surat</button>`
    : "";

  /* Status pill */
  const sigStatusHTML = hasSig
    ? `<div class="sig-status sig-status-signed no-print">${icon("checkCircle")} Surat telah ditandatangani digital oleh peminjam</div>`
    : isBorrower
      ? `<div class="sig-status sig-status-unsigned no-print">${icon("info")} Surat belum ditandatangani — klik tombol di bawah untuk tanda tangan digital</div>`
      : `<div class="sig-status sig-status-unsigned no-print">${icon("info")} Peminjam belum menandatangani surat ini</div>`;

  root.innerHTML = `<div class="letter-page">
    <div class="letter-toolbar no-print">
      <a class="btn btn-secondary" href="${backUrl}">${icon("arrowLeft")} Kembali</a>
      <div class="letter-toolbar-actions">
        ${signToolbarBtn}
        <button class="btn btn-primary" type="button" data-print>${icon("print")} Cetak / Simpan PDF</button>
      </div>
    </div>

    ${sigStatusHTML}

    <article class="letter-sheet">
      <header class="kop-surat">
        <div class="kop-logo-box">
          <img class="kop-logo" src="${urlFor("assets/img/logo-unej.png")}" alt="Logo Universitas Jember">
        </div>
        <div class="kop-text">
          <p class="kop-inst-1">KEMENTERIAN PENDIDIKAN TINGGI, SAINS,</p>
          <p class="kop-inst-2">DAN TEKNOLOGI</p>
          <p class="kop-univ">UNIVERSITAS JEMBER</p>
          <p class="kop-fakultas">FAKULTAS ILMU KOMPUTER</p>
          <p class="kop-ukm">UKM OLAHRAGA MACO</p>
          <p class="kop-addr">Jalan Kalimantan 37 - Kampus Bumi Tegal Boto Kotak Pos 159 Jember 68121</p>
          <p class="kop-phone">Telepon 0331-326911 Faksimile 0331-326911</p>
          <p class="kop-web">Website: <a href="https://ilkom.unej.ac.id" target="_blank" rel="noopener">https://ilkom.unej.ac.id</a></p>
        </div>
        <div class="kop-logo-box">
          <img class="kop-logo" src="${urlFor("assets/img/logo-maco.png")}" alt="Logo UKM-O MACO">
        </div>
      </header>
      <div class="kop-separator"></div>

      <section class="letter-title-section">
        <h2 class="letter-title-heading">SURAT PERMOHONAN PEMINJAMAN BARANG</h2>
        <p class="letter-number">Nomor : ${escapeHTML(letterNumber)}</p>
      </section>

      <p class="letter-section-text">Yang bertanda tangan di bawah ini:</p>

      <table class="letter-meta-table">
        <tr>
          <td class="field-label">Nama</td>
          <td class="field-colon">:</td>
          <td class="field-value">${escapeHTML(borrowerName)}</td>
        </tr>
        <tr>
          <td class="field-label">NIM</td>
          <td class="field-colon">:</td>
          <td class="field-value">${escapeHTML(borrowerNIM)}</td>
        </tr>
        <tr>
          <td class="field-label">No. HP</td>
          <td class="field-colon">:</td>
          <td class="field-value">${escapeHTML(borrowerPhone)}</td>
        </tr>
      </table>

      <p class="letter-section-text">
        Dengan ini mengajukan permohonan peminjaman barang inventaris Unit Kegiatan Mahasiswa Olahraga (UKM-O) MACO, untuk keperluan kegiatan dengan detail sebagai berikut:
      </p>

      <table class="letter-meta-table">
        <tr>
          <td class="field-label">Tujuan Peminjaman</td>
          <td class="field-colon">:</td>
          <td class="field-value">${escapeHTML(purpose)}</td>
        </tr>
        <tr>
          <td class="field-label">Tanggal Peminjaman</td>
          <td class="field-colon">:</td>
          <td class="field-value">${formatIndonesianDate(borrowing.borrowing_date)}</td>
        </tr>
        <tr>
          <td class="field-label">Tanggal Pengembalian</td>
          <td class="field-colon">:</td>
          <td class="field-value">${formatIndonesianDate(borrowing.return_date)}</td>
        </tr>
      </table>

      <p class="letter-items-header">Rincian Barang :</p>

      <table class="letter-table-items">
        <thead>
          <tr>
            <th class="col-no">No</th>
            <th class="col-item">Barang</th>
            <th class="col-qty">Jumlah</th>
          </tr>
        </thead>
        <tbody>
          ${tableRowsHTML}
        </tbody>
      </table>

      <p class="letter-closing">
        Demikian permohonan ini saya sampaikan, saya bertanggung jawab penuh atas keamanan dan keutuhan barang yang dipinjam.
      </p>

      <div class="letter-signatures-grid">
        <div class="signature-block left">
          <div class="signature-date-spacer"></div>
          <p class="signature-role">Ketua UKM-O MACO,</p>
          <div class="signature-ttd-wrap">
            <img class="signature-ttd-img" src="${urlFor("assets/img/ttd-ketum.svg")}" alt="Tanda Tangan Ketua Umum UKM-O MACO">
          </div>
          <p class="signature-name-text">${escapeHTML(ketumName)}</p>
          <p class="signature-nim-text">${escapeHTML(ketumNIM)}</p>
        </div>

        <div class="signature-block right">
          <p class="signature-date">Jember, ${letterDate}</p>
          <p class="signature-role">Peminjam,</p>
          ${borrowerSignatureHTML}
          <p class="signature-name-text">${hasSig ? "" : "[ "}${escapeHTML(borrowerName)}${hasSig ? "" : " ]"}</p>
          <p class="signature-nim-text">${hasSig ? "" : "[ "}${escapeHTML(borrowerNIM)}${hasSig ? "" : " ]"}</p>
        </div>
      </div>
    </article>
  </div>`;

  /* Event listeners */
  root.querySelector("[data-print]").addEventListener("click", () => window.print());

  /* Sign buttons (both toolbar and inline) */
  const signButtons = root.querySelectorAll("[data-open-sigpad], [data-open-sigpad-toolbar]");
  signButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      openSignaturePad(borrowing.id_borrowing, () => {
        /* Re-fetch and re-render */
        const refreshed = (user.role === "peminjam"
          ? getBorrowingsDetailed({ userId: user.id_account })
          : getBorrowingsDetailed()
        ).find((entry) => entry.id_borrowing === borrowing.id_borrowing);
        if (refreshed) renderLetter(refreshed);
      });
    });
  });
}
