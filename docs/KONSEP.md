# Konsep After Hours · Apartemen 047

Catatan keputusan pemilik, supaya sesi berikutnya tidak menebak atau membongkar yang sudah disetujui.

## Inti

Apartemen kecil di Night City, malam, hujan. Pengunjung datang dari luar, masuk, duduk, dan menemukan portofolio di monitor. Kamarnya terasa dihuni: barang rakitan, bekas pakai, diperbaiki sendiri.

## Tetap berlaku

- Tanpa kayu, buku atau ponsel di kamar.
- Di luar tidak ada bangunan samping atau navbar.
- Bentuk, merek dan grafis asli buatan 047. Tidak ada aset gim.
- Acuan rasa: Night City dan Jesse's Ramen.
- Push ke `main` langsung tayang, jadi commit dan push menunggu izin pemilik.

## Keputusan 2026-12-31: material dan neon

Permintaan pemilik: model dan material jangan terlihat generik, semi realistis, LED Night City lebih kuat, dibuat di Blender, tetap ringan.

- Sofa dari bantal yang dijahit dan ditiup lewat simulasi kain di Blender. Satu dudukan ditambal kulit berwarna karat, selimut jatuh di lengan sofa, bantal KURO dari barang temuan kereta.
- Kursi kerja, kaki meja, saklar dan mesin arcade juga dibentuk di Blender. Semua kain dan kulit berbagi satu lembar gambar.
- Urutan warna cahaya: merah dan sian dari kota paling besar, magenta di dinding poster, ungu di sudut, kuning hanya aksen.
- Tabung memantul di lantai basah dan menerangi benda di dekatnya. Kota ikut terpantul.

## Keputusan 2026-12-31: saklar lampu

Pemilik ingin lampu bisa dimatikan untuk menikmati Night City. Saklar ada di dinding kiri dekat jendela; tombol L melakukan hal yang sama, dan menu Lighting punya tiga tingkat. Saat mati, lampu rumah dan bingkai jendela padam, kamar meredup, kota tampil lebih terang. Neon hias, TV dan monitor tetap menyala.

**Ditolak:** menghubungkan ke lampu sungguhan (ESP32). Itu salah paham; pemilik hanya bicara soal lampu di dalam situs.

## Keputusan 2026-12-31: mesin arcade

Mesin arcade di sisi kanan meja kerja, berisi permainan kecil **KURO RUN**: menyetir di jalan malam menuju menara KURO, hindari mobil dan palang, ambil sel energi. Tiga nyawa. Rekor disimpan di browser pengunjung dan muncul di papan menara KURO, jadi permainan mengubah pemandangan kota.

- Acuan aturan: Night Driver (Atari, 1976), jalan malam yang hanya terlihat dari patok di tepinya.
- Acuan penempatan: [kamar low poly dengan CRT yang bisa dimasuki](https://discourse.threejs.org/t/a-low-poly-room-where-you-fly-into-the-crt/92694) dan [infinite arcade](https://kody-w.github.io/learnwithkody/examples/infinite-arcade/).
- Tidak ada papan skor online: perlu layanan dan akun, belum diizinkan.

## Keputusan 2027-01-01: project baru

- Tebas, Palmlight (Six Signs) dan DOWN masuk daftar project atas permintaan pemilik. Ini membatalkan catatan lama yang mengeluarkan DOWN. Repo DOWN masih private, jadi kartunya tanpa tautan GitHub.
- Gambar project dan kedua halaman CV dimuat begitu ruangan siap, bukan saat diklik. Gambar DOWN berasal dari README-nya.
