# Arsitektur

Halaman statis: Vite, TypeScript, Canvas 2D, Matter.js.

```
index.html            isi halaman dan kendali
src/main.ts           menyalakan keempat meja dan tombol jeda
src/styles.css        token dan tata letak
src/core/             loop, kanvas, penunjuk, dunia Matter bersama
src/physics/          fungsi murni, tanpa DOM, diuji
src/labs/             satu berkas per meja: keadaan, gambar, kendali
src/ui/               piringan arah gravitasi dan pengikat slider
tests/                Vitest untuk src/physics dan src/core
```

## Aturan

1. `physics/` tidak mengimpor `labs/`, `ui/`, atau DOM.
2. Tiap meja memanggil `runLoop(el, step, draw)`. Loop hanya menggambar saat meja terlihat, dan hanya melangkah saat tidak dijeda.
3. Semua langkah memakai `DT = 1/120`. Setelah tab lama tak aktif, waktu yang tertinggal dibuang.
4. Meja tidak saling mengenal.

## Aliran satu bingkai

`requestAnimationFrame` → `loop` menghitung jumlah langkah → `step(DT)` menerapkan gaya lalu integrasi → `draw()` menggambar keadaan terakhir.

## Penunjuk

`attachPointer` menyatukan mouse, pena, dan sentuhan. Kanvas memakai `touch-action: pan-y`; `touchstart` hanya dicegah bila `hit()` mengatakan ada benda di bawah jari.
