// =========================================================================
// 88SPHONE — ETALASE + ASISTEN REKOMENDASI SAW (v2.2)
// Upgrade: Scroll lock modal/lightbox/chat, Escape berlapis, label iOS rapi,
// Panduan Pakai terintegrasi (tanpa sticky active), toast gagal save_chat,
// Pemisahan log n8n vs n8n-cache, indikator KPI unread, & validasi testimoni.
// =========================================================================
const DEFAULT_N8N_URL = "https://forests-solomon-constitution-sciences.trycloudflare.com/webhook/88sphone-api";
const STORE_WA = "6288263088034";
const STORE_WA_DISPLAY = "0882-6308-8034";

const KEY_N8N = "88sphone_n8n_url_v5";
const KEY_SESSION = "88sphone_session_v5";
const KEY_CHATS = "88sphone_chats_v5";
const KEY_GUEST_CHAT = "88sphone_guest_chat_v2";
const KEY_SEEN = "88sphone_seen_v5";
const KEY_LOG = "88sphone_log_v5";
const KEY_CATALOG = "88sphone_catalog_v7";
const KEY_SHOW_SCORES = "88sphone_show_scores_v7";
const KEY_VIEW = "88sphone_catalog_view_v1";

const store = {
  get(k, fallback) {
    try { const v = localStorage.getItem(k); return v === null ? fallback : JSON.parse(v); } catch { return fallback; }
  },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch {} },
  getRaw(k) { try { return localStorage.getItem(k); } catch { return null; } },
  setRaw(k, v) { try { localStorage.setItem(k, v); } catch {} }
};

let N8N_URL = store.getRaw(KEY_N8N) || DEFAULT_N8N_URL;
let backendState = "loading"; // "loading" | "online" | "offline"
let catalogView = store.getRaw(KEY_VIEW) || "grid";
let CATALOG = [];
let catalogVersion = 0;

// ---------- OPSI JENIS PERANGKAT, ANGGARAN & PROFIL ----------
const PLATFORMS = [
  { id: "IOS",     title: "iOS (iPhone)",  sub: "Khusus ekosistem Apple iPhone" },
  { id: "Android", title: "Android",       sub: "Samsung, Xiaomi, POCO, dan lainnya" },
  { id: "Tablet",  title: "Tablet / iPad", sub: "Layar lega untuk kuliah & kerja" },
  { id: "all",     title: "Semua Boleh",   sub: "Tampilkan semua jenis perangkat" }
];

const BUDGETS = [
  { id: "2000000_3500000",  min: 2000000, max: 3500000,  title: "Rp 2.000.000 – Rp 3.500.000", sub: "Kelas Hemat" },
  { id: "3500001_4500000",  min: 3500001, max: 4500000,  title: "Rp 3.500.001 – Rp 4.500.000", sub: "Kelas Menengah Favorit" },
  { id: "4500001_6000000",  min: 4500001, max: 6000000,  title: "Rp 4.500.001 – Rp 6.000.000", sub: "Kelas Menengah Atas" },
  { id: "1000000_15000000", min: 1000000, max: 15000000, title: "Semua Rentang Harga",         sub: "Seluruh stok tersedia" }
];

const PROFILS = [
  { id: "gaming",   title: "Permainan & Performa Tinggi",     sub: "Cip kencang & lancar bermain gim" },
  { id: "baterai",  title: "Baterai Awet Seharian",           sub: "Tahan lama untuk aktivitas di luar" },
  { id: "kamera",   title: "Kamera Jernih & Konten",          sub: "Hasil foto & video tajam" },
  { id: "fitur",    title: "Fitur Lengkap & Harga Hemat",     sub: "Paling sepadan di kelasnya" },
  { id: "harian",   title: "Pemakaian Harian & Media Sosial", sub: "Seimbang untuk pesan & media sosial" },
  { id: "kerja",    title: "Kerja, Kuliah & Banyak Aplikasi", sub: "Lancar membuka banyak aplikasi" },
  { id: "editing",  title: "Sunting Video & Desain",          sub: "Performa olah & layar mantap" },
  { id: "flagship", title: "Kelas Unggulan / Rasa Baru",      sub: "Kamera, performa & fitur unggulan" }
];

const WEIGHTS = {
  gaming:   { label: "Permainan & Performa Tinggi",     c1: 0.15, c2: 0.45, c3: 0.20, c4: 0.10, c5: 0.10 },
  baterai:  { label: "Baterai Awet Seharian",           c1: 0.20, c2: 0.15, c3: 0.45, c4: 0.10, c5: 0.10 },
  kamera:   { label: "Kamera Jernih & Konten",          c1: 0.15, c2: 0.15, c3: 0.15, c4: 0.45, c5: 0.10 },
  fitur:    { label: "Fitur Lengkap & Harga Hemat",     c1: 0.35, c2: 0.15, c3: 0.15, c4: 0.10, c5: 0.25 },
  harian:   { label: "Pemakaian Harian & Media Sosial", c1: 0.25, c2: 0.20, c3: 0.30, c4: 0.10, c5: 0.15 },
  kerja:    { label: "Kerja, Kuliah & Banyak Aplikasi", c1: 0.15, c2: 0.30, c3: 0.25, c4: 0.05, c5: 0.25 },
  editing:  { label: "Sunting Video & Desain",          c1: 0.10, c2: 0.35, c3: 0.05, c4: 0.30, c5: 0.20 },
  flagship: { label: "Kelas Unggulan / Rasa Baru",      c1: 0.05, c2: 0.30, c3: 0.05, c4: 0.30, c5: 0.30 }
};

const CRIT = [
  { k: "c1", name: "Harga" },
  { k: "c2", name: "Performa" },
  { k: "c3", name: "Baterai" },
  { k: "c4", name: "Kamera" },
  { k: "c5", name: "Fitur" }
];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rich = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>");
const rupiah = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");
const clock = (ts) => new Date(ts).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobileMq = window.matchMedia("(max-width: 768px)");
const waLink = (text = "Halo 88Sphone, saya ingin tanya stok unit tersedia.") =>
  `https://wa.me/${STORE_WA}?text=${encodeURIComponent(text)}`;

function showToast(message, type = "ok", duration = 3000) {
  const stack = $("toastStack");
  if (!stack) return;
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity 0.2s"; setTimeout(() => el.remove(), 220); }, duration);
}

function csvSafeCell(v) {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

// Nilai internal tetap "IOS" agar sinkron dengan Google Sheets & n8n
function getProductPlatform(p) {
  const kat = String(p?.kategori || "").trim().toLowerCase();
  if (kat === "ios") return "IOS";
  if (kat === "android") return "Android";
  if (kat === "tablet") return "Tablet";

  const nama = String(p?.nama || "").toLowerCase();
  if (
    nama.includes("ipad") ||
    nama.includes(" pad ") ||
    nama.endsWith(" pad") ||
    nama.includes(" tab")
  ) return "Tablet";
  if (nama.includes("iphone")) return "IOS";
  return "Android";
}

// Label tampilan ramah pengguna
function formatPlatformLabel(plat) {
  return String(plat || "").trim().toUpperCase() === "IOS" ? "iOS" : String(plat || "");
}

function isProductReady(p) {
  const st = String(p?.status || "").toLowerCase();
  return st === "ready" || st === "tersedia";
}

function normalizeProductImageUrl(raw) {
  const value = String(raw || "").trim();
  if (!value) return "";
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return "";
    if (url.hostname.toLowerCase().includes("drive.google.com")) {
      const m = url.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      const id = m?.[1] || url.searchParams.get("id");
      if (id) return `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}`;
    }
    return url.href;
  } catch { return ""; }
}

function unwrapN8n(raw) {
  let d = raw;
  for (let i = 0; i < 4; i++) {
    if (typeof d === "string") { try { d = JSON.parse(d); } catch { break; } continue; }
    if (Array.isArray(d)) { d = d[0]?.response ?? d[0]; continue; }
    if (d && typeof d === "object" && d.response !== undefined) { d = d.response; continue; }
    break;
  }
  return d;
}

const getSession = () => {
  const session = store.get(KEY_SESSION, null);
  if (!session || typeof session.token !== "string" || !session.token.trim() || session.isLocal) {
    store.del(KEY_SESSION);
    return null;
  }
  const expiry = Date.parse(session.expiresAt || "");
  if (!Number.isFinite(expiry) || expiry <= Date.now()) { store.del(KEY_SESSION); return null; }
  return session;
};
const isOwnerLoggedIn = () => { const u = getSession(); return Boolean(u && u.role === "owner"); };
const setSession = (u) => (u ? store.set(KEY_SESSION, u) : store.del(KEY_SESSION));
const getChats = () => store.get(KEY_CHATS, {});
const saveChats = (c) => store.set(KEY_CHATS, c);
const getGuestThread = () => store.get(KEY_GUEST_CHAT, { messages: [] });
const saveGuestThread = (t) => store.set(KEY_GUEST_CHAT, t);

// Global capturing error listener untuk fallback gambar Google Drive & testimoni yang gagal dimuat
document.addEventListener("error", (e) => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement)) return;
  if (!img.getAttribute("src")) return;
  if (img.classList.contains("prod-photo")) {
    img.remove();
  } else if (img.id === "pdPhotoImg") {
    $("pdPhotoWrap")?.classList.add("hidden");
  } else if (img.closest(".testi-card")) {
    const card = img.closest(".testi-card");
    if (card) card.style.display = "none";
  }
}, true);

// =========================================================================
// 1. PELADEN (n8n + Google Sheets)
// =========================================================================
async function callN8n(action, payload = {}, timeoutMs = 15000) {
  if (!N8N_URL) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const t0 = performance.now();
  try {
    const res = await fetch(N8N_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...payload }),
      signal: ctrl.signal
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = unwrapN8n(await res.json());
    return { data, ms: performance.now() - t0 };
  } catch (err) {
    console.warn("n8n tidak terjangkau:", err.message);
    return null;
  } finally { clearTimeout(timer); }
}

function authPayload() { const u = getSession(); return u && u.token ? { token: u.token } : {}; }

function renderBackendBadge() {
  const pill = $("backendModeBadge"), text = $("backendModeText"), banner = $("offlineBanner");
  if (banner) banner.classList.toggle("hidden", backendState !== "offline");
  if (pill && text) {
    pill.classList.remove("online", "warn");
    if (backendState === "online") { text.textContent = "Terhubung n8n + Sheets"; pill.classList.add("online"); }
    else if (backendState === "loading") { text.textContent = "Menghubungkan..."; }
    else { text.textContent = "n8n luring (Menunggu peladen)"; pill.classList.add("warn"); }
  }
  const note = $("howModeNote");
  if (note) {
    note.textContent = backendState === "online"
      ? "Status saat ini: Terhubung langsung ke n8n dan Google Sheets 88Sphone."
      : "Status saat ini: Peladen n8n belum merespons. Perhitungan SAW beralih sementara ke cadangan peramban.";
  }
}

