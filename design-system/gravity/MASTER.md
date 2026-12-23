# Sistem desain GRAVITY

Sumber: UI UX Pro Max. Diambil: gaya *Tactile Digital* dan *Interactive Cursor Design*, serta aturan UX *Dragging Movements*, *Reduced Motion*, *Gesture Conflicts*. Tidak diambil: hasil utama otomatisnya (Brutalism, EB Garamond, biru institusional), karena itu bahasa situs universitas, bukan alat yang bisa dipegang.

## Acuan

Ruang kendali dan lab pertengahan abad ke-20: dinding hijau seafoam, bagian bawah dinding lebih gelap, panel dengan huruf ukiran mesin, dan warna yang punya tugas. Warna di sini juga punya tugas.

## Warna

| Token | Nilai | Tugas |
|---|---|---|
| `--wall` | `#B5D3C3` | Dinding, latar utama |
| `--paper` | `#E4EFE7` | Kertas perekam, meja magnet |
| `--dado` | `#1F4A3F` | Konsol dan bagian gelap |
| `--ink` | `#10302A` | Teks dan benda baja |
| `--north` | `#C8321F` | Hanya kutub utara |
| `--south` | `#1D4FA0` | Hanya kutub selatan |
| `--force` | `#F5BD1F` | Hanya gaya: vektor, kendali aktif, tindakan utama |

Merah dan biru tidak dipakai untuk status atau hiasan. Kuning berarti "di sini ada gaya".

## Huruf

National Park (variabel, dihosting sendiri), satu keluarga untuk semuanya. Bentuknya berasal dari papan yang diukir mata bor, dekat dengan huruf panel alat. Judul 700, isi 400, angka memakai `tabular-nums`.

Skala: 16, 18, 22, 32, 48, lalu `clamp()` untuk judul utama. Baris isi maksimal 60 karakter. Kalimat biasa, tanpa huruf kapital semua, tanpa label kecil di atas judul.

## Bentuk

- Kendali terasa seperti tombol alat: sisi bawah 3 px, turun saat ditekan.
- Sudut: 6 px untuk kendali, 0 untuk meja dan bagian halaman.
- Tanpa bayangan kabur, tanpa gradasi, tanpa kartu.
- Tata letak rata kiri. Meja percobaan selebar layar.

## Gerak

- Satu momen otomatis: huruf GRAVITY jatuh. Sisanya adalah jawaban atas tindakan pengunjung.
- Transisi kendali 120 ms.
- `prefers-reduced-motion`: huruf tetap tersusun, kereta diam, langit kosong sampai pengunjung bertindak.

## Daftar periksa

- [x] Kontras teks 4,5:1, grafik 3:1
- [x] Target sentuh 44 px
- [x] Fokus terlihat di dinding, kertas, dan bagian gelap
- [x] Semua seretan punya padanan tombol atau keyboard
- [x] Bebas gulir horizontal di 375, 768, 1024, 1440 px
- [x] Kuning hanya untuk gaya, kendali aktif, dan tindakan utama

## Bahan benda

| Token | Nilai | Benda |
|---|---|---|
| `--steel` | `#587069` | Bola baja, rel |
| `--wood` | `#B98A55` | Balok kayu |
| `--paper` | `#E4EFE7` | Bola karet |
