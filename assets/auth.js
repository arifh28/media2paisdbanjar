const SESSION_STORAGE_KEY = 'pai_banjar_guru_session';

// 1. Tangkap Auto-Login dari Android (WebViewActivity)
(function handleAndroidAutoLogin() {
    const params = new URLSearchParams(window.location.search);
    const tokenSesi = params.get('token_sesi');

    if (tokenSesi) {
        try {
            const binaryStr = atob(decodeURIComponent(tokenSesi));
            const bytes = Uint8Array.from(binaryStr, c => c.charCodeAt(0));
            const jsonStr = new TextDecoder('utf-8').decode(bytes);
            const androidUser = JSON.parse(jsonStr);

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

            params.delete('token_sesi');
            const cleanUrl = window.location.pathname + (params.toString() ? '?' + params.toString() : '');
            window.history.replaceState({}, document.title, cleanUrl);
        } catch (e) {
            console.error('Gagal memproses token sesi Android:', e);
        }
    }
})();

// 2. Cek Sesi Guru Aktif & Semester == 1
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

// 3. Fungsi Login & Logout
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

function logoutGuru() {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    window.location.reload();
}

// 4. Suntikkan Otomatis UI Header Login & Modal Login ke Seluruh Halaman
function initGlobalAuthUI() {
    const authArea = document.getElementById('authHeaderArea');
    const guru = getGuruSession();

    // Render tombol login atau profil guru di navbar
    if (authArea) {
        if (guru) {
            authArea.innerHTML = `
                <div class="dropdown">
                    <button class="btn btn-light border rounded-pill px-3 py-1.5 d-flex align-items-center gap-2 shadow-sm dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false" style="border-color: var(--emerald-soft) !important;">
                        <span class="badge bg-success rounded-circle p-1"><i class="ph-fill ph-crown text-warning"></i></span>
                        <span class="fw-bold text-dark small text-truncate" style="max-width: 145px;">${guru.nama_lengkap}</span>
                    </button>
                    <ul class="dropdown-menu dropdown-menu-end shadow-lg border-0 rounded-4 p-2 mt-2" style="min-width: 235px;">
                        <li class="px-3 py-2 border-bottom mb-1">
                            <div class="fw-bold text-dark small">${guru.nama_lengkap}</div>
                            <div class="text-muted" style="font-size: 0.75rem;">${guru.nama_sekolah || 'Guru PAI SD Kota Banjar'}</div>
                            <span class="badge bg-success-subtle text-success mt-1" style="font-size: 0.7rem;">
                                <i class="ph-fill ph-check-circle"></i> Akses Penuh Aktif
                            </span>
                        </li>
                        <li>
                            <button class="dropdown-item rounded-3 text-danger fw-semibold small d-flex align-items-center gap-2 py-2" onclick="logoutGuru()">
                                <i class="ph-bold ph-sign-out fs-5"></i> Keluar Akun
                            </button>
                        </li>
                    </ul>
                </div>
            `;
        } else {
            authArea.innerHTML = `
                <button type="button" class="btn btn-login-nav d-inline-flex align-items-center gap-2" data-bs-toggle="modal" data-bs-target="#modalLoginGuru">
                    <i class="ph-bold ph-sign-in fs-5"></i>
                    <span>Login Guru</span>
                </button>
            `;
        }
    }

    // Update badge status lisensi jika elemennya ada di halaman (seperti di index.html)
    const lisensiBadge = document.getElementById('statusLisensiBadge');
    if (lisensiBadge && guru) {
        lisensiBadge.innerHTML = `<i class="ph-fill ph-crown text-warning"></i> Lisensi Penuh Aktif`;
        lisensiBadge.classList.replace('bg-white', 'bg-success-subtle');
        lisensiBadge.classList.replace('text-dark', 'text-success');
    }

    // Render Modal Login jika belum ada di DOM
    if (!document.getElementById('modalLoginGuru')) {
        const modalHTML = `
        <div class="modal fade" id="modalLoginGuru" tabindex="-1" aria-labelledby="modalLoginGuruLabel" aria-hidden="true">
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content login-modal-content">
                    <div class="login-modal-header d-flex justify-content-between align-items-center">
                        <div class="d-flex align-items-center gap-3">
                            <div class="p-2 rounded-3 bg-white text-success fs-3 d-flex align-items-center justify-content-center">
                                <i class="ph-duotone ph-chalkboard-teacher"></i>
                            </div>
                            <div>
                                <h5 class="modal-title fw-bold mb-0" id="modalLoginGuruLabel">Login Akun Guru PAI</h5>
                                <small class="opacity-90">Gunakan akun Administrasi KKG PAI Kota Banjar</small>
                            </div>
                        </div>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Tutup"></button>
                    </div>
                    <div class="modal-body p-4">
                        <div id="loginAlertBox" class="alert alert-danger d-none rounded-3 small py-2 px-3 d-flex align-items-center gap-2" role="alert">
                            <i class="ph-fill ph-warning-circle fs-5 flex-shrink-0"></i>
                            <span id="loginAlertText">NIP atau Password salah.</span>
                        </div>
                        <form id="formLoginGuru">
                            <div class="mb-3">
                                <label for="inputUsername" class="form-label fw-semibold small text-dark">NIP / Username</label>
                                <div class="input-group">
                                    <span class="input-group-text bg-light border-end-0 text-muted"><i class="ph-duotone ph-identification-card fs-5"></i></span>
                                    <input type="text" class="form-control border-start-0 ps-1" id="inputUsername" placeholder="Masukkan NIP atau Username" required autocomplete="username">
                                </div>
                            </div>
                            <div class="mb-4">
                                <label for="inputPassword" class="form-label fw-semibold small text-dark">Kata Sandi</label>
                                <div class="input-group">
                                    <span class="input-group-text bg-light border-end-0 text-muted"><i class="ph-duotone ph-lock-key fs-5"></i></span>
                                    <input type="password" class="form-control border-start-0 border-end-0 ps-1" id="inputPassword" placeholder="Masukkan kata sandi" required autocomplete="current-password">
                                    <button class="btn btn-light border border-start-0 text-muted" type="button" id="togglePasswordBtn" title="Tampilkan/Sembunyikan Sandi">
                                        <i class="ph ph-eye fs-5" id="eyeIcon"></i>
                                    </button>
                                </div>
                            </div>
                            <button type="submit" id="btnSubmitLogin" class="btn btn-success w-100 py-2.5 rounded-3 fw-bold d-flex align-items-center justify-content-center gap-2 shadow-sm" style="background: linear-gradient(135deg, var(--emerald-primary), #047857); border:none;">
                                <i class="ph-bold ph-sign-in fs-5"></i>
                                <span id="btnLoginText">Masuk Sekarang</span>
                            </button>
                        </form>
                        <div class="mt-3 pt-3 border-top text-center">
                            <p class="small text-muted mb-0">
                                <i class="ph-fill ph-info text-warning"></i> Akses penuh terbuka otomatis bagi guru dengan status akun <strong>Aktif</strong> & <strong>Semester Berjalan</strong>.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', modalHTML);

        // Pasang event listener form & toggle password
        document.getElementById('formLoginGuru').addEventListener('submit', async function(e) {
            e.preventDefault();
            const alertBox = document.getElementById('loginAlertBox');
            const alertText = document.getElementById('loginAlertText');
            const btnSubmit = document.getElementById('btnSubmitLogin');
            const btnLoginText = document.getElementById('btnLoginText');

            alertBox.classList.add('d-none');
            const username = document.getElementById('inputUsername').value.trim();
            const password = document.getElementById('inputPassword').value.trim();
            if (!username || !password) return;

            btnSubmit.disabled = true;
            btnLoginText.textContent = 'Memverifikasi Akun...';
            try {
                const res = await loginGuru(username, password);
                if (res.status !== 'sukses') {
                    alertText.textContent = res.message || 'Gagal login. Periksa kembali NIP dan Kata Sandi Anda.';
                    alertBox.classList.remove('d-none');
                }
            } catch {
                alertText.textContent = 'Terjadi gangguan jaringan saat menghubungi server KKG.';
                alertBox.classList.remove('d-none');
            } finally {
                btnSubmit.disabled = false;
                btnLoginText.textContent = 'Masuk Sekarang';
            }
        });

        document.getElementById('togglePasswordBtn').addEventListener('click', function() {
            const pwdInput = document.getElementById('inputPassword');
            const eyeIcon = document.getElementById('eyeIcon');
            if (pwdInput.type === 'password') {
                pwdInput.type = 'text';
                eyeIcon.classList.replace('ph-eye', 'ph-eye-slash');
            } else {
                pwdInput.type = 'password';
                eyeIcon.classList.replace('ph-eye-slash', 'ph-eye');
            }
        });
    }
}

// Helper untuk membuka modal login dari tombol konten terkunci
function promptLoginGuru() {
    const modalEl = document.getElementById('modalLoginGuru');
    if (modalEl && typeof bootstrap !== 'undefined') {
        new bootstrap.Modal(modalEl).show();
    }
}

document.addEventListener('DOMContentLoaded', initGlobalAuthUI);