function bumpCatalog(products) {
  CATALOG = products;
  catalogVersion += 1;
  sawMemoCache.clear();
  store.set(KEY_CATALOG, CATALOG);
  updateOwnerKpis();
}

async function probeBackend() {
  const r = await callN8n("get_catalog", {}, 25000);
  if (r?.data && Array.isArray(r.data.products)) {
    backendState = "online";
    bumpCatalog(r.data.products);
  } else {
    backendState = "offline";
    if (!CATALOG.length) {
      const saved = store.get(KEY_CATALOG, []);
      if (Array.isArray(saved) && saved.length) CATALOG = saved;
    }
    updateOwnerKpis();
  }
  renderBackendBadge(); renderFeatured(); renderAllProducts(); renderOwnerStock();
  await loadTestimoniFromAppsScript(false);
  return backendState === "online";
}

// =========================================================================
// 2. SAW DINAMIS (LOKAL CADANGAN & N8N)
// =========================================================================
function hitungSAW(katalog, minB, maxB, profil, platform = "all") {
  const t0 = performance.now();
  const w = WEIGHTS[profil] || WEIGHTS.harian;
  const platLower = String(platform || "all").toLowerCase();
  const kand = katalog.filter((u) => {
    const ready = isProductReady(u) && Number(u.harga) > 0;
    const inBudget = u.harga >= minB && u.harga <= maxB;
    const matchPlat = !platLower || platLower === "all" || getProductPlatform(u).toLowerCase() === platLower;
    return ready && inBudget && matchPlat;
  });
  if (!kand.length) return { status: "empty", weights: w, totalKandidat: 0, rekomendasi: [], semua: [], ms: performance.now() - t0 };

  const minHarga = Math.min(...kand.map((u) => u.harga));
  const mx = {
    c2: Math.max(...kand.map((u) => u.c2), 1),
    c3: Math.max(...kand.map((u) => u.c3), 1),
    c4: Math.max(...kand.map((u) => u.c4), 1),
    c5: Math.max(...kand.map((u) => u.c5), 1)
  };

  const ranked = kand.map((u) => {
    const r = { c1: minHarga / u.harga, c2: u.c2 / mx.c2, c3: u.c3 / mx.c3, c4: u.c4 / mx.c4, c5: u.c5 / mx.c5 };
    const kontribusi = {};
    let vi = 0;
    CRIT.forEach(({ k }) => { kontribusi[k] = w[k] * r[k]; vi += kontribusi[k]; });
    return { ...u, r, kontribusi, skorVi: Number(vi.toFixed(4)) };
  }).sort((a, b) => (b.skorVi - a.skorVi) || (a.harga - b.harga));

  return { status: kand.length < 3 ? "limited" : "ok", weights: w, totalKandidat: kand.length, rekomendasi: ranked.slice(0, 3), semua: ranked, ms: performance.now() - t0 };
}

// =========================================================================
// 3. NAVIGASI, JENDELA, SCROLL LOCK & AUTENTIKASI
// =========================================================================
const cw = $("floatingChatWidget"), fab = $("chatFab");
let scrim = null, typing = false, lastSaw = null;

function syncBodyScrollLock() {
  const hasModal = Boolean(document.querySelector(".modal-backdrop:not(.hidden)"));
  const lb = $("testiLightbox");
  const hasLb = Boolean(lb && !lb.classList.contains("hidden"));
  const chatVisible = Boolean(cw && !cw.classList.contains("hidden"));
  const hasMaxChat = chatVisible && cw.classList.contains("is-max");
  const hasMobileChat = chatVisible && mobileMq.matches;
  document.body.classList.toggle("is-scroll-locked", hasModal || hasLb || hasMaxChat || hasMobileChat);
}
window.addEventListener("resize", syncBodyScrollLock);

function switchSection(id) {
  if ((id === "ownerSection" || id === "howSection") && !isOwnerLoggedIn()) return showAuth("login");
  document.querySelectorAll(".page-section").forEach((s) => s.classList.add("hidden"));
  $(id)?.classList.remove("hidden");
  document.querySelectorAll(".nav-link").forEach((b) => b.classList.toggle("active", b.dataset.section === id));
  if (id === "catalogSection") renderAllProducts();
  if (id === "testiSection") renderTestimoni();
  if (id === "ownerSection") { updateOwnerKpis(); renderOwnerPanel(); if (backendState === "online") startPolling(true); }
  if (id === "howSection") renderHow();
  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
}
document.querySelectorAll(".nav-link").forEach((b) => b.addEventListener("click", () => switchSection(b.dataset.section)));
$("navBrandHome")?.addEventListener("click", (e) => { e.preventDefault(); switchSection("homeSection"); });
$("heroBtnAllProducts")?.addEventListener("click", () => switchSection("catalogSection"));
$("btnShowAllFromHome")?.addEventListener("click", () => switchSection("catalogSection"));
$("btnGoTesti")?.addEventListener("click", () => switchSection("testiSection"));

// Kartu Panduan Pakai (tanpa script inline & tanpa sticky active state)
document.querySelectorAll("#panduanPakai .guide-card").forEach((card) => {
  card.addEventListener("click", () => {
    card.blur();
    const action = card.dataset.guideAction;
    if (action === "assistant") {
      if (isOwnerLoggedIn()) {
        showToast("Kamu sedang masuk sebagai Pemilik. Gunakan menu Katalog untuk melihat etalase.", "warn");
        return;
      }
      openChat();
    } else if (action === "catalog") {
      switchSection("catalogSection");
    }
  });
});

function openModal(id) {
  $(id)?.classList.remove("hidden");
  syncBodyScrollLock();
  const f = $(id)?.querySelector("input");
  if (f) setTimeout(() => f.focus(), 30);
}
function closeModal(id) {
  $(id)?.classList.add("hidden");
  syncBodyScrollLock();
}
document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => closeModal(b.dataset.close)));
document.querySelectorAll(".modal-backdrop").forEach((m) => m.addEventListener("mousedown", (e) => {
  if (e.target === m) {
    m.classList.add("hidden");
    syncBodyScrollLock();
  }
}));

// Toggle tampilkan/sembunyikan kata sandi
document.addEventListener("click", (e) => {
  const btn = e.target.closest(".pw-toggle");
  if (!btn) return;
  const inp = $(btn.dataset.pwTarget);
  if (!inp) return;
  const show = inp.type === "password";
  inp.type = show ? "text" : "password";
  btn.textContent = show ? "Sembunyikan" : "Lihat";
  btn.setAttribute("aria-pressed", String(show));
});

function showAuth(tab = "login", customNote = "") {
  const sub = $("authSubtitle");
  if (sub) {
    sub.textContent = customNote || "Asisten rekomendasi dapat dicoba gratis tanpa akun. Masuk untuk mengobrol langsung dengan penjual dan menyimpan riwayat pesan.";
  }
  openModal("authModal");
  (tab === "register" ? $("tabRegister") : $("tabLogin"))?.click();
}
$("btnOpenAuth")?.addEventListener("click", () => showAuth("login"));
$("tabLogin")?.addEventListener("click", () => {
  $("tabLogin").classList.add("active"); $("tabRegister").classList.remove("active");
  $("tabLogin").setAttribute("aria-selected", "true"); $("tabRegister").setAttribute("aria-selected", "false");
  $("loginForm").classList.remove("hidden"); $("registerForm").classList.add("hidden");
});
$("tabRegister")?.addEventListener("click", () => {
  $("tabRegister").classList.add("active"); $("tabLogin").classList.remove("active");
  $("tabRegister").setAttribute("aria-selected", "true"); $("tabLogin").setAttribute("aria-selected", "false");
  $("registerForm").classList.remove("hidden"); $("loginForm").classList.add("hidden");
});

async function finishLogin(user, token, expiresAt) {
  const expiry = Date.parse(expiresAt || "");
  if (typeof token !== "string" || !token.trim() || !Number.isFinite(expiry) || expiry <= Date.now()) return false;
  const u = { email: user.email, name: user.name, role: user.role, token, expiresAt: new Date(expiry).toISOString() };
  setSession(u);
  closeModal("authModal");
  $("loginError").textContent = ""; $("regError").textContent = "";
  showToast(`Selamat datang, ${u.name}!`, "ok");
  await probeBackend();
  refreshUI(u.role === "buyer");
  return true;
}

const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || "").trim());

$("loginForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = $("loginEmail").value.trim().toLowerCase(), password = $("loginPass").value;
  const err = $("loginError"); err.textContent = "";
  if (!isValidEmail(email)) { err.textContent = "Masukkan alamat surel yang valid."; return; }
  if (!password || password.length > 72) { err.textContent = "Kata sandi wajib diisi."; return; }
  const btn = $("btnLoginSubmit"); btn.disabled = true; btn.textContent = "Memeriksa...";
  try {
    const r = await callN8n("login", { email, password });
    if (r?.data?.status === "ok" && r.data.user) {
      const ok = await finishLogin(r.data.user, r.data.token, r.data.expiresAt);
      if (!ok) err.textContent = "Respons sesi tidak valid dari peladen.";
      return;
    }
    if (r?.data?.status === "error") { err.textContent = r.data.message || "Surel atau kata sandi salah."; return; }
    err.textContent = "Tidak dapat terhubung ke peladen. Pastikan koneksi internet aktif dan coba lagi.";
  } finally { btn.disabled = false; btn.textContent = "Masuk"; }
});

$("registerForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $("regName").value.trim(), email = $("regEmail").value.trim().toLowerCase(), password = $("regPass").value;
  const err = $("regError"); err.textContent = "";
  if (name.length < 2) { err.textContent = "Nama minimal 2 karakter."; return; }
  if (!isValidEmail(email)) { err.textContent = "Masukkan alamat surel yang valid."; return; }
  if (password.length < 8) { err.textContent = "Kata sandi minimal 8 karakter."; return; }
  const btn = $("btnRegSubmit"); btn.disabled = true; btn.textContent = "Membuat akun...";
  try {
    const r = await callN8n("register", { name, email, password });
    if (r?.data?.status === "ok" && r.data.user) {
      await finishLogin(r.data.user, r.data.token, r.data.expiresAt);
      return;
    }
    err.textContent = r?.data?.message || "Pendaftaran gagal atau peladen sedang sibuk. Coba lagi.";
  } finally { btn.disabled = false; btn.textContent = "Buat Akun Gratis"; }
});

$("btnLogout")?.addEventListener("click", async () => {
  const current = getSession();
  if (current?.token && N8N_URL) { try { await callN8n("logout", { token: current.token }, 10000); } catch {} }
  setSession(null);
  activeThread = null;
  lastSaw = null;
  stopPolling();
  showToast("Kamu sudah keluar dari akun.", "ok");
  refreshUI();
  switchSection("homeSection");
});

$("backendModeBadge")?.addEventListener("click", () => {
  if (!isOwnerLoggedIn()) return;
  $("n8nUrlInput").value = N8N_URL;
  $("backendDesc").textContent = backendState === "online"
    ? "Web terhubung aktif ke Google Sheets melalui n8n."
    : "Peladen n8n sedang tidak merespons. Periksa URL webhook produksi.";
  $("backendMsg").textContent = ""; $("backendMsg").className = "form-msg";
  openModal("backendModal");
});

