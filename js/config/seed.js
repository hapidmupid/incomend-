export const SEED_DATA = Object.freeze({
  version: 4,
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
      sop_accepted: true,
      sop_accepted_at: "2026-01-05T08:10:00.000Z",
      created_at: "2026-01-05T08:10:00.000Z"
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
      quantity: 4,
      description: "Bola basket Molten size 7 kulit sintetis premium untuk lapangan indoor maupun outdoor.",
      status: "Available",
      created_at: "2026-01-05T09:05:00.000Z",
      updated_at: "2026-01-05T09:05:00.000Z"
    },
    {
      id_item: "ITEM-003",
      item_name: "Bola Voli Mikasa",
      quantity: 4,
      description: "Bola voli Mikasa standar PBVSI dengan material lembut dan elastisitas pantulan stabil.",
      status: "Available",
      created_at: "2026-01-05T09:10:00.000Z",
      updated_at: "2026-01-05T09:10:00.000Z"
    },
    {
      id_item: "ITEM-004",
      item_name: "Raket Bulutangkis Yonex",
      quantity: 6,
      description: "Raket badminton Yonex frame karbon ringan all-around dengan tarikan senar 24-26 lbs.",
      status: "Available",
      created_at: "2026-01-05T09:15:00.000Z",
      updated_at: "2026-01-05T09:15:00.000Z"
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
  borrowings: [],
  borrowing_details: [],
  returns: [],
  notifications: [],
  email_logs: []
});

export const DEMO_ACCOUNTS = Object.freeze([
  { role: "Ketua Umum", username: "felix", password: "felix123" },
  { role: "Sarpras", username: "jul", password: "jul123" },
  { role: "Peminjam", username: "galang", password: "galang123" }
]);
