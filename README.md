# Below Racing

Game balapan Three.js + Capacitor. Offline, tanpa server.

## Build APK di GitHub
1. Buat repo `below-racing` di GitHub, upload semua file ini (folder `.github` ikut).
2. Buka tab **Actions** > **Build APK** > **Run workflow** (atau otomatis saat push ke `main`).
3. Tunggu 5-10 menit.
4. Buka run yang selesai, download **below-racing.apk** di bagian Artifacts (unzip dulu).
5. Install di HP (izinkan "install dari sumber tidak dikenal").

Folder `android/` dibuat otomatis oleh workflow. Three.js di-bundle dari npm, jadi game jalan tanpa internet.

## Coba di browser
`npm install` lalu buka `www/index.html` lewat server lokal (misal `npx serve www`).

## Kontrol
Sentuh: tombol kiri/kanan, GAS, REM, NITRO. Keyboard: WASD / panah, Shift = nitro.

## Multiplayer
Menu > MULTIPLAYER. Satu pemain BUAT ROOM dan bagikan kode 5 huruf, yang lain GABUNG. Host menekan MULAI BALAP. Butuh internet (PeerJS, peer-to-peer), maksimal sekitar 4 pemain.