$("btnRetryProbe")?.addEventListener("click", async () => {
  const msg = $("backendMsg");
  msg.className = "form-msg"; msg.textContent = "Memuat ulang katalog dari n8n...";
  const ok = await probeBackend();
  msg.className = ok ? "form-msg ok" : "form-msg err";
  msg.textContent = ok ? `Terhubung! ${CATALOG.length} unit terbaca.` : "Peladen n8n belum merespons.";
});

$("backendForm")?.addEventListener("submit", async (e) => {
  e.preventDefault(); if (!isOwnerLoggedIn()) return;
  const url = $("n8nUrlInput").value.trim(), msg = $("backendMsg");
  if (!url || !/^https?:\/\//i.test(url)) { msg.className = "form-msg err"; msg.textContent = "Masukkan URL kait web n8n yang valid (https://...)."; return; }
  msg.className = "form-msg"; msg.textContent = "Menguji koneksi...";
  const prevUrl = N8N_URL;
  N8N_URL = url;
  const r = await callN8n("get_catalog", {}, 25000);
  if (r?.data && Array.isArray(r.data.products)) {
    store.setRaw(KEY_N8N, url); msg.className = "form-msg ok";
    msg.textContent = `Terhubung! ${r.data.products.length} produk terbaca (${Math.round(r.ms)} ms).`;
    await probeBackend(); startPolling(true);
  } else {
    N8N_URL = prevUrl;
    msg.className = "form-msg err"; msg.textContent = "Gagal terhubung ke URL baru. URL lama tetap dipertahankan.";
  }
});

// =========================================================================
// 4. KATALOG (SKELETON, FALLBACK GAMBAR DRIVE, WHATSAPP, FILTER COUNT)
// =========================================================================
function applyCatalogView() {
  const grid = $("allProductGrid"), toggle = $("catalogViewToggle");
  if (grid) grid.classList.toggle("is-list", catalogView === "list");
  if (toggle) toggle.querySelectorAll("[data-view]").forEach((btn) => btn.classList.toggle("active", btn.dataset.view === catalogView));
}
$("catalogViewToggle")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-view]"); if (!btn) return;
  catalogView = btn.dataset.view; store.setRaw(KEY_VIEW, catalogView); applyCatalogView();
});

function deviceArt(p) {
  let h = 0; for (const ch of String(p.nama || "")) h = (h * 31 + ch.charCodeAt(0)) % 360;
  const bg = `hsl(${h} 24% 92%)`, body = `hsl(${h} 24% 18%)`, screen = `hsl(${h} 36% 68%)`;
  const tablet = getProductPlatform(p) === "Tablet";
  const svg = tablet
    ? `<svg viewBox="0 0 160 110" aria-hidden="true"><rect x="6" y="6" width="148" height="98" rx="13" fill="${body}"/><rect x="14" y="14" width="132" height="82" rx="6" fill="${screen}"/></svg>`
    : `<svg viewBox="0 0 70 130" aria-hidden="true"><rect x="6" y="3" width="58" height="124" rx="13" fill="${body}"/><rect x="11" y="9" width="48" height="112" rx="8" fill="${screen}"/><rect x="26" y="12" width="18" height="4.5" rx="2.2" fill="${body}"/></svg>`;
  return { bg, svg };
}

function skeletonCards(count = 3) {
  return Array.from({ length: count }).map(() => `
    <div class="skel-card" aria-hidden="true">
      <div class="skeleton skel-img"></div>
      <div class="skel-body">
        <div class="skeleton skel-line w70"></div>
        <div class="skeleton skel-line w45"></div>
        <div class="skeleton skel-line w90"></div>
      </div>
    </div>`).join("");
}

function productCard(p) {
  const ready = isProductReady(p);
  const platformLabel = formatPlatformLabel(getProductPlatform(p));
  const art = deviceArt(p);
  const photoUrl = normalizeProductImageUrl(p.foto || p.foto_url || p.Foto_URL || "");
  const showScores = store.get(KEY_SHOW_SCORES, false);
  const bars = showScores
    ? `<div class="mini-bars">${[["Performa", p.c2], ["Baterai", p.c3], ["Kamera", p.c4], ["Fitur", p.c5]].map(([n, v]) => `<div class="mini-bar"><span>${n}</span><span class="track"><span class="fill" style="width:${(v / 5) * 100}%"></span></span><b>${v}</b></div>`).join("")}</div>`
    : "";
  return `
    <article class="prod ${ready ? "" : "sold"}" data-prod-name="${esc(p.nama)}" title="Klik untuk melihat detail & kondisi">
      <div class="prod-art" style="background:${art.bg}">
        <span class="badge">${esc(platformLabel)}</span>
        <span class="badge stock ${ready ? "" : "sold"}">${ready ? "Tersedia" : esc(p.status)}</span>
        <div class="prod-fallback-svg">${art.svg}</div>
        ${photoUrl ? `<img class="prod-photo" src="${esc(photoUrl)}" alt="Foto ${esc(p.nama)}" loading="lazy" referrerpolicy="no-referrer" />` : ""}
      </div>
      <div class="prod-body">
        <div class="prod-info">
          <h3 class="prod-title">${esc(p.nama)}</h3>
          <div class="prod-price">${rupiah(p.harga)}</div>
          <p class="prod-spec">${esc(p.spek)}</p>
          ${bars}
        </div>
        <div class="prod-actions">
          <button type="button" class="btn btn-ghost btn-prod-detail" data-prod-name="${esc(p.nama)}">Detail Unit</button>
          <button type="button" class="btn btn-primary btn-check-bot" data-prod-name="${esc(p.nama)}">Tanya Unit</button>
        </div>
      </div>
    </article>`;
}

function renderFeatured() {
  const el = $("featuredProductGrid"); if (!el) return;
  if (backendState === "loading" && !CATALOG.length) { el.innerHTML = skeletonCards(3); return; }
  const readyList = CATALOG.filter(isProductReady).slice(0, 3);
  el.innerHTML = readyList.length
    ? readyList.map(productCard).join("")
    : `<div class="empty-state-box"><strong>Stok sedang diperbarui</strong><p>Belum ada unit tersedia saat ini. Hubungi admin lewat WhatsApp untuk info stok terbaru yang baru masuk.</p><a href="${waLink("Halo 88Sphone, mau tanya info unit tersedia terbaru.")}" target="_blank" rel="noopener noreferrer" class="btn btn-wa-solid">WhatsApp ${STORE_WA_DISPLAY}</a></div>`;
}

const filt = { kat: "all", st: "all" };
function resetCatalogFilters() {
  filt.kat = "all"; filt.st = "all";
  if ($("searchProduct")) $("searchProduct").value = "";
  if ($("sortProduct")) $("sortProduct").value = "default";
  $("catChips")?.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c.dataset.kat === "all"));
  $("stChips")?.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c.dataset.st === "all"));
  renderAllProducts();
}

function renderAllProducts() {
  const el = $("allProductGrid"), countPill = $("catalogResultCount");
  if (!el) return;
  applyCatalogView();
  if (backendState === "loading" && !CATALOG.length) {
    el.innerHTML = skeletonCards(6);
    if (countPill) countPill.textContent = "Memuat katalog...";
    return;
  }
  const q = ($("searchProduct")?.value || "").trim().toLowerCase();
  const sort = $("sortProduct")?.value || "default";
  let list = CATALOG.filter((p) => {
    const plat = getProductPlatform(p).toLowerCase();
    const matchKat = filt.kat === "all" || plat === filt.kat.toLowerCase();
    const stLower = String(p.status || "").toLowerCase();
    const filtLower = filt.st.toLowerCase();
    const matchSt = filt.st === "all" || stLower === filtLower || (filtLower === "ready" && stLower === "tersedia");
    const matchQ = !q || String(p.nama || "").toLowerCase().includes(q) || String(p.spek || "").toLowerCase().includes(q) || String(p.deskripsi || "").toLowerCase().includes(q);
    return matchKat && matchSt && matchQ;
  });
  if (sort === "asc") list = [...list].sort((a, b) => a.harga - b.harga);
  if (sort === "desc") list = [...list].sort((a, b) => b.harga - a.harga);

  if (countPill) countPill.textContent = `Menampilkan ${list.length} dari ${CATALOG.length} unit`;

  if (list.length) {
    el.innerHTML = list.map(productCard).join("");
  } else if (!CATALOG.length) {
    el.innerHTML = `<div class="empty-state-box"><strong>Katalog belum dapat dimuat</strong><p>Peladen sedang sibuk. Coba muat ulang halaman atau hubungi kami langsung lewat WhatsApp.</p><a href="${waLink("Halo 88Sphone, saya mau tanya daftar unit tersedia.")}" target="_blank" rel="noopener noreferrer" class="btn btn-wa-solid">WhatsApp ${STORE_WA_DISPLAY}</a></div>`;
  } else {
    el.innerHTML = `<div class="empty-state-box"><strong>Tidak ada unit yang cocok</strong><p>Coba ubah kata kunci pencarian atau reset saringan kategori/status.</p><button type="button" class="btn btn-primary" id="btnResetCatalogFilt">Reset Saringan</button></div>`;
    $("btnResetCatalogFilt")?.addEventListener("click", resetCatalogFilters);
  }
}

$("catChips")?.addEventListener("click", (e) => {
  const b = e.target.closest("[data-kat]"); if (!b) return;
  filt.kat = b.dataset.kat;
  $("catChips").querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === b));
  renderAllProducts();
});
$("stChips")?.addEventListener("click", (e) => {
  const b = e.target.closest("[data-st]"); if (!b) return;
  filt.st = b.dataset.st;
  $("stChips").querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === b));
  renderAllProducts();
});
let searchDebounceTimer = null;
$("searchProduct")?.addEventListener("input", () => { clearTimeout(searchDebounceTimer); searchDebounceTimer = setTimeout(renderAllProducts, 160); });
$("sortProduct")?.addEventListener("change", renderAllProducts);

