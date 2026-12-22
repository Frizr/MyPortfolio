# After Hours — riset apartemen hibrida

**Keputusan konsep:** pengunjung memutar miniatur apartemen Frizal, masuk lewat sisi terbuka, lalu mendekati benda di meja. Dari kursi terlihat gedung, kereta dan pantulan billboard di kaca. Fokus visualnya cahaya kota yang masuk ke kamar. Tidak ada karakter, misi atau pilihan kualitas grafis.

## Tiga referensi untuk dilihat lebih dahulu

1. [SceneCV — demo](https://annoyingc.github.io/scene-cv/) · [GitHub](https://github.com/AnnoyingC/scene-cv/tree/ed73f79295782f07006a07d47f9a36ee1d9f358b). Coba meja, lampu dan jendela. Pelajari bagaimana benda bisa menjadi pintu masuk ke konten, tanpa menghalangi pembaca yang langsung memilih versi teks. README mencatat sekitar 13 MB untuk ruang 3D. Jangan jadikan itu ukuran muatan awal kita.
2. [Threejs-Punk — demo](https://threejspunk.vercel.app/) · [GitHub](https://github.com/ektogamat/threejs-conference/tree/8cc20593b2270e2ce832e7b7b44356705daddec4). Fokus pada pemisahan sumber neon, permukaan basah dan kabut. Contohnya berbasis WebGPU/TSL. Untuk apartemen, pelajari efek yang terlihat melalui kaca, tanpa memuat kota yang dapat dijelajahi.
3. [Blake Simpson — kode meja](https://github.com/blakesimpson-dev/blakesimpson.dev-react/tree/ae123e600ac6c93443f65ca6e2f66548aa29df75). Bandingkan geometri statis, dua tekstur cahaya 4096² dan material tanpa lampu dinamis. [Lisensi MIT hanya mencakup kode](https://github.com/blakesimpson-dev/blakesimpson.dev-react/blob/ae123e600ac6c93443f65ca6e2f66548aa29df75/LICENSE), bukan model atau media. Gunakan sebagai rujukan teknik.

## Modeling dengan Sculta

[Sculta upstream](https://github.com/wrong-nebula/sculta/tree/bdf85539a2b458ba50e2acd92ec8a15d3bbc048b) menyediakan [skill agent](https://github.com/wrong-nebula/sculta/blob/bdf85539a2b458ba50e2acd92ec8a15d3bbc048b/SKILL.md), CLI dan MCP. Pakai sebagai alat produksi lokal, bukan dependensi halaman. CLI npm `sculta-3d@0.4.7` berlisensi GPL-3.0-or-later. [Batas format dan alur Blender](https://github.com/wrong-nebula/sculta/blob/bdf85539a2b458ba50e2acd92ec8a15d3bbc048b/docs/reference/language-and-formats.md): input Z-up, GLB Y-up dalam meter. Ekspor `--scene` mempertahankan bagian bernama. Hindari membawa ulang ruangan final lewat Sculta karena kamera, lampu dan animasi tidak ikut diekspor.

**Uji Windows lokal:** contoh berikut diproses dengan `sculta eval --strict --scene --out monitor.glb -` melalui stdin. Empat bagian lolos `WT=ok NM=0 B=0`. `GLTFLoader` dari Three.js 0.187.0 di repo membaca `base`, `case`, `screen` dan `stand`. Pengukuran `Box3` sesuai 0,610 × 0,560 × 0,175 m. Ukuran 11.216 byte untuk geometri dan material sederhana, tanpa gambar. Ini uji interoperabilitas, bukan tolok ukur ruangan.

```text
units("mm")
case = box(610,32,360,at=(0,0,380)) | bevel(all,3,segs=3) | mat("graphite",color=(0.12,0.13,0.17),metallic=0.6,roughness=0.31)
screen = box(590,2,332,at=(0,-17,383)) | mat("display",color=(0.01,0.1,0.2),emissive=(0.12,0.55,0.9))
stand = box(58,36,192,at=(0,0,104)) | mat("metal",color=(0.21,0.22,0.26))
base = box(240,175,8,z0=0) | bevel(vertical,12,segs=3)
```

Gunakan pola ini untuk bezel, engsel, terminal dokumen, kisi ventilasi, rak dan bingkai jendela. Layar final perlu UV yang sesuai atau bidang terpisah untuk antarmuka. Blender menangani kain, bantalan kursi, komposisi, UV dan cahaya. Blender belum diuji di mesin ini.

## Cahaya dan pemandangan

- [Baking ruangan SceneCV](https://github.com/AnnoyingC/scene-cv/blob/ed73f79295782f07006a07d47f9a36ee1d9f358b/blender/bake_room.py) memakai pencahayaan difus langsung dan tidak langsung. Alternatif [Blender Batch Lightmap Baker](https://github.com/techinz/blender-batch-lightmap-baker/tree/8bb087d101cd81cf4f49a5b8f04ffad461c99006) (MIT). Uji satu meja: lampu baca hangat dari kiri, bayangan kontak di bawah keyboard, cahaya dingin pada tepi casing. Simpan kontribusi lampu yang bisa dimatikan secara terpisah.
- [Pemandangan luar](https://github.com/AnnoyingC/scene-cv/blob/ed73f79295782f07006a07d47f9a36ee1d9f358b/blender/render_view.py) dan [atlas jendela](https://github.com/AnnoyingC/scene-cv/blob/ed73f79295782f07006a07d47f9a36ee1d9f358b/blender/window_atlas.py). Usulan: bangunan terdekat 3D untuk paralaks saat kamera masuk, lapisan tengah berisi rel dan billboard, siluet jauh berupa panorama. [SynthCity](https://github.com/jeffbeene/synthcity/tree/5a4ee0dd231ce06653a2a9776ed2e36137918d21) sebagai referensi tambahan bentuk skyline. Buat iklan dan fasad sendiri. [Aset pihak ketiga SceneCV memiliki ketentuan terpisah](https://github.com/AnnoyingC/scene-cv/tree/ed73f79295782f07006a07d47f9a36ee1d9f358b/assets/vendor).
- [Bloom dari bahan bercahaya](https://github.com/ektogamat/threejs-conference/blob/8cc20593b2270e2ce832e7b7b44356705daddec4/src/post/postprocessing.js) dan [profil performa](https://github.com/ektogamat/threejs-conference/blob/8cc20593b2270e2ce832e7b7b44356705daddec4/src/platform/performanceProfile.js). Coba neon hanya pada papan luar; pantulan bergerak mengikuti iklan. Jaga layar monitor dan teks tetap tajam. Gunakan batas resolusi otomatis, hentikan efek ketika tab tersembunyi.
- [glTF Transform](https://github.com/donmccurdy/glTF-Transform/tree/c5cfdeb0d57162b4d920104d2e8c203331f2810b) (MIT) untuk mengukur dan mengompresi aset. Bandingkan byte termasuk decoder, waktu tampil dan ketajaman close-up. Periksa ulang nama mesh interaktif dan UV setelah optimasi.

## Kamera hibrida: diorama → ruangan → detail objek

**Rekomendasi untuk apartemen Frizal:** pakai satu `PerspectiveCamera` dan satu pengendali. Orbit bebas terbatas di diorama, lalu pindahkan **posisi kamera dan titik pandang** bersama saat pengunjung memilih ruangan atau objek. Polanya bisa dipelajari dari [`setLookAt` di camera-controls v3.1.0](https://github.com/yomotsu/camera-controls/blob/v3.1.0/src/CameraControls.ts#L2076-L2112).

- **Masuk ruangan:** simpan [posisi dan target aktual](https://github.com/yomotsu/camera-controls/blob/v3.1.0/src/CameraControls.ts#L2436-L2460) (`receiveEndValue: false`). Lewati titik perantara di bukaan jika lintasan langsung menembus dinding. Di dalam, batasi sudut pandang agar kamera tetap di ruangan.
- **Detail objek:** simpan sudut ruangan sebelum mendekat. Pilih arah yang memperlihatkan sisi penting objek, misalnya layar laptop. Tombol **Kembali** memulihkan ruangan, lalu diorama, sesuai sudut terakhir pengunjung.
- **Ponsel:** bedakan ketukan dari geseran. Gunakan satu jari untuk orbit dan cubit untuk mengatur jarak, tanpa geser lateral ([opsi sentuh](https://github.com/yomotsu/camera-controls/blob/v3.1.0/src/CameraControls.ts#L332-L340)). Saat orientasi berubah, perbarui `aspect` dan [matriks proyeksi](https://github.com/mrdoob/three.js/blob/r187/src/cameras/PerspectiveCamera.js#L353-L380), lalu [hitung ulang jarak](https://github.com/yomotsu/camera-controls/blob/v3.1.0/src/CameraControls.ts#L2399-L2410) agar objek lebar tetap utuh di layar potret.
- **Gerak minimal:** jika `prefers-reduced-motion: reduce` aktif, langsung terapkan tujuan akhir (`enableTransition: false` pada `setLookAt`), lewati titik perantara dan matikan orbit otomatis. Pertahankan navigasi **Kembali**.

**Lisensi:** [Three.js r187](https://github.com/mrdoob/three.js/blob/r187/LICENSE) dan [camera-controls v3.1.0](https://github.com/yomotsu/camera-controls/blob/v3.1.0/LICENSE) memakai MIT. Sertakan pemberitahuan hak cipta dan izin saat mendistribusikan salinan atau bagian substansial kodenya.

## Batas percobaan visual berikutnya

Satu sudut meja, satu monitor interaktif, satu jendela hujan dan tiga lapis kota. Periksa dari diorama, kursi dan layar di desktop serta ponsel. Kamera tidak menembus kaca atau furnitur; pantulan terlihat berubah tanpa menutupi teks. Tombol kembali memulihkan sudut awal. Ukur transfer awal dan waktu frame saat kamera bergerak. Jalur portfolio langsung harus tetap dapat dibuka sebelum GLB selesai dimuat. Belum ada hasil uji untuk adegan tersebut.
