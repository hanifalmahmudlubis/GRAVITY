# PRD: GRAVITY

## Ringkasan

GRAVITY adalah landing page satu halaman yang terasa seperti laboratorium fisika. Pengunjung tidak membaca tentang gravitasi, tumbukan, dan magnet; mereka memegangnya. Setiap benda di layar bisa ditarik, dilempar, dan diubah gayanya.

## Untuk siapa

- Pengunjung umum yang penasaran dan datang dari tautan. Harus paham cara main dalam 5 detik tanpa petunjuk.
- Pelajar dan guru yang ingin memperlihatkan satu konsep dengan cepat.

## Tujuan

1. Dalam 5 detik pertama, pengunjung sudah memegang satu benda.
2. Setiap percobaan memperlihatkan satu hukum fisika lewat angka atau jejak yang benar, bukan sekadar animasi.
3. Berjalan mulus di laptop biasa dan ponsel.

## Bukan tujuan

- Bukan simulator untuk riset. Penyederhanaan ditulis terbuka di halaman.
- Tidak ada akun, backend, pelacakan, atau penyimpanan data.
- Tidak ada testimoni, statistik, atau klaim karangan.

## Yang membuat ini gagal walau secara teknis jalan

- Benda terasa seperti kartu UI yang digeser, bukan benda bermassa.
- Pengunjung ponsel terjebak dan tidak bisa menggulir halaman.
- Angka di layar tidak sesuai dengan yang terjadi.

## Kebutuhan

| ID | Kebutuhan | Diterima bila |
|----|-----------|---------------|
| F1 | Tujuh huruf GRAVITY adalah benda padat | Kata terbaca dulu, lalu huruf jatuh dan bertumpuk |
| F2 | Tarik dan lempar | Benda mengikuti kursor lewat pegas; dilepas saat bergerak, benda terlempar |
| F3 | Kursor sebagai gaya | Mode Pegang, Tarik, Tolak, Pusar, dengan kekuatan yang bisa diatur |
| F4 | Ubah gravitasi | Besar 0 sampai 25 m/s², arah 360°, pilihan Nol, Bulan, Mars, Bumi, Jupiter |
| F5 | Tumbukan | Dua kereta di rel udara; massa dan kelentingan bisa diubah; momentum dan energi sebelum/sesudah tampil |
| F6 | Magnetisme | Magnet batang saling tarik/tolak dan berputar; serbuk besi mengikuti medan; kutub bisa dibalik |
| F7 | Orbit | Tarik lalu lepas untuk meluncurkan satelit; lintasan dan nasibnya diprediksi sebelum dilepas |
| F8 | Jeda | Satu tombol menghentikan seluruh gerak |

## Kebutuhan mutu

- Teks minimal kontras 4,5:1; target sentuh minimal 44 px; fokus keyboard terlihat.
- Setiap aksi seret punya padanan tombol atau keyboard (WCAG 2.5.7).
- `prefers-reduced-motion`: tidak ada gerak yang mulai sendiri.
- Simulasi berhenti saat tidak terlihat di layar.
- Tanpa gulir horizontal di lebar 375, 768, 1024, dan 1440 px.