async function askSpecificUnitInChat(unitName) {
  const u = getSession();
  if (u && u.role === "owner") { switchSection("ownerSection"); return; }
  openChat();
  if (!unitName) return;

  const found = CATALOG.find((x) => String(x.nama).toLowerCase() === String(unitName).toLowerCase());
  const ready = found ? isProductReady(found) : false;
  const replyText = found
    ? `Halo kak! Ini detail lengkap untuk **${found.nama}**:\n\n• Jenis: **${formatPlatformLabel(getProductPlatform(found))}**\n• Status: **${ready ? "✅ TERSEDIA" : found.status.toUpperCase()}**\n• Harga: **${rupiah(found.harga)}**\n• Ringkasan: ${found.spek || "-"}\n\n**Deskripsi & Kondisi Unit:**\n${found.deskripsi || found.spek || "Unit mulus siap pakai."}\n\nMau booking atau COD area Medan? Balas di bawah (setelah masuk) atau langsung WhatsApp **${STORE_WA_DISPLAY}** ya! 😊`
    : `Detail untuk **${unitName}** belum ditemukan di katalog saat ini.`;

  if (u && u.role === "buyer") {
    await pushMsg(u.email, u.name, { sender: "user", name: u.name, text: `Kak, minta informasi detail & kondisi untuk unit **${unitName}**.` });
    await pushMsg(u.email, u.name, { sender: "bot", name: "Asisten 88Sphone", kind: "unit-info", text: replyText, unitName: found?.nama || unitName, unitPrice: found ? rupiah(found.harga) : "" });
  } else {
    pushGuestMsg({ sender: "user", name: "Kamu", text: `Kak, minta informasi detail & kondisi untuk unit **${unitName}**.` });
    pushGuestMsg({ sender: "bot", name: "Asisten 88Sphone", kind: "unit-info", text: replyText, unitName: found?.nama || unitName, unitPrice: found ? rupiah(found.harga) : "" });
  }
  renderChatActive();
}

document.addEventListener("click", (e) => {
  const askBtn = e.target.closest(".btn-check-bot");
  if (askBtn) {
    e.stopPropagation();
    const n = askBtn.dataset.prodName;
    if (n) return askSpecificUnitInChat(n);
    openChatForUser();
    return;
  }

  const cardOrDet = e.target.closest(".btn-prod-detail, .prod");
  if (cardOrDet && cardOrDet.dataset.prodName) {
    const p = CATALOG.find((x) => x.nama === cardOrDet.dataset.prodName);
    if (!p) return;
    $("pdKat").textContent = formatPlatformLabel(getProductPlatform(p));
    const ready = isProductReady(p);
    $("pdStatus").textContent = ready ? "Tersedia" : p.status;
    $("pdStatus").className = "badge stock static " + (ready ? "" : "sold");
    $("pdTitle").textContent = p.nama;
    $("pdPrice").textContent = rupiah(p.harga);
    $("pdSpek").textContent = p.spek;
    $("pdDesc").textContent = p.deskripsi || p.spek;
    $("pdAskBotBtn").dataset.prodName = p.nama;
    if ($("pdWaBtn")) {
      $("pdWaBtn").href = waLink(`Halo 88Sphone, saya tertarik dengan ${p.nama} (${rupiah(p.harga)}). Apakah unit masih tersedia & bisa COD Medan?`);
    }

    const photoUrl = normalizeProductImageUrl(p.foto || p.foto_url || p.Foto_URL || "");
    const wrap = $("pdPhotoWrap"), img = $("pdPhotoImg");
    if (photoUrl) {
      img.src = photoUrl;
      wrap.classList.remove("hidden");
    } else {
      img.removeAttribute("src");
      wrap.classList.add("hidden");
    }
    openModal("prodDetailModal");
  }
});

$("pdPhotoImg")?.addEventListener("click", () => {
  const src = $("pdPhotoImg").getAttribute("src");
  if (!src) return;
  $("lbImage").src = src;
  $("lbCaption").textContent = $("pdTitle").textContent || "Foto Unit";
  $("lbPrev")?.classList.add("hidden");
  $("lbNext")?.classList.add("hidden");
  $("testiLightbox")?.classList.remove("hidden");
  syncBodyScrollLock();
});

$("pdAskBotBtn")?.addEventListener("click", () => {
  const n = $("pdAskBotBtn").dataset.prodName || $("pdTitle").textContent;
  closeModal("prodDetailModal");
  if (n) return askSpecificUnitInChat(n);
  openChatForUser();
});

function openChatForUser() {
  const u = getSession();
  if (u && u.role === "owner") switchSection("ownerSection");
  else openChat();
}
$("heroStartChatBtn")?.addEventListener("click", openChatForUser);
$("ctaStartAssistant")?.addEventListener("click", openChatForUser);
$("heroPhoneDemo")?.addEventListener("click", openChatForUser);
$("heroPhoneDemo")?.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openChatForUser(); } });

// =========================================================================
// 5. CARA KERJA (KHUSUS PEMILIK)
// =========================================================================
function renderHow() {
  const head = `<thead><tr><th>Profil Kebutuhan</th>${CRIT.map((c) => `<th class="num">${c.name}</th>`).join("")}</tr></thead>`;
  const rows = Object.values(WEIGHTS).map((w) => `<tr><th>${esc(w.label)}</th>${CRIT.map((c) => `<td class="num">${Math.round(w[c.k] * 100)}%</td>`).join("")}</tr>`).join("");
  if ($("weightTable")) $("weightTable").innerHTML = head + `<tbody>${rows}</tbody>`;
  renderBackendBadge();
}

// =========================================================================
// 6. ASISTEN OBROLAN (MODE TAMU & PEMBELI LOGIN)
// =========================================================================
function getThread(user) {
  const chats = getChats();
  if (!chats[user.email]) { chats[user.email] = { buyerEmail: user.email, buyerName: user.name, messages: [] }; saveChats(chats); }
  return chats[user.email];
}

let lastUserSendTs = 0, lastAssignedTs = 0;
const chatSendQueue = []; let isFlushingSendQueue = false;
function nextUniqueTs() { const now = Date.now(); lastAssignedTs = now > lastAssignedTs ? now : lastAssignedTs + 1; return lastAssignedTs; }

function pushGuestMsg(msg) {
  const th = getGuestThread();
  th.messages.push({ ts: nextUniqueTs(), ...msg });
  saveGuestThread(th);
}

async function flushChatSendQueue() {
  if (isFlushingSendQueue || !chatSendQueue.length) return;
  isFlushingSendQueue = true;
  try {
    while (chatSendQueue.length > 0) {
      const item = chatSendQueue[0];
      let sent = false;
      for (let a = 1; a <= 2; a++) {
        const res = await callN8n("save_chat", item.payload, 12000);
        if (res?.data?.status === "ok") { sent = true; break; }
        if (a < 2) await sleep(600);
      }
      chatSendQueue.shift();
      if (!sent) {
        showToast("Pesan gagal tersimpan ke peladen. Coba kirim ulang atau lanjut via WhatsApp.", "err", 4500);
      }
    }
  } finally { isFlushingSendQueue = false; }
}

async function pushMsg(email, name, msg) {
  const shareable = msg.sender !== "bot" || msg.kind === "results" || msg.kind === "unit-info";
  if (shareable && backendState !== "online") {
    showToast("Peladen chat sedang sibuk. Kamu tetap bisa lanjut lewat WhatsApp.", "warn", 3500);
    return null;
  }
  const m = { ts: nextUniqueTs(), ...msg };
  const chats = getChats();
  if (!chats[email]) chats[email] = { buyerEmail: email, buyerName: name, messages: [] };
  if (!chats[email].messages.some((old) => old.ts === m.ts && old.sender === m.sender && old.text === m.text)) {
    chats[email].messages.push(m);
  }
  saveChats(chats);
  if (shareable && backendState === "online") {
    chatSendQueue.push({
      payload: {
        ...authPayload(),
        buyerEmail: email,
        buyerName: name,
        sender: m.sender,
        senderName: m.name || "",
        text: m.kind === "results" ? (m.summary || "Asisten menampilkan rekomendasi") : String(m.text || ""),
        ts: m.ts
      }
    });
    flushChatSendQueue();
    resetPollBackoff();
  }
  return m;
}

async function botSayActive(msg, delay = 0) {
  const u = getSession();
  typing = true; renderChatActive();
  await sleep(reduceMotion ? 0 : delay);
  typing = false;
  if (u && u.role === "buyer") {
    await pushMsg(u.email, u.name, { sender: "bot", name: "Asisten 88Sphone", ...msg });
  } else {
    pushGuestMsg({ sender: "bot", name: "Asisten 88Sphone", ...msg });
  }
  renderChatActive();
}

function initAssistantFlow(force = false) {
  const u = getSession();
  if (u && u.role === "owner") return;
  if (u && u.role === "buyer") {
    const th = getThread(u);
    if (force || th.messages.length === 0) {
      const chats = getChats(); chats[u.email].messages = []; saveChats(chats); lastSaw = null;
      botSayActive({
        kind: "platform", chosenId: null,
        text: `Halo ${u.name.split(" ")[0]}! Saya asisten virtual **88Sphone**.\n**Pertama, kamu sedang mencari perangkat apa?**`
      }, 0);
    } else {
      lastSaw = [...th.messages].reverse().find((m) => m.kind === "results" && m.saw)?.saw || null;
      renderChatActive();
    }
  } else {
    const th = getGuestThread();
    if (force || th.messages.length === 0) {
      saveGuestThread({ messages: [] }); lastSaw = null;
      botSayActive({
        kind: "platform", chosenId: null,
        text: `Halo! Saya asisten pintar **88Sphone**. Coba gratis tanpa login!\n**Pertama, kamu sedang mencari perangkat apa?**`
      }, 0);
    } else {
      lastSaw = [...th.messages].reverse().find((m) => m.kind === "results" && m.saw)?.saw || null;
      renderChatActive();
    }
  }
}

function recCard(u, i) {
  const waMsg = `Halo 88Sphone, saya tertarik dengan ${u.nama} (${rupiah(u.harga)}) dari hasil rekomendasi asisten di web. Apakah masih tersedia & bisa COD Medan?`;
  const rankLabel = i === 0 ? "🥇 Terbaik #1" : i === 1 ? "🥈 Terbaik #2" : "🥉 Terbaik #3";
  return `
    <div class="rec ${i === 0 ? "top1" : ""}">
      <div class="rec-head">
        <div><span class="rank">${rankLabel}</span><div class="rec-name">${esc(u.nama)}</div></div>
        <div class="rec-price">${rupiah(u.harga)}</div>
      </div>
      <div class="rec-spec">${esc(formatPlatformLabel(getProductPlatform(u)))} · ${esc(u.spek)}</div>
      <div class="rec-foot">
        <button type="button" class="btn-ask" data-unit="${esc(u.nama)}" data-price="${rupiah(u.harga)}">Chat Penjual</button>
        <a href="${waLink(waMsg)}" target="_blank" rel="noopener noreferrer" class="btn-ask wa">WhatsApp</a>
      </div>
    </div>`;
}

