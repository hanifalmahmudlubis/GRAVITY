# Desain GRAVITY

Status: ditulis dari brief pengguna. Pengguna meminta alur langsung "brainstorming, buat seluruh MD, baru kerjakan", sehingga keputusan bertanda (K) adalah pilihan saya dan boleh dikoreksi.

## Niat

Landing page yang terasa seperti laboratorium fisika. Objek punya gravitasi, tumbukan, magnetisme, dan bereaksi terhadap kursor. Pengunjung menarik, melempar, dan mengubah gaya. Kebutuhan lengkap ada di [PRD](../../PRD.md).

## Pendekatan yang dipertimbangkan

| Pendekatan | Untung | Rugi |
|---|---|---|
| Satu kanvas penuh di belakang semua konten | Dramatis, benda bisa jatuh antarbagian | Teks tertutup benda, gulir di ponsel terganggu, sulit menjelaskan satu konsep |
| **Beberapa meja percobaan, tiap meja satu kanvas (dipilih, K)** | Satu meja satu hukum, mudah diuji, yang tak terlihat bisa dihentikan | Benda tidak bisa pindah meja |
| Lab 3D dengan WebGL | Paling mewah | Berat di ponsel, menyeret di 3D membingungkan, angka sulit dibaca |

Mesin tumbukan (K): Matter.js untuk benda tegar bertumpuk. Gravitasi, magnet, gaya kursor, rel udara, dan orbit ditulis sendiri sebagai fungsi murni supaya bisa diuji terhadap rumus.

## Alur halaman

1. **Gravitasi** (hero). Kata GRAVITY tergantung utuh sekitar satu setengah detik, lalu gravitasi menyala dan huruf jatuh ke atas konsol. Konsol berisi mode kursor, gravitasi, dan benda tambahan. Tombol utama: "Jatuhkan huruf" / "Susun lagi".
2. **Tumbukan**. Rel udara dengan dua kereta. Di bawah rel, kertas perekam menggambar posisi terhadap waktu, sehingga tumbukan tampak sebagai garis yang patah.
3. **Magnet**. Meja dilihat dari atas, ditaburi serbuk besi yang selalu sejajar dengan medan.
4. **Orbit**. Bagian gelap. Tarik ke belakang, lihat lintasan dan nasibnya (Orbit, Jatuh, Lepas), lepaskan.
5. **Catatan lab**. Apa saja yang disederhanakan, ditulis jujur.

## Elemen yang diingat

Jejak stroboskop. Benda cepat meninggalkan bayangan setiap 50 ms, seperti foto fisika klasik dengan lampu kilat berulang. Jarak antarbayangan yang makin lebar adalah percepatan yang terlihat. Bukan hiasan: hilangkan gravitasi, dan jaraknya jadi sama.

## Batasan

- Statis, tanpa backend. TypeScript, Vite, Canvas 2D, tanpa kerangka UI (K).
- Teks berbahasa Indonesia; kutub magnet diberi label U dan S.
- Di ponsel, menyentuh area kosong tetap menggulir halaman; hanya sentuhan yang mengenai benda yang ditangkap.

## Diserahkan ke pembangun

Tetapan rasa (kekakuan pegas, redaman, kuat magnet) disetel sambil mencoba, asalkan hukum yang diuji di `tests/` tetap berlaku.
