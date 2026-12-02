// Konfigurasi Supabase Anda (Ganti dengan URL & Anon Key project Supabase Anda)
const SUPABASE_URL = "https://PROJECT_ID_ANDA.supabase.co";
const SUPABASE_ANON_KEY = "ANON_KEY_ANDA";

// Buat Session ID unik per sesi belajar tanpa login
function getSessionId() {
    let sid = sessionStorage.getItem('pai_session_id');
    if (!sid) {
        sid = 'sess_' + Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
        sessionStorage.setItem('pai_session_id', sid);
    }
    return sid;
}

// Deteksi Perangkat (IFP Layar Besar vs Handphone Android)
function detectDevice() {
    return window.innerWidth >= 992 ? 'ifp_desktop' : 'mobile_android';
}

// Kirim event ke Supabase (Fire-and-forget agar tidak menghambat UI)
async function sendAnalytics(eventType, itemId = null, kelas = null) {
    // Pengaman jika URL Supabase belum diisi saat tahap pengembangan lokal
    if (SUPABASE_URL.includes("PROJECT_ID_ANDA")) {
        console.debug(`[Tracker Simulasi] ${eventType} | Halaman: ${window.location.pathname} | Item: ${itemId} | Kelas: ${kelas}`);
        return;
    }

    const payload = {
        event_type: eventType,
        page_path: window.location.pathname.split('/').pop() || 'index.html',
        item_id: itemId,
        kelas: kelas,
        device_type: detectDevice(),
        session_id: getSessionId()
    };

    try {
        fetch(`${SUPABASE_URL}/rest/v1/analytics_events`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
                'Prefer': 'return=minimal'
            },
            body: JSON.stringify(payload),
            keepalive: true
        });
    } catch (e) {
        // Abaikan error jaringan agar tidak mengganggu pengalaman belajar
    }
}

// Otomatis catat page_view saat halaman dibuka
document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const kelasParam = params.get('kelas') ? parseInt(params.get('kelas')) : null;
    sendAnalytics('page_view', null, kelasParam);
});

// Fungsi yang dipanggil saat tombol konten diklik (dengan anti-spam 2 detik)
const recentClicks = new Set();
function trackClick(itemId, kelas) {
    const key = `${itemId}_${kelas}`;
    if (recentClicks.has(key)) return;
    recentClicks.add(key);
    setTimeout(() => recentClicks.delete(key), 2000);

    sendAnalytics('click_item', itemId, kelas);
}