function bubbleHTML(m, idx) {
  const mine = m.sender === "user";
  const cls = mine ? "me" : m.sender === "owner" ? "owner" : "bot";
  const av = m.sender === "bot"
    ? `<img src="logo-88sphone.png" alt="" />`
    : m.sender === "owner" ? "PML" : esc((m.name || "KM").slice(0, 2).toUpperCase());
  let extra = "", wide = "";
  if (m.kind === "platform" || m.kind === "budget" || m.kind === "profil") {
    const opts = m.kind === "platform" ? PLATFORMS : m.kind === "budget" ? BUDGETS : PROFILS;
    extra = `<div class="choices">${opts.map((o) => `
      <button type="button" class="choice ${m.chosenId === o.id ? "chosen" : ""}" ${m.chosenId ? "disabled" : ""} data-kind="${m.kind}" data-idx="${idx}" data-val="${o.id}">
        <strong>${esc(o.title)}</strong><span>${esc(o.sub)}</span>
      </button>`).join("")}</div>`;
  } else if (m.kind === "results" && m.saw && m.saw.rekomendasi.length) {
    extra = `<div class="rec-list">${m.saw.rekomendasi.map(recCard).join("")}</div>`;
    wide = "wide";
  } else if (m.kind === "unit-info") {
    wide = "wide";
    if (m.unitName) {
      const waMsg = `Halo 88Sphone, saya mau tanya lebih lanjut unit ${m.unitName}${m.unitPrice ? ` (${m.unitPrice})` : ""}.`;
      extra = `<div class="rec-foot unit-info-foot"><a href="${waLink(waMsg)}" target="_blank" rel="noopener noreferrer" class="btn-ask wa">Lanjut WhatsApp</a></div>`;
    }
  }
  return `<div class="msg ${cls}"><div class="av">${av}</div><div class="bubble ${wide}"><span class="who">${esc(m.name || "")}</span><div>${rich(m.text)}</div>${extra}<span class="time">${clock(m.ts)}</span></div></div>`;
}

function renderChatActive() {
  const user = getSession();
  if (user && user.role === "owner") return;
  const isBuyer = Boolean(user && user.role === "buyer");
  const th = isBuyer ? getThread(user) : getGuestThread();
  const feed = $("buyerChatFeed"); if (!feed) return;

  let html = th.messages.map((m, i) => bubbleHTML(m, i)).join("");
  if (typing) html += `<div class="msg bot"><div class="av"><img src="logo-88sphone.png" alt="" /></div><div class="bubble"><span class="typing"><i></i><i></i><i></i></span></div></div>`;
  feed.innerHTML = html;
  feed.scrollTop = feed.scrollHeight;

  const hasFinishedFlow = th.messages.some((m) => m.kind === "results" || m.kind === "unit-info" || m.sender === "owner");
  const canType = isBuyer && hasFinishedFlow;
  $("buyerChatInput").disabled = !canType;
  $("buyerChatSend").disabled = !canType;
  $("buyerChatInput").placeholder = !isBuyer
    ? "Masuk untuk menulis pesan ke penjual..."
    : canType ? "Tulis pesan untuk penjual (Pemilik 88Sphone)..." : "Pilih opsi di atas terlebih dahulu";
  $("fcStatusText").textContent = !isBuyer
    ? "Mode Coba Gratis · Tanpa Login"
    : canType ? "Obrolan penjual aktif" : "Asisten aktif, pilih opsi di obrolan";

  $("guestChatBar")?.classList.toggle("hidden", isBuyer || !hasFinishedFlow);

  $("buyerQuick").innerHTML = hasFinishedFlow && !typing
    ? (isBuyer
      ? `<button type="button" class="chip" data-q="Apakah unit ini masih tersedia?">Masih tersedia?</button>
         <button type="button" class="chip" data-q="Bisa COD area Medan? Kapan bisa dicek unitnya?">Jadwal COD</button>
         <button type="button" class="chip" data-q="Ada garansi dan kelengkapan apa saja?">Garansi &amp; kelengkapan</button>
         <button type="button" class="chip" data-act="reset">Ulangi kriteria</button>`
      : `<button type="button" class="chip" data-act="reset">Ulangi kriteria</button>
         <button type="button" class="chip" data-act="login">Masuk untuk chat penjual</button>`)
    : "";

  renderSide();
  if (isBuyer) markBuyerSeen();
}

$("btnGuestLoginPrompt")?.addEventListener("click", () => showAuth("login", "Masuk atau daftar akun gratis untuk mengobrol langsung dengan Pemilik 88Sphone di web."));

$("buyerQuick")?.addEventListener("click", (e) => {
  const b = e.target.closest(".chip"); if (!b) return;
  if (b.dataset.act === "reset") return initAssistantFlow(true);
  if (b.dataset.act === "login") return showAuth("login", "Masuk untuk mulai mengobrol langsung dengan penjual.");
  $("buyerChatInput").value = b.dataset.q; $("buyerChatInput").focus();
});

$("buyerChatFeed")?.addEventListener("click", async (e) => {
  const user = getSession();
  const isBuyer = Boolean(user && user.role === "buyer");
  const choice = e.target.closest(".choice");
  if (choice && !choice.disabled) {
    const kind = choice.dataset.kind, idx = Number(choice.dataset.idx), val = choice.dataset.val;
    if (isBuyer) {
      const chats = getChats();
      if (chats[user.email]?.messages[idx]) { chats[user.email].messages[idx].chosenId = val; saveChats(chats); }
    } else {
      const g = getGuestThread();
      if (g.messages[idx]) { g.messages[idx].chosenId = val; saveGuestThread(g); }
    }
    renderChatActive();

    const addUserText = async (txt) => {
      if (isBuyer) await pushMsg(user.email, user.name, { sender: "user", name: user.name, text: txt });
      else pushGuestMsg({ sender: "user", name: "Kamu", text: txt });
      renderChatActive();
    };

    if (kind === "platform") {
      const pl = PLATFORMS.find((x) => x.id === val);
      await addUserText(`Saya mencari **${pl.title}**`);
      await botSayActive({ kind: "budget", chosenId: null, text: `Siap, **${pl.title}**.\n**Kedua, berapa anggaranmu saat ini?**` });
    } else if (kind === "budget") {
      const b = BUDGETS.find((x) => x.id === val);
      await addUserText(`Anggaran saya ${b.title}`);
      await botSayActive({ kind: "profil", chosenId: null, text: `Baik, **${b.title}**.\n**Ketiga, kamu paling membutuhkan apa dari perangkat ini?**` });
    } else {
      const p = PROFILS.find((x) => x.id === val);
      const msgs = isBuyer ? getChats()[user.email].messages : getGuestThread().messages;
      const prevB = [...msgs].reverse().find((m) => m.kind === "budget" && m.chosenId);
      const prevPl = [...msgs].reverse().find((m) => m.kind === "platform" && m.chosenId);
      const b = BUDGETS.find((x) => x.id === (prevB ? prevB.chosenId : "1000000_15000000"));
      const platId = prevPl ? prevPl.chosenId : "all";
      const platLabel = PLATFORMS.find((x) => x.id === platId)?.title || "Semua Boleh";

      await addUserText(`Prioritas saya ${p.title}`);
      typing = true; renderChatActive();
      const saw = await runRecommend(b, p, platId);
      typing = false;
      const n = saw.rekomendasi.length;
      const text = n === 0
        ? `Maaf, stok **tersedia** kategori **${platLabel}** di rentang **${b.title}** sedang kosong.\nKamu bisa menghubungi admin via **WhatsApp (${STORE_WA_DISPLAY})** atau tekan **Ulangi kriteria**.`
        : `Ini **${n} rekomendasi terbaik** (**${platLabel}**) untuk kebutuhan **${saw.weights.label}**.\n${saw.status === "limited" ? `Stok tersedia terbatas, hanya ${n} unit.\n` : ""}${isBuyer ? "Obrolan dengan penjual sudah terbuka di bawah." : "Pilih tombol **WhatsApp** untuk respon cepat, atau masuk akun untuk chat di web."}`;
      const summary = n
        ? `Asisten (${platLabel}, ${b.title}, ${saw.weights.label}): ${saw.rekomendasi.map((u, i) => `${i + 1}. ${u.nama}`).join("; ")}`
        : `Stok kosong (${platLabel}, ${b.title})`;

      if (isBuyer) await pushMsg(user.email, user.name, { sender: "bot", name: "Asisten 88Sphone", kind: "results", text, saw, summary });
      else pushGuestMsg({ sender: "bot", name: "Asisten 88Sphone", kind: "results", text, saw, summary });
      lastSaw = saw; renderChatActive();
    }
    return;
  }

  const ask = e.target.closest(".btn-ask:not(.wa)");
  if (ask) {
    if (!isBuyer) {
      showAuth("login", `Masuk atau daftar gratis untuk menanyakan ${ask.dataset.unit} langsung ke penjual di web.`);
      return;
    }
    await pushMsg(user.email, user.name, { sender: "user", name: user.name, text: `Halo kak, saya tertarik dengan **${ask.dataset.unit}** (${ask.dataset.price}). Apakah masih tersedia dan bisa COD Medan?` });
    renderChatActive(); $("buyerChatInput").focus();
  }
});

// Cache hanya untuk hasil n8n, dan log diberi mode "n8n-cache" agar rata-rata n8n asli tidak bias
const sawMemoCache = new Map();
async function runRecommend(b, p, platform = "all") {
  const t0 = performance.now();
  const normPlat = String(platform || "all").toLowerCase();
  const cacheKey = `v${catalogVersion}_${normPlat}_${b.min}_${b.max}_${p.id}`;
  let saw = null, source = "lokal", isCacheHit = false;
  if (sawMemoCache.has(cacheKey)) {
    saw = JSON.parse(JSON.stringify(sawMemoCache.get(cacheKey)));
    source = "n8n-cache";
    isCacheHit = true;
  } else {
    if (backendState === "online") {
      const r = await callN8n("recommend", {
        min_budget: b.min,
        max_budget: b.max,
        profil: p.id,
        platform: normPlat
      });
      if (r?.data && Array.isArray(r.data.rekomendasi)) {
        saw = r.data;
        source = "n8n";
      }
    }
    if (!saw) saw = hitungSAW(CATALOG, b.min, b.max, p.id, normPlat);
    saw.source = source;
    if (source === "n8n") {
      sawMemoCache.set(cacheKey, JSON.parse(JSON.stringify(saw)));
    }
  }
  const ms = performance.now() - t0;
  saw.source = source;
  saw.cacheHit = isCacheHit;
  saw.msShown = ms < 10 ? ms.toFixed(1) : Math.round(ms);
  saw.budgetTitle = b.title;
  const log = store.get(KEY_LOG, []);
  log.push({
    waktu: new Date().toISOString(),
    mode: source,
    cache_hit: isCacheHit,
    platform: normPlat,
    anggaran: b.id,
    profil: p.id,
    ms: Number(ms.toFixed(2)),
    kandidat: saw.totalKandidat
  });
  store.set(KEY_LOG, log.slice(-500));
  return saw;
}

$("buyerChatForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const user = getSession(), inp = $("buyerChatInput"), text = inp.value.trim();
  if (!user || user.role !== "buyer") {
    showAuth("login", "Masuk atau daftar akun gratis untuk mengirim pesan ke penjual.");
    return;
  }
  if (!text || Date.now() - lastUserSendTs < 600) return;
  lastUserSendTs = Date.now(); inp.value = "";
  await pushMsg(user.email, user.name, { sender: "user", name: user.name, text });
  renderChatActive();
});

$("btnResetBotFlow")?.addEventListener("click", (e) => { e.stopPropagation(); initAssistantFlow(true); });

