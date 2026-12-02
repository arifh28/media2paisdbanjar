export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ status: 'error', message: 'Method not allowed' });
    }

    const { username, password } = req.body;
    const formData = new URLSearchParams();
    formData.append('key', process.env.PHP_API_KEY); // Set di Dashboard Vercel
    formData.append('username', username);
    formData.append('password', password);

    try {
        const phpRes = await fetch('https://guru.administrasigpaisdkotabanjar.my.id/api/login_media', {
            method: 'POST',
            body: formData
        });
        const data = await phpRes.json();
        return res.status(200).json(data);
    } catch (error) {
        return res.status(500).json({ status: 'error', message: 'Gagal terhubung ke server autentikasi KKG.' });
    }
}