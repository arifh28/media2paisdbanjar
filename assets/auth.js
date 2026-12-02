const SESSION_STORAGE_KEY = 'pai_banjar_guru_session';

// 1. Tangkap Auto-Login dari Android (WebViewActivity)
(function handleAndroidAutoLogin() {
    const params = new URLSearchParams(window.location.search);
    const tokenSesi = params.get('token_sesi');

    if (tokenSesi) {
        try {
            // Decode Base64 UTF-8 dari Android
            const binaryStr = atob(decodeURIComponent(tokenSesi));
            const bytes = Uint8Array.from(binaryStr, c => c.charCodeAt(0));
            const jsonStr = new TextDecoder('utf-8').decode(bytes);
            const androidUser = JSON.parse(jsonStr);

            // Validasi syarat aktif == 1 dan semester == 1
            if (String(androidUser.aktif) === '1' && String(androidUser.semester) === '1') {
                const sessionData = {
                    nip: androidUser.Username,
                    nama_lengkap: androidUser.Nama_Lengkap,
                    nama_sekolah: androidUser['Nama Sekolah'],
                    aktif: 1,
                    semester: 1,
                    source: 'android_webview',
                    login_at: Date.now()
                };
                localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionData));
            }

            // Bersihkan parameter token_sesi dari URL browser
            params.delete('token_sesi');
            const cleanUrl = window.location.pathname + (params.toString() ? '?' + params.toString() : '');
            window.history.replaceState({}, document.title, cleanUrl);
        } catch (e) {
            console.error('Gagal memproses token sesi Android:', e);
        }
    }
})();

// 2. Cek apakah guru sudah login & memenuhi syarat (aktif=1 dan semester=1)
function getGuruSession() {
    try {
        const raw = localStorage.getItem(SESSION_STORAGE_KEY);
        if (!raw) return null;
        const user = JSON.parse(raw);
        if (Number(user.aktif) === 1 && Number(user.semester) === 1) {
            return user;
        }
        return null;
    } catch {
        return null;
    }
}

function isGuruPremium() {
    return getGuruSession() !== null;
}

// 3. Fungsi Login Manual (Dipanggil dari Modal Login di IFP / Browser)
async function loginGuru(username, password) {
    const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });
    const result = await response.json();

    if (result.status === 'sukses') {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(result.data));
        window.location.reload();
    }
    return result;
}

// 4. Fungsi Logout
function logoutGuru() {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    window.location.reload();
}