function openChat() {
  if (isOwnerLoggedIn()) { switchSection("ownerSection"); return; }
  cw.classList.remove("hidden");
  fab.classList.add("hidden");
  syncBodyScrollLock();
  initAssistantFlow(false);
  if (backendState === "online" && getSession()?.role === "buyer") startPolling(true);
  setTimeout(() => { const f = $("buyerChatFeed"); if (f) f.scrollTop = f.scrollHeight; }, 30);
}
function minimizeChat() {
  setMax(false);
  cw.classList.add("hidden");
  if (!isOwnerLoggedIn()) fab.classList.remove("hidden");
  syncBodyScrollLock();
}
function setMax(on) {
  cw.classList.toggle("is-max", on);
  if (on && !scrim) {
    scrim = document.createElement("div");
    scrim.className = "scrim";
    scrim.addEventListener("click", () => setMax(false));
    document.body.appendChild(scrim);
  }
  if (!on && scrim) { scrim.remove(); scrim = null; }
  syncBodyScrollLock();
  renderSide();
}
fab?.addEventListener("click", openChat);
$("btnToggleMin")?.addEventListener("click", (e) => { e.stopPropagation(); minimizeChat(); });
$("btnToggleMax")?.addEventListener("click", (e) => { e.stopPropagation(); setMax(!cw.classList.contains("is-max")); });

