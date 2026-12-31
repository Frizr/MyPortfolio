# After Hours · 047

Jalankan `npm run dev` dari root repo dan buka `/after-hours/`. `npm run build` menjadikan apartemen ini halaman utama `/`; situs React lama di `src/` tidak ikut dibuild. Klik diorama untuk masuk. Gerakkan mouse untuk mengintip sisi ruangan, seret untuk memutar, gulir atau cubit untuk zoom. Panah, +/−, Enter dan Escape juga tersedia dari kanvas. P atau `/after-hours/#portfolio` membuka monitor. Back mengembalikan sudut sebelumnya. Mute di kanan atas membisukan radio dan hujan tanpa menjeda lagu. Saat WebGL gagal, halaman portofolio terbuka tanpa ruangan.

Monitor utama memuat profil, pengalaman, proyek, pendidikan, kontak, CV, pilihan bahasa dan pengaturan. Bahasa awal Inggris. Di Contact, bahasa CV bisa diatur terpisah. Klik halaman untuk memperbesar. Isi CV ada di `cv.cjs`, mengikuti format CV asli pemilik (satu halaman, tanpa nomor HP). Setelah mengubahnya, jalankan `node after-hours/cv.cjs` untuk membuat ulang dua PDF ATS dan gambar pratinjau; skrip berhenti bila fakta penting di CV dan situs tidak sama.

Tombol 1–5 memilih ruangan, sofa, posisi duduk, jendela dan mesin arcade. L atau saklar di dinding kiri mematikan lampu. Klik kursi, keyboard atau permukaan meja untuk duduk menghadap kedua monitor. Klik monitor utama untuk membuka profil. Papan di luar mengarah ke proyek, profil dan kontak. Klik kulkas atau tekan F untuk membuka dan menutup pintu. TV memutar klip bisu 5 detik (150 frame pada 30 fps) bergantian dari dua video pemilik. Setiap sumber punya lima titik awal di bagian tengah; angka dalam `tv-{a,b}-*.mp4` adalah detik sumber. Klik TV untuk melewati klip tanpa berpindah sudut. Radio meja, monitor vertikal dan tombol M membuka pemutar musik.

Posisi duduk mempertahankan dua monitor dalam satu perspektif. Portofolio bisa diklik dan digulir di monitor kiri, atau di bawah meja pada layar potret. Seret area di luar halaman untuk menoleh; batas kanan menghadap TV. Tekan R untuk kembali menghadap meja.

Watson dan In Love With Myself diputar bergantian dengan filter speaker mono, pantulan pendek dan volume serta arah sesuai posisi kamera. Lagu awal dipilih acak. Spasi menjeda/melanjutkan.

Lagu dan `lyrics.json` berhak cipta pihak lain; pemilik memutuskan menyertakannya di repo sejak 2026-12-31. Bila berkas itu dihapus, kontrol radio disembunyikan dan monitor vertikal menampilkan keahlian. Suara hujan dibuat langsung oleh browser (`rain.js`): terang di luar, teredam di dalam, paling dekat di jendela.

