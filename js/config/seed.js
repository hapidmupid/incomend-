export const SEED_DATA = Object.freeze({
  version: 5,
  users: [
    {
      id_account: "ACC-KETUM-001",
      name: "Ega Felix Cavan",
      username: "felix",
      email: "felix@unej.ac.id",
      password: "felix123",
      role: "ketum",
      organization_name: "UKM O-MACO Fasilkom UNEJ",
      nim: "232410102066",
      phone: "082141012066",
      account_status: "Active",
      sop_accepted: true,
      sop_accepted_at: "2026-01-05T08:00:00.000Z",
      created_at: "2026-01-05T08:00:00.000Z"
    },
    {
      id_account: "ACC-SARPRAS-001",
      name: "Jul Akbar",
      username: "jul",
      email: "jul@unej.ac.id",
      password: "jul123",
      role: "sarpras",
      organization_name: "UKM O-MACO Fasilkom UNEJ",
      nim: "232410102088",
      phone: "082141012088",
      account_status: "Active",
      sop_accepted: true,
      sop_accepted_at: "2026-01-05T08:05:00.000Z",
      created_at: "2026-01-05T08:05:00.000Z"
    },
    {
      id_account: "ACC-PEMINJAM-001",
      name: "Galang Ramadhan",
      username: "galang",
      email: "galang@unej.ac.id",
      password: "galang123",
      role: "peminjam",
      organization_name: "Fakultas Ilmu Komputer UNEJ",
      nim: "232410101050",
      phone: "081234567890",
      account_status: "Active",
      sop_accepted: true,
      sop_accepted_at: "2026-01-05T08:10:00.000Z",
      created_at: "2026-01-05T08:10:00.000Z"
    },
    {
      id_account: "ACC-PEMINJAM-002",
      name: "Raka Pratama",
      username: "raka",
      email: "raka@unej.ac.id",
      password: "raka123",
      role: "peminjam",
      organization_name: "Fakultas Ekonomi dan Bisnis UNEJ",
      nim: "232410101071",
      phone: "081355667788",
      account_status: "Blacklisted",
      sop_accepted: true,
      sop_accepted_at: "2026-01-08T09:00:00.000Z",
      created_at: "2026-01-08T09:00:00.000Z"
    },
    {
      id_account: "ACC-PEMINJAM-003",
      name: "Nadia Kusuma",
      username: "nadia",
      email: "nadia@unej.ac.id",
      password: "nadia123",
      role: "peminjam",
      organization_name: "Fakultas Ilmu Komputer UNEJ",
      nim: "232410101092",
      phone: "081299887766",
      account_status: "Active",
      sop_accepted: true,
      sop_accepted_at: "2026-01-10T10:00:00.000Z",
      created_at: "2026-01-10T10:00:00.000Z"
    },
    {
      id_account: "ACC-PEMINJAM-004",
      name: "Dimas Saputra",
      username: "dimas",
      email: "dimas@unej.ac.id",
      password: "dimas123",
      role: "peminjam",
      organization_name: "Fakultas Teknik UNEJ",
      nim: "232410101105",
      phone: "085711223344",
      account_status: "Active",
      sop_accepted: true,
      sop_accepted_at: "2026-01-12T11:00:00.000Z",
      created_at: "2026-01-12T11:00:00.000Z"
    }
  ],
  items: [
    {
      id_item: "ITEM-001",
      item_name: "Bola Futsal",
      quantity: 3,
      description: "Bola futsal standar pertandingan ukuran 4 low bounce untuk latihan dan kompetisi resmi.",
      status: "Available",
      created_at: "2026-01-05T09:00:00.000Z",
      updated_at: "2026-01-05T09:00:00.000Z"
    },
    {
      id_item: "ITEM-002",
      item_name: "Bola Basket Molten",
      quantity: 3,
      description: "Bola basket Molten size 7 kulit sintetis premium untuk lapangan indoor maupun outdoor.",
      status: "Available",
      created_at: "2026-01-05T09:05:00.000Z",
      updated_at: "2026-01-10T09:00:00.000Z"
    },
    {
      id_item: "ITEM-003",
      item_name: "Bola Voli Mikasa",
      quantity: 3,
      description: "Bola voli Mikasa standar PBVSI dengan material lembut dan elastisitas pantulan stabil.",
      status: "Available",
      created_at: "2026-01-05T09:10:00.000Z",
      updated_at: "2026-01-20T15:00:00.000Z"
    },
    {
      id_item: "ITEM-004",
      item_name: "Raket Bulutangkis Yonex",
      quantity: 6,
      description: "Raket badminton Yonex frame karbon ringan all-around dengan tarikan senar 24-26 lbs.",
      status: "Available",
      created_at: "2026-01-05T09:15:00.000Z",
      updated_at: "2026-01-17T14:00:00.000Z"
    },
    {
      id_item: "ITEM-005",
      item_name: "Net Bulutangkis Standar",
      quantity: 2,
      description: "Jaring net bulutangkis nilon tebal standar turnamen lengkap dengan tali kawat penegang.",
      status: "Available",
      created_at: "2026-01-05T09:20:00.000Z",
      updated_at: "2026-01-05T09:20:00.000Z"
    },
    {
      id_item: "ITEM-006",
      item_name: "Net Bola Voli",
      quantity: 2,
      description: "Net voli kompetisi resmi dengan kawat seling baja dan pita pembatas tepi atas warna putih.",
      status: "Available",
      created_at: "2026-01-05T09:25:00.000Z",
      updated_at: "2026-01-05T09:25:00.000Z"
    },
    {
      id_item: "ITEM-007",
      item_name: "Bet Tenis Meja Butterfly",
      quantity: 4,
      description: "Bet tenis meja premade karet spin & speed berstandar ITTF untuk latihan dan turnamen.",
      status: "Available",
      created_at: "2026-01-05T09:30:00.000Z",
      updated_at: "2026-01-05T09:30:00.000Z"
    },
    {
      id_item: "ITEM-008",
      item_name: "Net Tenis Meja Portabel",
      quantity: 2,
      description: "Net tenis meja model jepit pegas (retractable) yang praktis dipasang di meja standar.",
      status: "Available",
      created_at: "2026-01-05T09:35:00.000Z",
      updated_at: "2026-01-05T09:35:00.000Z"
    },
    {
      id_item: "ITEM-009",
      item_name: "Papan Catur Standar Turnamen",
      quantity: 5,
      description: "Papan catur lipat standar PERGASI lengkap dengan bidak catur kayu berbobot dan tas penyimpan.",
      status: "Available",
      created_at: "2026-01-05T09:40:00.000Z",
      updated_at: "2026-01-05T09:40:00.000Z"
    },
    {
      id_item: "ITEM-010",
      item_name: "Jam Catur Digital DGT",
      quantity: 3,
      description: "Digital chess timer DGT dengan berbagai mode pengatur waktu (Fischer, delay, count-up).",
      status: "Available",
      created_at: "2026-01-05T09:45:00.000Z",
      updated_at: "2026-01-05T09:45:00.000Z"
    },
    {
      id_item: "ITEM-011",
      item_name: "Rompi Latihan Tim (Set Futsal)",
      quantity: 12,
      description: "Rompi latihan bahan mesh berpori warna hijau neon & oranye untuk pembeda tim pertandingan.",
      status: "Available",
      created_at: "2026-01-05T09:50:00.000Z",
      updated_at: "2026-01-05T09:50:00.000Z"
    },
    {
      id_item: "ITEM-012",
      item_name: "Cone Agility / Mangkok Latihan",
      quantity: 20,
      description: "Cone kerucut mangkok plastik elastis anti retak untuk latihan kelincahan dan pembatas area.",
      status: "Available",
      created_at: "2026-01-05T09:55:00.000Z",
      updated_at: "2026-01-05T09:55:00.000Z"
    },
    {
      id_item: "ITEM-013",
      item_name: "Pompa Bola Portabel + Pentil",
      quantity: 3,
      description: "Pompa tangan manual dua arah (dual action) dilengkapi selang fleksibel dan jarum pentil bola.",
      status: "Available",
      created_at: "2026-01-05T10:00:00.000Z",
      updated_at: "2026-01-05T10:00:00.000Z"
    },
    {
      id_item: "ITEM-014",
      item_name: "Stopwatch Digital Olahraga",
      quantity: 3,
      description: "Stopwatch digital presisi 1/100 detik tahan percikan air untuk latihan fisik dan pertandingan.",
      status: "Available",
      created_at: "2026-01-05T10:05:00.000Z",
      updated_at: "2026-01-05T10:05:00.000Z"
    },
    {
      id_item: "ITEM-015",
      item_name: "Peluit Wasit Fox 40 Classic",
      quantity: 4,
      description: "Peluit wasit tanpa bola (pea-less) suara nyaring hingga 115 dB, standar wasit profesional.",
      status: "Available",
      created_at: "2026-01-05T10:10:00.000Z",
      updated_at: "2026-01-05T10:10:00.000Z"
    }
  ],
  borrowings: [
    {
      id_borrowing: "BRW-DEMO-LATE01",
      id_account: "ACC-PEMINJAM-002",
      institution_name: "Fakultas Ekonomi dan Bisnis UNEJ",
      organization_name: "UKM Basket FEB",
      purpose: "Sparing latihan basket antar fakultas",
      nim: "232410101071",
      phone: "081355667788",
      borrowing_date: "2026-01-10",
      return_date: "2026-01-12",
      status: "Approved",
      stock_deducted: true,
      file_pdf: "pages/shared/surat-peminjaman.html?id=BRW-DEMO-LATE01",
      reason: null,
      created_at: "2026-01-10T08:00:00.000Z",
      updated_at: "2026-01-10T09:00:00.000Z"
    },
    {
      id_borrowing: "BRW-DEMO-MINOR2",
      id_account: "ACC-PEMINJAM-003",
      institution_name: "Fakultas Ilmu Komputer UNEJ",
      organization_name: "HIMATIF Fasilkom",
      purpose: "Latihan rutin bulutangkis Fasilkom Cup",
      nim: "232410101092",
      phone: "081299887766",
      borrowing_date: "2026-01-15",
      return_date: "2026-01-17",
      status: "Validated",
      stock_deducted: false,
      file_pdf: "pages/shared/surat-peminjaman.html?id=BRW-DEMO-MINOR2",
      reason: null,
      created_at: "2026-01-15T08:00:00.000Z",
      updated_at: "2026-01-17T14:00:00.000Z"
    },
    {
      id_borrowing: "BRW-DEMO-HEAVY3",
      id_account: "ACC-PEMINJAM-004",
      institution_name: "Fakultas Teknik UNEJ",
      organization_name: "UKM Olahraga Teknik",
      purpose: "Turnamen voli Dies Natalis Teknik",
      nim: "232410101105",
      phone: "085711223344",
      borrowing_date: "2026-01-18",
      return_date: "2026-01-20",
      status: "Validated",
      stock_deducted: false,
      file_pdf: "pages/shared/surat-peminjaman.html?id=BRW-DEMO-HEAVY3",
      reason: null,
      created_at: "2026-01-18T08:00:00.000Z",
      updated_at: "2026-01-20T15:00:00.000Z"
    },
    {
      id_borrowing: "BRW-DEMO-WAIT04",
      id_account: "ACC-PEMINJAM-003",
      institution_name: "Fakultas Ilmu Komputer UNEJ",
      organization_name: "HIMATIF Fasilkom",
      purpose: "Latihan bulutangkis persiapan Pekan Olahraga",
      nim: "232410101092",
      phone: "081299887766",
      borrowing_date: "2026-11-28",
      return_date: "2026-12-01",
      status: "Returned",
      stock_deducted: false,
      file_pdf: "pages/shared/surat-peminjaman.html?id=BRW-DEMO-WAIT04",
      reason: null,
      created_at: "2026-11-28T08:00:00.000Z",
      updated_at: "2026-12-01T08:00:00.000Z"
    }
  ],
  borrowing_details: [
    { id_detail: "DTL-DEMO-001", id_borrowing: "BRW-DEMO-LATE01", id_item: "ITEM-002", quantity: 1 },
    { id_detail: "DTL-DEMO-002", id_borrowing: "BRW-DEMO-MINOR2", id_item: "ITEM-004", quantity: 2 },
    { id_detail: "DTL-DEMO-003", id_borrowing: "BRW-DEMO-HEAVY3", id_item: "ITEM-003", quantity: 1 },
    { id_detail: "DTL-DEMO-004", id_borrowing: "BRW-DEMO-WAIT04", id_item: "ITEM-005", quantity: 1 }
  ],
  returns: [
    {
      id_return: "RTN-DEMO-002",
      id_borrowing: "BRW-DEMO-MINOR2",
      return_date: "2026-01-17",
      condition: "Rusak ringan (cat frame raket lecet minor, senar dan frame masih utuh & layak pakai)",
      condition_level: "Rusak Ringan",
      status: "Validated",
      created_at: "2026-01-17T13:00:00.000Z",
      validated_at: "2026-01-17T14:00:00.000Z"
    },
    {
      id_return: "RTN-DEMO-003",
      id_borrowing: "BRW-DEMO-HEAVY3",
      return_date: "2026-01-20",
      condition: "Rusak berat (panel kulit bola sobek parah dan bocor, tidak layak pakai)",
      condition_level: "Rusak Berat",
      status: "Validated",
      created_at: "2026-01-20T14:00:00.000Z",
      validated_at: "2026-01-20T15:00:00.000Z"
    },
    {
      id_return: "RTN-DEMO-004",
      id_borrowing: "BRW-DEMO-WAIT04",
      return_date: "2026-12-01",
      condition: "Sudah dikembalikan di Sekretariat UKM O-MACO, mohon dicek Sarpras",
      status: "Waiting Validation",
      created_at: "2026-12-01T08:00:00.000Z"
    }
  ],
  sanctions: [
    {
      id_sanction: "SNC-DEMO-001",
      id_account: "ACC-PEMINJAM-002",
      id_borrowing: "BRW-DEMO-LATE01",
      type: "Blacklist",
      reason_type: "Keterlambatan",
      condition: "Terlambat",
      item_id: "ITEM-002",
      item_name: "Bola Basket Molten",
      quantity: 1,
      note: "Keterlambatan pengembalian melewati batas tanggal 2026-01-12. Akun otomatis terkena Blacklist.",
      due_date: null,
      status: "Active",
      created_at: "2026-01-13T00:01:00.000Z",
      resolved_at: null,
      resolved_by: null,
      resolution_note: null
    },
    {
      id_sanction: "SNC-DEMO-002",
      id_account: "ACC-PEMINJAM-003",
      id_borrowing: "BRW-DEMO-MINOR2",
      type: "Warning",
      reason_type: "Kerusakan Ringan",
      condition: "Rusak Ringan",
      item_id: "ITEM-004",
      item_name: "Raket Bulutangkis Yonex",
      quantity: 2,
      note: "Peringatan kerusakan ringan (cat frame raket lecet minor). Barang masih dapat digunakan sebagaimana mestinya.",
      due_date: null,
      status: "Active",
      created_at: "2026-01-17T14:00:00.000Z",
      resolved_at: null,
      resolved_by: null,
      resolution_note: null
    },
    {
      id_sanction: "SNC-DEMO-003",
      id_account: "ACC-PEMINJAM-004",
      id_borrowing: "BRW-DEMO-HEAVY3",
      type: "Replacement",
      reason_type: "Kerusakan Berat",
      condition: "Rusak Berat",
      item_id: "ITEM-003",
      item_name: "Bola Voli Mikasa",
      quantity: 1,
      note: "Kerusakan berat (panel kulit bola sobek parah dan tidak layak pakai). Peminjam wajib mengganti 1 unit Bola Voli Mikasa yang sesuai dengan yang dipinjam (tidak menggunakan uang).",
      due_date: "2026-12-08",
      status: "Active",
      created_at: "2026-01-20T15:00:00.000Z",
      resolved_at: null,
      resolved_by: null,
      resolution_note: null
    }
  ],
  notifications: [
    {
      id_notification: "NOTIF-DEMO-001",
      id_account: "ACC-PEMINJAM-002",
      title: "Akun terkena Blacklist (Keterlambatan)",
      message: "Batas pengembalian peminjaman #DEMO-LATE01 (2026-01-12) telah terlewati. Akun Anda otomatis terkena status Blacklist.",
      date: "2026-01-13T00:01:00.000Z",
      status: "Terkirim"
    },
    {
      id_notification: "NOTIF-DEMO-002",
      id_account: "ACC-PEMINJAM-003",
      title: "Peringatan: Kerusakan Ringan Barang",
      message: "Pada pengembalian #DEMO-MINOR2 ditemukan kerusakan ringan pada Raket Bulutangkis Yonex (masih layak pakai). Peringatan resmi dicatat pada akun Anda.",
      date: "2026-01-17T14:00:00.000Z",
      status: "Terkirim"
    },
    {
      id_notification: "NOTIF-DEMO-003",
      id_account: "ACC-PEMINJAM-004",
      title: "Sanksi Wajib Ganti Barang (Kerusakan Berat)",
      message: "Bola Voli Mikasa pada peminjaman #DEMO-HEAVY3 mengalami kerusakan berat dan tidak layak pakai. Anda wajib mengganti dengan barang yang sesuai (1 Bola Voli Mikasa) tanpa diganti uang sebelum 2026-12-08.",
      date: "2026-01-20T15:00:00.000Z",
      status: "Terkirim"
    },
    {
      id_notification: "NOTIF-DEMO-004",
      id_account: "ACC-SARPRAS-001",
      title: "Pengembalian perlu divalidasi",
      message: "Nadia Kusuma mengonfirmasi pengembalian untuk peminjaman #DEMO-WAIT04.",
      date: "2026-12-01T08:00:00.000Z",
      status: "Terkirim"
    }
  ],
  email_logs: [
    {
      id_email: "EMAIL-DEMO-001",
      id_account: "ACC-PEMINJAM-002",
      to: "raka@unej.ac.id",
      subject: "Akun terkena Blacklist (Keterlambatan)",
      message: "Batas pengembalian peminjaman #DEMO-LATE01 (2026-01-12) telah terlewati. Akun Anda otomatis terkena status Blacklist.",
      date: "2026-01-13T00:01:00.000Z",
      delivery: "Simulated"
    },
    {
      id_email: "EMAIL-DEMO-002",
      id_account: "ACC-PEMINJAM-003",
      to: "nadia@unej.ac.id",
      subject: "Peringatan: Kerusakan Ringan Barang",
      message: "Pada pengembalian #DEMO-MINOR2 ditemukan kerusakan ringan pada Raket Bulutangkis Yonex (masih layak pakai). Peringatan resmi dicatat pada akun Anda.",
      date: "2026-01-17T14:00:00.000Z",
      delivery: "Simulated"
    },
    {
      id_email: "EMAIL-DEMO-003",
      id_account: "ACC-PEMINJAM-004",
      to: "dimas@unej.ac.id",
      subject: "Sanksi Wajib Ganti Barang (Kerusakan Berat)",
      message: "Bola Voli Mikasa pada peminjaman #DEMO-HEAVY3 mengalami kerusakan berat dan tidak layak pakai. Anda wajib mengganti dengan barang yang sesuai (1 Bola Voli Mikasa) tanpa diganti uang.",
      date: "2026-01-20T15:00:00.000Z",
      delivery: "Simulated"
    },
    {
      id_email: "EMAIL-DEMO-004",
      id_account: "ACC-SARPRAS-001",
      to: "jul@unej.ac.id",
      subject: "Pengembalian perlu divalidasi",
      message: "Nadia Kusuma mengonfirmasi pengembalian untuk peminjaman #DEMO-WAIT04.",
      date: "2026-12-01T08:00:00.000Z",
      delivery: "Simulated"
    }
  ]
});

export const DEMO_ACCOUNTS = Object.freeze([
  { role: "Ketua Umum", username: "felix", password: "felix123" },
  { role: "Sarpras", username: "jul", password: "jul123" },
  { role: "Peminjam", username: "galang", password: "galang123" },
  { role: "Demo Blacklist", username: "raka", password: "raka123" },
  { role: "Demo Peringatan", username: "nadia", password: "nadia123" },
  { role: "Demo Wajib Ganti", username: "dimas", password: "dimas123" }
]);