function renderSide() {
  const side = $("cwSide"); if (!side) return;
  if (!cw.classList.contains("is-max") || !isOwnerLoggedIn()) { side.innerHTML = ""; return; }
  if (!lastSaw?.semua?.length) { side.innerHTML = `<h4>Detail Perhitungan SAW</h4><div class="empty-note">Pilih jenis perangkat, anggaran, dan prioritas di obrolan.</div>`; return; }
  const s = lastSaw;
  const w = CRIT.map((c) => `<div class="w-row"><span>${c.name}</span><span class="track"><span class="fill" style="width:${Math.round(s.weights[c.k] / 0.45 * 100)}%"></span></span><b>${Math.round(s.weights[c.k] * 100)}%</b></div>`).join("");
  const rows = s.semua.map((u, i) => `<tr class="${i < 3 ? "hi" : ""}"><td>${esc(u.nama)}</td>${CRIT.map((c) => `<td class="num">${u.r ? u.r[c.k].toFixed(2) : "-"}</td>`).join("")}<td class="num">${Number(u.skorVi).toFixed(4)}</td></tr>`).join("");
  side.innerHTML = `<div class="block"><h4>Bobot "${esc(s.weights.label)}"</h4>${w}</div><div class="block"><h4>Nilai tiap unit (${s.totalKandidat} unit tersedia)</h4><div class="table-wrap"><table class="tbl"><thead><tr><th>Unit</th>${CRIT.map((c) => `<th class="num">C${c.k.slice(1)}</th>`).join("")}<th class="num">Vi</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
}

function seenMap() { return store.get(KEY_SEEN, {}); }
function markBuyerSeen() {
  const u = getSession(); if (!u || u.role !== "buyer" || cw.classList.contains("hidden")) return;
  const th = getChats()[u.email]; if (!th) return;
  const s = seenMap(); s["buyer:" + u.email] = th.messages.reduce((m, x) => Math.max(m, x.ts || 0), 0); store.set(KEY_SEEN, s);
  $("fabBadge")?.classList.add("hidden");
}
function updateFabBadge() {
  const u = getSession(); if (!u || u.role !== "buyer") { $("fabBadge")?.classList.add("hidden"); return; }
  const th = getChats()[u.email]; if (!th) return;
  const seen = seenMap()["buyer:" + u.email] || 0;
  const n = th.messages.filter((m) => m.sender === "owner" && m.ts > seen).length;
  $("fabBadge").textContent = n;
  $("fabBadge").classList.toggle("hidden", !n || !cw.classList.contains("hidden"));
}

// =========================================================================
// 7. KOTAK MASUK, KPI & DASBOR PEMILIK + SMART POLLING BACKOFF
// =========================================================================
let activeThread = null;
const lastTs = (t) => t.messages.reduce((m, x) => Math.max(m, x.ts || 0), 0);
const plain = (s) => String(s || "").replace(/\*\*/g, "").replace(/\*/g, "").replace(/\n/g, " ");
function ownerUnread(t) { const seen = seenMap()["owner:" + t.buyerEmail] || 0; return t.messages.filter((m) => m.sender === "user" && m.ts > seen).length; }

function updateOwnerKpis() {
  const total = CATALOG.length;
  const ready = CATALOG.filter(isProductReady).length;
  const sold = total - ready;
  const unread = Object.values(getChats()).reduce((n, t) => n + ownerUnread(t), 0);
  if ($("kpiTotalProd")) $("kpiTotalProd").textContent = String(total);
  if ($("kpiReadyProd")) $("kpiReadyProd").textContent = String(ready);
  if ($("kpiSoldProd")) $("kpiSoldProd").textContent = String(sold);
  if ($("kpiUnreadChat")) $("kpiUnreadChat").textContent = String(unread);
  $("kpiUnreadCard")?.classList.toggle("has-unread", unread > 0);
  if ($("ownerUnreadBadge")) {
    $("ownerUnreadBadge").textContent = unread;
    $("ownerUnreadBadge").classList.toggle("hidden", !unread);
  }
}

function renderOwnerPanel() {
  if (!isOwnerLoggedIn()) return;
  const chats = getChats();
  const list = Object.values(chats).filter((t) => t.messages.length).sort((a, b) => lastTs(b) - lastTs(a));
  updateOwnerKpis();
  const el = $("ownerThreadList"); if (!el) return;
  if (!list.length) {
    el.innerHTML = `<div class="empty-note">Belum ada pesan pembeli masuk.</div>`;
    $("ownerChatFeed").innerHTML = "";
    $("ownerReplyInput").disabled = true; $("ownerReplyBtn").disabled = true;
    return;
  }
  if (!activeThread || !chats[activeThread]) activeThread = list[0].buyerEmail;
  el.innerHTML = "";
  list.forEach((t) => {
    const last = t.messages[t.messages.length - 1], un = ownerUnread(t);
    const b = document.createElement("button"); b.type = "button";
    b.className = "thread-btn" + (t.buyerEmail === activeThread ? " active" : "");
    b.innerHTML = `<div class="t-row"><strong>${esc(t.buyerName)}</strong>${un ? `<span class="count-dot">${un}</span>` : ""}</div><span class="p">${esc(plain(last.summary || last.text))}</span>`;
    b.addEventListener("click", () => { activeThread = t.buyerEmail; renderOwnerPanel(); });
    el.appendChild(b);
  });
  const t = chats[activeThread];
  $("ownerActiveTitle").textContent = `${t.buyerName} (${t.buyerEmail})`;
  $("ownerReplyInput").disabled = false; $("ownerReplyBtn").disabled = false;
  const feed = $("ownerChatFeed");
  feed.innerHTML = t.messages
    .filter((m) => !m.kind || m.kind === "results" || m.kind === "results-remote" || m.kind === "unit-info")
    .map((m) => {
      if (m.sender === "bot") return `<div class="msg note"><div class="bubble"><div>${esc(plain(m.summary || m.text))}</div><span class="time">${clock(m.ts)}</span></div></div>`;
      const mine = m.sender === "owner";
      return `<div class="msg ${mine ? "me" : "bot"}"><div class="av">${mine ? "PML" : esc((m.name || "?").slice(0, 2).toUpperCase())}</div><div class="bubble"><span class="who">${esc(m.name)}</span><div>${rich(m.text)}</div><span class="time">${clock(m.ts)}</span></div></div>`;
    }).join("");
  feed.scrollTop = feed.scrollHeight;
  const s = seenMap(); s["owner:" + activeThread] = lastTs(t); store.set(KEY_SEEN, s);
  updateOwnerKpis();
}

$("ownerReplyForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const inp = $("ownerReplyInput"), text = inp.value.trim();
  if (!text || !activeThread || Date.now() - lastUserSendTs < 600) return;
  lastUserSendTs = Date.now(); inp.value = "";
  const t = getChats()[activeThread];
  await pushMsg(activeThread, t ? t.buyerName : activeThread, { sender: "owner", name: "Pemilik 88Sphone", text });
  renderOwnerPanel();
});
$("ownerCanned")?.addEventListener("click", (e) => {
  const b = e.target.closest("[data-t]"); if (!b || $("ownerReplyInput").disabled) return;
  $("ownerReplyInput").value = b.dataset.t; $("ownerReplyInput").focus();
});

// Smart Polling Backoff (hemat kuota Google Sheets API)
const POLL_BASE_MS = 8000;
const POLL_MAX_MS = 20000;
let pollTimer = null, isPullingChats = false, pollDelayMs = POLL_BASE_MS;

function resetPollBackoff() { pollDelayMs = POLL_BASE_MS; }

const tsOf = (w) => Number(String(w).replace(/\D/g, "")) || 0;
async function pullChats() {
  if (document.hidden || isPullingChats || isFlushingSendQueue) return false;
  const u = getSession();
  if (!u || !u.token || backendState !== "online") return false;
  if (u.role === "buyer" && cw.classList.contains("hidden")) return false;
  isPullingChats = true;
  let changed = false;
  try {
    const r = await callN8n("get_chats", authPayload(), 8000);
    if (!r || r.data?.status !== "ok" || !Array.isArray(r.data.rows)) return false;
    const chats = getChats();
    r.data.rows.forEach((row) => {
      const email = String(row.Buyer_Email || "").toLowerCase(); if (!email) return;
      const sender = String(row.Sender || ""), ts = tsOf(row.Waktu), text = String(row.Pesan || "");
      if (!chats[email]) chats[email] = { buyerEmail: email, buyerName: row.Buyer_Name || email, messages: [] };
      if (chats[email].messages.some((m) => m.ts === ts && m.sender === sender && (m.text === text || m.summary === text))) return;
      chats[email].messages.push({ ts, sender, name: row.Sender_Name || sender, text, ...(sender === "bot" ? { summary: text, kind: "results-remote" } : {}) });
      changed = true;
    });
    if (changed) {
      Object.values(chats).forEach((t) => t.messages.sort((a, b) => a.ts - b.ts));
      saveChats(chats); refreshChatViews();
    }
    return changed;
  } finally { isPullingChats = false; }
}

function startPolling(reset = false) {
  stopPolling();
  if (backendState !== "online" || !getSession()) return;
  if (reset) pollDelayMs = POLL_BASE_MS;
  const loop = async () => {
    const hasNew = await pullChats();
    pollDelayMs = hasNew ? POLL_BASE_MS : Math.min(POLL_MAX_MS, Math.round(pollDelayMs * 1.25));
    if (backendState === "online" && getSession()) {
      pollTimer = setTimeout(loop, pollDelayMs);
    }
  };
  pollTimer = setTimeout(loop, pollDelayMs);
}
function stopPolling() { if (pollTimer) clearTimeout(pollTimer); pollTimer = null; }

function refreshChatViews() {
  const u = getSession(); if (!u) return;
  if (u.role === "buyer") { if (!cw.classList.contains("hidden")) renderChatActive(); updateFabBadge(); }
  if (u.role === "owner") { if (!$("ownerSection").classList.contains("hidden")) renderOwnerPanel(); updateOwnerKpis(); }
}

document.querySelectorAll(".owner-tab").forEach((tabBtn) => {
  tabBtn.addEventListener("click", () => {
    document.querySelectorAll(".owner-tab").forEach((b) => b.classList.remove("active")); tabBtn.classList.add("active");
    document.querySelectorAll(".owner-pane").forEach((p) => p.classList.add("hidden"));
    $(tabBtn.dataset.otab)?.classList.remove("hidden");
    if (tabBtn.dataset.otab === "ownerTabStock") renderOwnerStock();
    if (tabBtn.dataset.otab === "ownerTabN8n") renderOwnerN8nTab();
  });
});

async function syncCatalogToSheets(sheetAction, product, oldNama = "") {
  const msg = $("ownerStockSyncMsg");
  const show = (type, text) => { if (msg) { msg.className = `form-msg ${type}`; msg.textContent = text; } };
  if (!isOwnerLoggedIn()) { show("err", "Sesi pemilik tidak valid. Silakan masuk ulang."); return { saved: false }; }
  if (backendState !== "online") { show("err", "Peladen n8n sedang luring. Tidak dapat menyimpan perubahan ke Google Sheets."); return { saved: false }; }
  show("", "Menyimpan perubahan ke Google Sheets...");
  const result = await callN8n(sheetAction, { ...authPayload(), product, oldNama, nama: product?.nama || oldNama }, 15000);
  if (!result || result.data?.status !== "ok") {
    const errText = result?.data?.message || "Gagal menyimpan perubahan.";
    show("err", errText); showToast(errText, "err");
    return { saved: false };
  }
  const refresh = await callN8n("get_catalog", {}, 15000);
  if (Array.isArray(refresh?.data?.products)) {
    bumpCatalog(refresh.data.products);
    renderOwnerStock(); renderFeatured(); renderAllProducts();
  }
  show("ok", result.data.message || "Tersimpan ke Google Sheets.");
  showToast(result.data.message || "Katalog diperbarui!", "ok");
  return { saved: true };
}

function resetProdFormMode() {
  $("opEditIndex").value = "-1";
  $("ownerProdFormTitle").textContent = "Tambah Unit Baru";
  $("btnSubmitProdForm").textContent = "Simpan Unit ke Katalog";
  $("btnCancelEditProd").classList.add("hidden");
  $("ownerAddProdForm").reset();
}
$("btnCancelEditProd")?.addEventListener("click", resetProdFormMode);
$("btnRefreshCatalog")?.addEventListener("click", async () => {
  const ok = await probeBackend();
  showToast(ok ? `Katalog disegarkan (${CATALOG.length} unit).` : "Gagal menghubungi n8n.", ok ? "ok" : "err");
});

function renderOwnerStock() {
  if ($("ownerStockCount")) $("ownerStockCount").textContent = CATALOG.length;
  updateOwnerKpis();
  const tbody = $("ownerStockTbody"); if (!tbody) return;
  tbody.innerHTML = CATALOG.map((p, idx) => {
    const ready = isProductReady(p);
    const hasFoto = Boolean(p.foto || p.foto_url || p.Foto_URL);
    return `
      <tr>
        <td>
          <strong>${esc(p.nama)}</strong>
          ${hasFoto ? `<br><small class="stock-foto-ok">✓ Foto Drive aktif</small>` : ""}
          <br><small class="muted">${esc(p.spek)}</small>
        </td>
        <td><span class="badge static">${esc(formatPlatformLabel(getProductPlatform(p)))}</span></td>
        <td class="num"><strong>${rupiah(p.harga)}</strong></td>
        <td>
          <div class="saw-pills">
            <span class="saw-pill">C2:<b>${p.c2}</b></span>
            <span class="saw-pill">C3:<b>${p.c3}</b></span>
            <span class="saw-pill">C4:<b>${p.c4}</b></span>
            <span class="saw-pill">C5:<b>${p.c5}</b></span>
          </div>
        </td>
        <td><button type="button" class="status-toggle ${ready ? "ready" : "sold"}" data-toggle-idx="${idx}">${ready ? "Tersedia" : esc(p.status)}</button></td>
        <td>
          <div class="action-btns">
            <button type="button" class="btn-edit-prod" data-edit-idx="${idx}">Ubah</button>
            <button type="button" class="btn-del-prod" data-del-idx="${idx}">Hapus</button>
          </div>
        </td>
      </tr>`;
  }).join("");
}

$("ownerAddProdForm")?.addEventListener("submit", async (e) => {
  e.preventDefault(); if (!isOwnerLoggedIn()) return;
  const editIdx = Number($("opEditIndex").value), existing = editIdx >= 0 ? CATALOG[editIdx] : null;
  const item = {
    nama: $("opNama").value.trim(),
    kategori: $("opKategori").value,
    harga: Number($("opHarga").value),
    spek: $("opSpek").value.trim(),
    deskripsi: $("opDeskripsi").value.trim() || $("opSpek").value.trim(),
    foto: $("opFotoUrl").value.trim(),
    c2: Number($("opC2").value),
    c3: Number($("opC3").value),
    c4: Number($("opC4").value),
    c5: Number($("opC5").value),
    status: existing ? existing.status : "Ready"
  };
  const btn = $("btnSubmitProdForm"); btn.disabled = true;
  try {
    const r = await syncCatalogToSheets(existing ? "update_product" : "add_product", item, existing ? existing.nama : "");
    if (r.saved) resetProdFormMode();
  } finally { btn.disabled = false; }
});

$("ownerStockTbody")?.addEventListener("click", async (e) => {
  const ed = e.target.closest("[data-edit-idx]");
  if (ed) {
    const idx = Number(ed.dataset.editIdx), p = CATALOG[idx]; if (!p) return;
    $("opEditIndex").value = String(idx);
    $("ownerProdFormTitle").textContent = "Ubah Unit: " + p.nama;
    $("btnSubmitProdForm").textContent = "Simpan Perubahan";
    $("btnCancelEditProd").classList.remove("hidden");
    $("opNama").value = p.nama; $("opKategori").value = getProductPlatform(p);
    $("opHarga").value = p.harga; $("opSpek").value = p.spek;
    $("opDeskripsi").value = p.deskripsi || p.spek;
    $("opFotoUrl").value = p.foto || p.foto_url || p.Foto_URL || "";
    $("opC2").value = p.c2; $("opC3").value = p.c3; $("opC4").value = p.c4; $("opC5").value = p.c5;
    $("ownerAddProdForm").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
    return;
  }
  const tog = e.target.closest("[data-toggle-idx]");
  if (tog) {
    const p = CATALOG[Number(tog.dataset.toggleIdx)];
    if (p) await syncCatalogToSheets("update_product", { ...p, status: isProductReady(p) ? "Terjual" : "Ready" }, p.nama);
    return;
  }
  const del = e.target.closest("[data-del-idx]");
  if (del) {
    const p = CATALOG[Number(del.dataset.delIdx)];
    if (p && confirm(`Yakin ingin menghapus "${p.nama}" dari katalog Google Sheets?`)) {
      await syncCatalogToSheets("delete_product", p, p.nama);
    }
  }
});

$("btnExportCatalogCsv")?.addEventListener("click", () => {
  const header = "Nama_Perangkat,Kategori,Harga,Spesifikasi_Singkat,Deskripsi_Lengkap,Foto_URL,C2,C3,C4,C5,Status";
  const rows = CATALOG.map((p) => [
    csvSafeCell(p.nama),
    csvSafeCell(getProductPlatform(p)),
    Number(p.harga || 0),
    csvSafeCell(p.spek),
    csvSafeCell(p.deskripsi || p.spek),
    csvSafeCell(p.foto || p.foto_url || p.Foto_URL || ""),
    p.c2, p.c3, p.c4, p.c5,
    csvSafeCell(p.status)
  ].join(","));
  const url = URL.createObjectURL(new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a"); a.href = url; a.download = "Katalog_88Sphone_GoogleSheets.csv"; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

function renderOwnerN8nTab() {
  if (!isOwnerLoggedIn()) return;
  if ($("ownerN8nUrl")) $("ownerN8nUrl").value = N8N_URL;
  if ($("chkShowScoresBuyer")) $("chkShowScoresBuyer").checked = Boolean(store.get(KEY_SHOW_SCORES, false));
  const log = store.get(KEY_LOG, []);
  const avg = (m) => {
    const a = log.filter((x) => x.mode === m);
    return a.length ? `${(a.reduce((s, x) => s + x.ms, 0) / a.length).toFixed(2)} ms (${a.length}x)` : "belum ada data";
  };
  if ($("ownerLogSummary")) {
    $("ownerLogSummary").innerHTML =
      `<div>• Total pengujian: <strong>${log.length} kali</strong></div>` +
      `<div>• Rata-rata n8n (panggilan langsung): <strong>${avg("n8n")}</strong></div>` +
      `<div>• Rata-rata n8n (cache memori): <strong>${avg("n8n-cache")}</strong></div>` +
      `<div>• Rata-rata Cadangan Lokal: <strong>${avg("lokal")}</strong></div>`;
  }
}

$("ownerN8nInlineForm")?.addEventListener("submit", async (e) => {
  e.preventDefault(); if (!isOwnerLoggedIn()) return;
  const url = $("ownerN8nUrl").value.trim(), msg = $("ownerN8nMsg");
  if (!url || !/^https?:\/\//i.test(url)) { msg.className = "form-msg err"; msg.textContent = "URL webhook tidak valid."; return; }
  const prevUrl = N8N_URL;
  N8N_URL = url; msg.className = "form-msg"; msg.textContent = "Menguji koneksi...";
  const r = await callN8n("get_catalog", {}, 15000);
  if (r?.data && Array.isArray(r.data.products)) {
    store.setRaw(KEY_N8N, url); msg.className = "form-msg ok";
    msg.textContent = `Terhubung! ${r.data.products.length} produk dibaca (${Math.round(r.ms)} ms).`;
    await probeBackend(); renderOwnerN8nTab(); startPolling(true);
  } else {
    N8N_URL = prevUrl;
    msg.className = "form-msg err"; msg.textContent = "Gagal terhubung ke URL tersebut.";
  }
});

$("ownerExportLogCsv")?.addEventListener("click", () => {
  const log = store.get(KEY_LOG, []);
  if (!log.length) return showToast("Belum ada catatan pengukuran untuk diunduh.", "warn");
  const csv = "waktu,mode,cache_hit,jenis_perangkat,anggaran,profil,ms,kandidat\n" +
    log.map((x) => [x.waktu, x.mode, Boolean(x.cache_hit), x.platform || "all", x.anggaran, x.profil, x.ms, x.kandidat].join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a"); a.href = url; a.download = "waktu-respons-88sphone.csv"; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$("ownerClearLogBtn")?.addEventListener("click", () => { store.del(KEY_LOG); renderOwnerN8nTab(); showToast("Catatan pengukuran dibersihkan.", "ok"); });
$("chkShowScoresBuyer")?.addEventListener("change", (e) => { store.set(KEY_SHOW_SCORES, e.target.checked); renderFeatured(); renderAllProducts(); });

// =========================================================================
// 8. TESTIMONI — GALERI DARI GOOGLE APPS SCRIPT
// =========================================================================
const TESTI_APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzg2in0ou1XkZcx6yAuLfeAdJ1m-97u-Sv4RYUis5pkwAIhrE5OvfYra3OseG4cJ5Kk/exec";
let TESTI_ITEMS = [], lbIndex = 0, isLoadingTesti = false, testiLoadedOnce = false;

function isSafeHttpsUrl(raw) {
  try { return new URL(String(raw || "").trim()).protocol === "https:"; } catch { return false; }
}

function openLightbox(idx) {
  if (!TESTI_ITEMS.length) return;
  $("lbPrev")?.classList.remove("hidden");
  $("lbNext")?.classList.remove("hidden");
  lbIndex = (idx + TESTI_ITEMS.length) % TESTI_ITEMS.length;
  $("lbImage").src = TESTI_ITEMS[lbIndex].photo;
  $("lbCaption").textContent = `Dokumentasi transaksi #${lbIndex + 1} dari ${TESTI_ITEMS.length}`;
  $("testiLightbox")?.classList.remove("hidden");
  syncBodyScrollLock();
}
const closeLightbox = () => {
  $("testiLightbox")?.classList.add("hidden");
  syncBodyScrollLock();
};
$("lbClose")?.addEventListener("click", closeLightbox);
$("lbPrev")?.addEventListener("click", () => openLightbox(lbIndex - 1));
$("lbNext")?.addEventListener("click", () => openLightbox(lbIndex + 1));
$("testiLightbox")?.addEventListener("click", (e) => { if (e.target.id === "testiLightbox") closeLightbox(); });

