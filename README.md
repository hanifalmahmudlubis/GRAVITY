# GRAVITY

Landing page yang terasa seperti laboratorium fisika. Semua benda di layar bisa ditarik, dilempar, dan diubah gayanya.

![Huruf GRAVITY sebagai benda padat, satu huruf sedang dipegang dengan gaya 106 newton](docs/gravity.jpg)

## Empat meja percobaan

| Meja | Yang bisa dilakukan |
|---|---|
| Gravitasi | Lempar huruf, ubah besar dan arah gravitasi, jadikan kursor penarik, penolak, atau pusaran |
| Tumbukan | Adu dua kereta di rel udara, ubah massa dan kelentingan, bandingkan momentum dan energi |
| Magnet | Dekatkan dan balik magnet, lihat serbuk besi mengikuti medannya |
| Orbit | Luncurkan satelit seperti ketapel, dengan nasib yang diramal sebelum dilepas |

## Menjalankan

```bash
npm install
npm run dev
```

`npm test` menguji hukum fisikanya. `npm run build` menghasilkan situs statis di `dist/`.

## Keyboard

| Tempat | Tombol |
|---|---|
| Gravitasi | `N` pilih benda, panah mendorong, spasi menjatuhkan atau menyusun huruf |
| Tumbukan | Panah kiri/kanan untuk kereta kiri, tambah `Shift` untuk kereta kanan |
| Magnet | `N` pilih magnet, panah mendorong, `F` balik kutub, `R` putar |
| Orbit | Spasi meluncurkan satelit |

## Dokumen

- [Kebutuhan produk](docs/PRD.md)
- [Desain](docs/superpowers/specs/2026-12-23-gravity-design.md)
- [Sistem desain](design-system/gravity/MASTER.md)
- [Model fisika](docs/FISIKA.md)
- [Arsitektur](docs/ARSITEKTUR.md)
- [Rencana kerja](docs/superpowers/plans/2026-12-23-gravity.md)

Dibangun dengan TypeScript, Vite, Canvas 2D, dan Matter.js. Huruf: National Park.
