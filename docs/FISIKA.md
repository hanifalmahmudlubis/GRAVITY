# Model fisika

Skala: 100 px = 1 meter. Langkah waktu tetap 1/120 detik. Arah y positif ke bawah.

## Gravitasi (`src/physics/gravity.ts`)

Percepatan seragam `a = g (sin θ, cos θ)`, θ = 0 ke bawah dan 90 ke kanan. Massa tidak berpengaruh pada laju jatuh.

| Tempat | g (m/s²) |
|---|---|
| Nol | 0 |
| Bulan | 1,62 |
| Mars | 3,72 |
| Bumi | 9,81 |
| Jupiter | 24,79 |

## Pegangan (`src/physics/spring.ts`)

Kursor terhubung ke titik yang dipegang oleh pegas teredam: `F = m(ω²Δx − 2ζωv)`. Gaya bekerja di titik pegang, jadi benda ikut berputar. Percepatan dibatasi supaya benda tidak menembus dinding. Angka newton di panah kuning adalah gaya ini.

## Gaya kursor (`src/physics/cursor.ts`)

Dalam radius R, percepatan `a = A (1 − d/R)²` menuju kursor (Tarik), menjauh (Tolak), atau tegak lurus (Pusar). Di luar R nilainya nol.

## Magnet (`src/physics/magnet.ts`)

Tiap magnet batang adalah dua kutub titik.

- Medan: `B = Σ q r / (r² + s²)^(3/2)`
- Kutub ke kutub: `F = k q₁q₂ / (r² + s²)`, senama menolak, berlainan menarik
- Kutub ke besi: selalu menarik, `F = k|q| / (r² + s²)`

`s` adalah pelunak agar gaya tidak tak hingga saat bersentuhan. Gaya juga diberi batas atas.

## Tumbukan (`src/physics/track.ts`)

Satu dimensi, tanpa gesekan. Dengan kelentingan e:

```
v₁' = (m₁v₁ + m₂v₂ − m₂e(v₁ − v₂)) / (m₁ + m₂)
v₂' = (m₁v₁ + m₂v₂ + m₁e(v₁ − v₂)) / (m₁ + m₂)
```

Momentum total selalu kekal. Energi kinetik kekal hanya bila e = 1. Ujung rel memantul sempurna; angka sebelum/sesudah dicatat hanya saat kereta bertemu kereta.

## Orbit (`src/physics/orbit.ts`)

`a = −GM r / r³`, diintegrasikan dengan leapfrog agar energi tidak hanyut. Nasib satelit ditentukan dari besaran kekal, bukan ditebak:

- energi ≥ 0: **Lepas**
- jarak terdekat ≤ jari-jari bintang: **Jatuh**
- selain itu: **Orbit**

## Yang disederhanakan

- Tidak ada hambatan udara yang berarti; ada redaman kecil agar tumpukan bisa diam.
- Satelit tidak saling tarik.
- Kuat magnet dan massa bintang memakai skala layar, bukan satuan SI.
- Besi tidak ikut mengubah medan.