// Penanganan keyboard terpusat (lightbox prioritas di atas modal)
document.addEventListener("keydown", (e) => {
  const lb = $("testiLightbox");
  const lbOpen = Boolean(lb && !lb.classList.contains("hidden"));
  if (lbOpen) {
    if (e.key === "Escape") { closeLightbox(); return; }
    if (e.key === "ArrowLeft" && !$("lbPrev")?.classList.contains("hidden")) openLightbox(lbIndex - 1);
    if (e.key === "ArrowRight" && !$("lbNext")?.classList.contains("hidden")) openLightbox(lbIndex + 1);
    return;
  }
  if (e.key !== "Escape") return;
  const openModals = document.querySelectorAll(".modal-backdrop:not(.hidden)");
  if (openModals.length) {
    openModals.forEach((m) => m.classList.add("hidden"));
    syncBodyScrollLock();
    return;
  }
  if (cw?.classList.contains("is-max")) setMax(false);
});

async function loadTestimoniFromAppsScript(force = false) {
  if (isLoadingTesti || (!force && testiLoadedOnce)) return testiLoadedOnce;
  isLoadingTesti = true;
  renderTestimoni();
  let ok = false;
  try {
    const res = await fetch(TESTI_APPS_SCRIPT_URL);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (data && Array.isArray(data.testimoni)) {
      TESTI_ITEMS = data.testimoni
        .filter((t) => isSafeHttpsUrl(t?.photo))
        .map((t) => ({ id: t.id || "", photo: String(t.photo).trim() }));
      testiLoadedOnce = true;
      ok = true;
    }
  } catch (err) {
    console.warn("Gagal memuat testimoni:", err);
  } finally {
    isLoadingTesti = false;
    renderTestimoni();
  }
  return ok;
}

$("ownerTestiFolderForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!isOwnerLoggedIn()) return;
  const msg = $("ownerTestiFolderMsg");
  msg.className = "form-msg"; msg.textContent = "Menyegarkan foto testimoni dari Google Drive...";
  const ok = await loadTestimoniFromAppsScript(true);
  if (ok) {
    msg.className = "form-msg ok"; msg.textContent = `Berhasil! ${TESTI_ITEMS.length} foto testimoni dimuat.`;
    showToast(`Galeri testimoni diperbarui (${TESTI_ITEMS.length} foto).`, "ok");
  } else {
    msg.className = "form-msg err"; msg.textContent = "Gagal memuat foto testimoni. Periksa koneksi atau Apps Script.";
    showToast("Gagal menyegarkan galeri testimoni.", "err");
  }
});

const renderTestiCard = (t, i) => `
  <button type="button" class="testi-card" data-testi-idx="${i}" aria-label="Lihat foto transaksi ${i + 1}">
    <img src="${esc(t.photo)}" alt="Bukti transaksi 88Sphone ${i + 1}" loading="lazy" referrerpolicy="no-referrer" />
    <div class="testi-card-overlay">
      <span>Transaksi #${i + 1}</span>
      <span class="testi-zoom-chip">Perbesar</span>
    </div>
  </button>`;

function renderTestimoni() {
  const gallery = $("testiGalleryGrid"), counter = $("testiTotalCount"), homeGrid = $("homeTestiGrid");
  if (isLoadingTesti && !TESTI_ITEMS.length) {
    const skel = Array.from({ length: 4 }).map(() => `<div class="skeleton skel-testi" aria-hidden="true"></div>`).join("");
    if (gallery) gallery.innerHTML = skel;
    if (homeGrid) homeGrid.innerHTML = skel;
    return;
  }
  if (!TESTI_ITEMS.length) {
    const html = `<div class="empty-state-box"><strong>Belum ada foto testimoni</strong><p>Dokumentasi transaksi sedang disinkronkan. Lihat ulasan terbaru kami di Instagram @88sphone.</p></div>`;
    if (gallery) gallery.innerHTML = html;
    if (counter) counter.innerHTML = `Total <strong>0</strong> transaksi`;
    if (homeGrid) homeGrid.innerHTML = html;
    return;
  }
  if (gallery) {
    gallery.innerHTML = TESTI_ITEMS.map(renderTestiCard).join("");
    gallery.onclick = (e) => { const c = e.target.closest("[data-testi-idx]"); if (c) openLightbox(Number(c.dataset.testiIdx)); };
  }
  if (counter) counter.innerHTML = `Total <strong>${TESTI_ITEMS.length}</strong> transaksi terdokumentasi`;
  if (homeGrid) {
    homeGrid.innerHTML = TESTI_ITEMS.slice(0, 4).map(renderTestiCard).join("");
    homeGrid.onclick = (e) => { const c = e.target.closest("[data-testi-idx]"); if (c) openLightbox(Number(c.dataset.testiIdx)); };
  }
}

// =========================================================================
// 9. PRATINJAU OBROLAN DI BERANDA
// =========================================================================
async function playDemo() {
  const feed = $("demoFeed"); if (!feed) return;
  const bot = (html) => `<div class="msg bot"><div class="bubble">${html}</div></div>`;
  const me = (t) => `<div class="msg me"><div class="bubble">${t}</div></div>`;
  const chipsHTML = (a, pick) => `<div class="choices">${a.map((x) => `<span class="choice ${x === pick ? "chosen" : ""}"><strong>${x}</strong></span>`).join("")}</div>`;
  const steps = [
    bot(`Halo! <strong>Kamu mencari perangkat apa?</strong>${chipsHTML(["iOS (iPhone)", "Android", "Tablet / iPad"], "Android")}`),
    me("Saya mencari Android"),
    bot(`<strong>Berapa anggaranmu?</strong>${chipsHTML(["Rp 2,0 – 3,5 juta", "Rp 3,5 – 4,5 juta", "Rp 4,5 – 6,0 juta"], "Rp 3,5 – 4,5 juta")}`),
    me("Anggaran saya Rp 3,5 – 4,5 juta"),
    bot(`Ini <strong>Pilihan Terbaik #1 Android</strong> untukmu.<div class="rec top1"><div class="rec-head"><div><span class="rank">Terbaik #1</span><div class="rec-name">Redmi Note 13 Pro 5G</div></div><div class="rec-price">Rp 4.199.000</div></div><div class="rec-spec">Android · Kamera 200MP OIS, AMOLED 120Hz</div></div>`)
  ];
  if (reduceMotion) { feed.innerHTML = steps.join(""); return; }
  for (const d of [450, 1100, 950, 1100, 1200]) {
    await sleep(d);
    if (feed.children.length < steps.length) {
      feed.insertAdjacentHTML("beforeend", steps[feed.children.length]);
      feed.scrollTop = feed.scrollHeight;
    }
  }
}

// =========================================================================
// 10. SINKRONISASI ANTARMUKA & MULAI
// =========================================================================
function refreshUI(openChatNow = false) {
  const u = getSession();
  const heroBtn = $("heroStartChatBtn");
  renderTestimoni();
  if (!u) {
    $("navUserBadge")?.classList.add("hidden");
    $("btnLogout")?.classList.add("hidden");
    $("navOwnerBtn")?.classList.add("hidden");
    $("navHowBtn")?.classList.add("hidden");
    $("btnOpenAuth")?.classList.remove("hidden");
    cw?.classList.add("hidden");
    fab?.classList.remove("hidden");
    setMax(false);
    if (heroBtn) heroBtn.querySelector("span").textContent = "Coba Asisten Gratis";
    stopPolling();
    updateFabBadge();
    syncBodyScrollLock();
    return;
  }
  $("navUserBadge").classList.remove("hidden");
  $("navUserBadge").textContent = `${u.name} · ${u.role === "owner" ? "Pemilik" : "Pembeli"}`;
  $("btnOpenAuth").classList.add("hidden");
  $("btnLogout").classList.remove("hidden");
  if (backendState === "online") startPolling(true);
  if (u.role === "owner") {
    $("navOwnerBtn").classList.remove("hidden");
    $("navHowBtn")?.classList.remove("hidden");
    cw?.classList.add("hidden");
    fab?.classList.add("hidden");
    setMax(false);
    if (heroBtn) heroBtn.querySelector("span").textContent = "Buka Dasbor Pemilik";
    switchSection("ownerSection");
    updateOwnerKpis();
    pullChats();
  } else {
    $("navOwnerBtn").classList.add("hidden");
    $("navHowBtn")?.classList.add("hidden");
    if (heroBtn) heroBtn.querySelector("span").textContent = "Buka Asisten";
    if (openChatNow) openChat();
    else if (cw?.classList.contains("hidden")) fab?.classList.remove("hidden");
    updateFabBadge();
    pullChats();
  }
  syncBodyScrollLock();
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden && backendState === "online" && getSession()) {
    resetPollBackoff();
    pullChats();
    startPolling(true);
  }
});

(async function boot() {
  const cached = store.get(KEY_CATALOG, []);
  if (Array.isArray(cached) && cached.length) CATALOG = cached;
  renderBackendBadge();
  if ($("currentYear")) $("currentYear").textContent = String(new Date().getFullYear());
  renderFeatured(); renderAllProducts(); renderTestimoni(); renderHow();
  refreshUI();
  playDemo();
  await probeBackend();
  if (backendState === "online" && getSession()) startPolling(true);
})();