Performa: `pack.js` menggabungkan ratusan benda diam menjadi beberapa mesh; mesh aslinya hanya dipakai untuk klik. Benda yang bergerak atau berganti warna harus masuk set `moving` di `room.js`; daun bergoyang di vertex shader (`stem`, `turn`), dan papan serta rel kota digabung di `skyline.js`. Mesh gabungan digambar dua kali: kedalaman saja dulu, supaya permukaan yang tertutup tidak ikut dihitung cahayanya. Lampu diam dijumlahkan sekali ke peta cahaya 3D (`air.js`), seperti [Jesse's Ramen](https://www.jesse-zhou.com/) yang memakai cahaya hasil bake tanpa lampu langsung. Warna LED TV dihitung lebih dulu ke `leds.png` (`node after-hours/leds.cjs` setelah mengganti klip), karena membaca piksel video saat berjalan menyendat GPU. Semua shader, tekstur dan suara disiapkan di balik pembuka. Shader mulai dikompilasi sejak ruangan dibangun (`warm()`), jadi semua lampu hidup harus dibuat sebelum bahan pertama; lampu yang ditambahkan belakangan membuat semua shader dikompilasi dua kali. Bahan tanpa gambar memakai gambar putih (`blank()`) agar berbagi shader. Dinding, plafon dan kursi memudar lewat `ghost()` di `camera.js`, bukan muncul mendadak. Shader melewati lampu yang tidak menjangkau piksel. Saat pembuka, `tune()` mengukur GPU dan menurunkan resolusi 3D bila perlu, paling rendah satu piksel per piksel CSS atau 1,1 juta piksel. `check.cjs` membutuhkan lagu lokal.

Tes otomatis: `npm test` (butuh Microsoft Edge). Tes menyalakan server sendiri bila perlu, lalu mencari bug saat loading, tanpa 3D, di setiap tab dan bahasa, pada CV dan tautan, serta lewat pengunjung acak, di ukuran desktop dan HP. Pengunjung acak mencetak `SEED`; jalankan ulang dengan angka itu untuk mengulang kegagalan. `ONLY=loader` hanya menjalankan tes yang namanya memuat kata itu.

`lyrics.json` memuat pasangan detik dan baris dari teks pemilik. Waktu mengacu pada [LRCLIB](https://lrclib.net/), disesuaikan dengan struktur MP3 lokal (Watson langsung ke bridge setelah pre-chorus kedua). Baris kosong menandai jeda. Web dan monitor vertikal membaca posisi pemutar yang sama.

KURO RUN (`kuro-run.js`) digambar ke canvas dan ditampilkan di layar tabung mesin (`arcade.js`). Enter mulai, panah atau A/D menyetir, Spasi ngebut; di HP ketuk untuk mulai, tahan sisi layar untuk menyetir, jari kedua untuk ngebut. Rekor ada di `localStorage` (`kuro-run`) dan tampil di papan menara KURO.

## Referensi dan material

- [Jesse Zhou](https://www.jesse-zhou.com/) — observasi navigasi objek dan detail sisi belakang. Geometri dibuat untuk 047.
- [Poly Haven CC0](https://polyhaven.com/license): [lantai](https://polyhaven.com/a/dark_wooden_planks), [meja](https://polyhaven.com/a/wood_table_001), [beton](https://polyhaven.com/a/concrete_wall_004), [kain](https://polyhaven.com/a/fabric_pattern_07). Peta warna, normal OpenGL dan roughness 1K dikonversi ke WebP; warna kain diubah ke grayscale untuk diberi warna per objek.
- Three.js: [material PBR](https://threejs.org/docs/pages/MeshStandardMaterial.html), [warna tekstur](https://threejs.org/manual/en/color-management.html), [raycasting](https://threejs.org/docs/pages/Raycaster.html). MDN: [animasi](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame), [audio](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/play), [URL lokal](https://developer.mozilla.org/en-US/docs/Web/API/URL/createObjectURL_static).

### Gaya Night City

Dasar Entropism (logam aus, stensil, kabel), aksen Kitsch (oranye karat, neon), perangkat keras Neomilitarism (kulkas, kursi, PC). Tanpa kayu, buku atau ponsel: kayu asli di dunia itu [barang mewah](https://domusweb.it/en/architecture/gallery/2020/12/21/night-city-how-the-cyberpunk-2077s-megalopolis-was-built.html). Semua bentuk, merek dan grafis dibuat untuk 047; tidak ada aset gim. Acuan: [empat gaya Night City](https://wccftech.com/cyberpunk-2077-features-extra-believability-thanks-to-the-layered-design-of-night-city/), [wawancara CD Projekt Red](https://80.lv/articles/interview-how-cyberpunk-2077-s-night-city-was-built-almost-entirely-by-hand/), [ruangan industrial](https://80.lv/articles/creating-a-gritty-industrial-cyberpunk-2077-inspired-room-in-ue5), [apartemen cyberpunk](https://80.lv/articles/how-to-design-an-environment-mixing-coziness-with-cyberpunk-vibes), [cahaya apartemen Cyberpunk 2077](https://80.lv/articles/creating-lighting-and-environments-for-cyberpunk-2077/).

Di `room.js`: `finishes` mengatur logam/kilap per warna, `age()` menambah noda dan tepi terkelupas, `decal()` untuk stiker dan stensil, `scene.environment` untuk pantulan neon. Nada malam diatur `CustomToneMapping` di `room.js` dan berlaku juga untuk kota. `gas()` membuat tabung neon. Tanaman: `plant()` tabung hidroponik, `fungus()` jamur dalam kubah, `crops()` rak sayur, `fibre()` bonsai serat optik. Lampu lantai harus tetap menaruh tabung menyala di indeks 2 karena `animateRoom` meredupkannya. Lantai luar memudar melingkar ke warna latar `#060b16`; samakan bila salah satunya diubah.

`neon.js` membuat pantulan dan pendar. Tiap tabung yang harus terpantul didaftarkan lewat `wash()` atau `reflects()` sebagai garis di shader, paling banyak `LINES`; kota dipotret sekali saat pembuka. Pendar dihitung pada seperempat resolusi. Lampu rumah yang ikut saklar ada di `circuit`; `power` di `air.js` meredupkan seluruh peta cahaya sekaligus.

### Furnitur dari Blender

`blender/build.py` membuat sofa, kursi, kaki meja, arcade dan saklar; `blender/paint.py` melukis kulit dan kainnya. Butuh Blender 4.5 dan Python dengan numpy serta Pillow. Dari folder `blender/`, dengan folder kerja di luar repo (sekitar 2,5 menit):

1. `blender -b --factory-startup -P build.py -- <kerja>` menulis `soft.glb`, `hard.glb`, `ao.png` dan `panels.json`.
2. `python paint.py <kerja> ../materials` menulis `sofa_*.webp`. Bila hanya warna yang berubah, cukup langkah ini.
3. Kompres kedua GLB dengan meshopt, misalnya `npx --yes @gltf-transform/cli meshopt`, lalu salin ke folder `after-hours/`.

Bagian keras dinamai `<kelompok>-<warna palet>` dan diberi logam aus oleh `fit()`; bagian lunak dipasang oleh `sewn()`.

### Pembuka, papan dan LED TV

Pembuka mengikuti alur [Jesse's Ramen](https://www.jesse-zhou.com/) (latar hitam, animasi garis, persentase, START), dengan gambar sendiri: jendela gedung menyala sesuai progres `DefaultLoadingManager`. START menyalakan radio dan menjalankan `camera.intro()`. `#portfolio` di URL melewati pembuka.

LED di belakang TV membaca bingkai video berukuran 16×9 setiap 90 ms, lalu mewarnai tepi panel per titik. Pratinjau CV memakai `<dialog id="reader">`.

## Preview link dan ikon

`share.jpg` (1200 × 630) muncul saat link dibagikan; `vite.config.ts` mengubah alamatnya jadi URL penuh saat build. Ganti domain di sana dan di `index.html` bila alamat situs berubah. `icon.svg` untuk tab browser, `icon-180.png` untuk layar utama iPhone.

## Mengubah gambar

1. Ubah `room.js` untuk komposisi, cahaya, material dan ilustrasi kota. Untuk perubahan monitor utama saja, dari folder ini jalankan `npx --yes sculta-3d@0.4.7 eval --strict --scene --out monitor.glb monitor.sculta`. Pertahankan nama `screen`. Satuan sumber mm, GLB meter.
2. Jalankan `npm run dev` dari root repo. Buka `/after-hours/studio.html` di browser dengan WebGL2. Render dibuat satu kali, 2400 × 1800.
3. Di konsol halaman studio, unduh hasil dengan `const a=document.createElement('a'); a.href=document.querySelector('canvas').toDataURL('image/webp',.96); a.download='apartment.webp'; a.click()`. Periksa hasil sebelum mengganti WebP di folder ini.

Alat: [Sculta](https://github.com/wrong-nebula/sculta) dan [Three.js](https://github.com/mrdoob/three.js). Referensi: [SynthCity](https://github.com/jeffbeene/synthcity) untuk skyline prosedural, [Threejs-Punk](https://github.com/ektogamat/threejs-conference) untuk cahaya neon. Lihat [keputusan konsep](../docs/KONSEP.md), [catatan sumber](../docs/after-hours-references.md), [riset skyline](../docs/after-hours-skyline.md) dan [denah](../docs/after-hours-denah.svg).

`skyline.js` membangun kota 3D di belakang kaca dengan stensil: hanya terlihat lewat jendela, dinding tetap utuh. Kota adalah satu model tetap berskala 0,3 terhadap titik mata di ruangan; tidak pernah digeser, diputar atau diskalakan per sudut, jadi pandangan luar, dalam dan detail selalu cocok. Susun isinya per ketinggian: puncak dan papan KURO atas untuk pandangan dalam, podium, papan KURO bawah dan jalan raya untuk pandangan dari atas. Semua geometri kota harus berada di z < -8,7 (koordinat kota) supaya tidak menembus kaca. Renderer harus memakai `stencil:true`. Klik kaca atau **Jendela** untuk melihat KURO. Kamera diorama dan interior bisa berputar penuh secara horizontal. Geser fokus dengan klik kanan + seret, Shift + panah, atau dua jari. R mengatur ulang sudut aktif. Reduced motion menghentikan gerak otomatis dan transisi kamera.
