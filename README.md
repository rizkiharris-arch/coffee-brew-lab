# Coffee Brew Lab V1.2

Jurnal eksperimen kopi pribadi berbasis HTML, CSS, dan JavaScript. V1.2 menambah Brew Tools, info biji kopi, dan referensi ilmiah lokal di atas pengalaman mobile V1.1. Aplikasi tidak memerlukan dependency runtime atau API eksternal.

## Status pengembangan dan rilis

Implementasi V1.2 tersedia lokal pada branch **feature/v1.2-brew-calculator**, belum diterbitkan untuk UAT Android. Baseline produksi yang diperiksa adalah V1.1 pada main, commit **2c3c8fad6e796829d1be292b99f0697df52354d1**. Checkout lokal berada di /workspace/coffee-brew-lab.

Product Owner melaporkan smoke test produksi V1.1 **7/7** pada 3 Desember 2026. Riwayat verifikasi V1.1 juga mencakup 23 tes otomatis dan empat pemeriksaan Android. Ini adalah baseline sebelum V1.2, bukan bukti UI V1.2 sudah lulus pengujian browser.

Desain migrasi format 2 sudah disetujui Product Owner untuk implementasi lokal. Commit, push, Pull Request, merge, perubahan GitHub Pages, dan deployment memerlukan persetujuan terpisah. Jangan mengubah main, develop-v1.1, atau konfigurasi produksi selama review ini.

## Perubahan V1.2

- **Brew Calculator:** hitung air target, dosis kopi, atau rasio; tujuh preset, rasio custom, dan angka desimal dengan koma/titik.
- **Target dan aktual:** air aktual opsional. Rasio aktual memakai dosis kopi yang sama; selisih air ditampilkan positif, negatif, atau nol.
- **Resep baru dari hasil hitung:** pilih target atau aktual secara eksplisit. Hanya dosis kopi dan air masuk ke formulir baru, masih bisa diedit dan belum tersimpan.
- **Info biji per versi:** delapan field opsional di editor, detail, dan perbandingan; umur historis memakai tanggal seduh versi.
- **Bean Intelligence opsional:** konteks biji, hipotesis pribadi H001, dan usulan eksperimen terpisah dari bukti ilmiah. Tidak mengubah parameter otomatis.
- **Knowledge Base lokal:** tujuh sumber dengan klaim, penjelasan, kategori, cakupan metode, batasan, judul, tahun terverifikasi, URL, dan tanggal review.
- **Format data 2:** aktivasi eksplisit dengan salinan pemulihan, impor backup format 1/2, dan ekspor format 2 yang mempertahankan metadata.

Pengalaman V1.1 tetap menjadi dasar: Jurnal, kartu resep, editor dengan Simpan/Batal, skor opsional 1–5, overall independen, riwayat versi, perbandingan, Cadangan, dan perlindungan isian saat Back/Forward. Edit mempertahankan ID/nomor. Versi berikutnya menyalin versi terpilih dan memakai nomor tertinggi + 1.

## Cara kerja kalkulator

Kondisi awal: **15 g kopi, 1:15, 225 ml air target**, dan aktual kosong. Preset: **1:8, 1:10, 1:12, 1:15, 1:16, 1:17, 1:18**. Nilai custom bisa diisi sendiri.

| Mode | Input | Hasil |
| --- | --- | --- |
| Hitung air target | Kopi dan penyebut rasio | Air = kopi × penyebut rasio |
| Hitung dosis kopi | Air target dan penyebut rasio | Kopi = air ÷ penyebut rasio |
| Hitung rasio | Kopi dan air target | Penyebut rasio = air ÷ kopi |

Air aktual tidak menghitung ulang dosis. Contoh: 15 g, target 225 ml, aktual 240 ml menghasilkan target 1:15, aktual 1:16, selisih **+15 ml**. Aktual 210 ml menghasilkan **−15 ml**. Kopi tetap 15 g.

Perhitungan mempertahankan presisi angka JavaScript; tampilan dibulatkan sampai dua desimal. Nilai yang dipakai ke resep tidak diambil dari teks tampilan yang dibulatkan. Input wajib harus positif dan terbatas; nol, negatif, kosong, teks campuran, atau hasil di luar batas hitung ditolak. Air aktual boleh kosong.

**Pakai target ke resep baru** dan **Pakai aktual ke resep baru** tidak langsung menyimpan jurnal. Lengkapi nama/kategori, periksa angka, lalu pilih Simpan catatan. Metadata Brew Tools tidak ikut disalin; isian eksplorasi terpisah dari metadata jurnal yang tersimpan.

## Info biji dan tanggal

Setiap versi memiliki **beanMetadata**, bernilai null bila belum ada metadata. Jika ada, objek memuat delapan key berikut; nilai yang belum diisi tetap null:

    {
      "roastDate": null,
      "roastLevel": null,
      "species": null,
      "processingMethod": null,
      "packageOpeningDate": null,
      "storageMethod": null,
      "grinderIdentity": null,
      "grinderSetting": null
    }

Roast level: light, light-medium, medium, medium-dark, dark, unknown. Jenis: arabica, robusta, liberica, blend, other, unknown. **unknown adalah pilihan eksplisit**, berbeda dari belum dicatat. Processing/storage dicatat tanpa menghasilkan koreksi angka resep.

Umur historis = **tanggal seduh versi dikurangi tanggal roasting**, bukan tanggal hari ini. Tanggal diperlakukan sebagai tanggal kalender tanpa zona waktu. Jika salah satu tanggal kosong, umur belum diketahui; tidak ada metadata rekaan. Roasting setelah tanggal seduh ditolak.

Tanggal planning di Brew Tools awalnya memakai hari lokal saat ini dan bisa diubah. Ini tidak mengganti tanggal resep historis. Setelan grinder dicatat sesuai alat, tanpa konversi klik otomatis antargrinder.

## Bean Intelligence dan batas bukti

- **Bukti ilmiah:** ringkasan penelitian/tinjauan dengan sumber dan keterbatasan.
- **Usulan eksperimen:** langkah untuk dicoba sendiri, bukan parameter optimal yang terbukti.
- **Hipotesis brewing pribadi:** pengamatan pemilik yang belum divalidasi sebagai hubungan universal.

H001 mencatat pengamatan bahwa Arabica medium yang lebih tua kadang terasa lebih cocok pada V60 dengan rasio lebih pekat, air sedikit lebih panas dari kebiasaan 92°C, dan grind sedikit lebih halus. Eksplorasi dibatasi pada metode **V60**, roast **medium**, dan jenis **Arabica** yang diketahui. Jangan menerapkannya otomatis pada roast/metode lain, blend, atau metadata belum diketahui.

Prototipe dapat menampilkan penyebut rasio baseline **dikurangi 2**, suhu baseline **ditambah 2°C** bila baseline/hasil berada di atas 0 sampai 100°C, serta satu langkah kecil menuju grind lebih halus. Nilai invalid tidak dipaksa masuk batas; ukuran langkah grind bergantung pada alat. **Ubah satu parameter per percobaan.** Angka kalkulator dan resep tidak ditimpa otomatis.

Acuan freshness awal **21 hari** bisa diubah. Ini bukan kedaluwarsa, jaminan kualitas, atau pemicu wajib koreksi resep. Tanpa tanggal, umur tetap belum diketahui. Umur biji saja tidak membuktikan suhu/rasio/grind harus dikoreksi.

### Sumber Knowledge Base

Review: **3 Desember 2026**. Ringkasan dibundel lokal tanpa API; membuka situs sumber membutuhkan internet.

| ID | Sumber | Cakupan dan verifikasi |
| --- | --- | --- |
| KB-001 | [Coffee Decoded: What is “freshly roasted” coffee?](https://sca.coffee/sca-news/coffee-decoded-9-fresh-coffee) — 2026 | Komunikasi sains SCA tentang degassing; isi ditinjau, tahun dikonfirmasi lewat arsip. Bukan umur simpan universal. |
| KB-002 | [What is the Shelf Life of Roasted Coffee? A Literature Review on Coffee Staling](https://sca.coffee/sca-news/2012/02/15/what-is-the-shelf-life-of-roasted-coffee-a-literature-review-on-coffee-staling-bjcx7) — 2012 | Tinjauan naratif SCA; isi ditinjau. Suhu penyimpanan berbeda dari suhu brewing. |
| KB-003 | [Physiochemical Characteristics of Hot and Cold Brew Coffee Chemistry](https://doi.org/10.3390/foods9070902) — 2020 | Hot/cold immersion dan roast level; full text ditinjau. Bukan uji V60 atau koreksi umur biji. |
| KB-004 | [An equilibrium desorption model for the strength and extraction yield of full immersion brewed coffee](https://doi.org/10.1038/s41598-021-85787-1) — 2021 | Metadata/abstrak ditinjau lewat repositori penulis/PubMed. Model immersion tidak langsung menjadi aturan V60. |
| KB-005 | [The effect of bean origin and temperature on grinding roasted coffee](https://pmc.ncbi.nlm.nih.gov/articles/PMC4834475/) — 2016 | Abstrak PubMed ditinjau; PMC meminta pemeriksaan browser. Membahas suhu biji saat grinding, bukan suhu air atau umur biji. |
| KB-006 | [Effects of different coffee storage methods on coffee freshness after opening of packages](https://www.sciencedirect.com/science/article/pii/S2214289422000850) — 2022 | Metadata/abstrak ditinjau lewat ZHAW; full text belum berhasil diperiksa. Hasil kemasan tertentu bukan peringkat semua canister. |
| KB-007 | [Brew temperature, at fixed brew strength and extraction, has little impact on the sensory profile of drip brew coffee](https://doi.org/10.1038/s41598-020-73341-4) — 2020 | Full text ditinjau; 87/90/93°C dengan strength, extraction, dan suhu penyajian dikendalikan. Bukan bukti suhu selalu tidak penting. |

KB-007 memiliki [Author Correction (2021)](https://doi.org/10.1038/s41598-021-82505-9): takaran mineral air pada Methods adalah per **100 liter**, bukan per liter. Aplikasi tidak menyalin formula tersebut. Status review bukan jaminan setiap situs dapat dijangkau setiap perangkat.

Tidak ada sumber di atas yang membuktikan rumus universal umur biji → rasio −2/suhu +2°C/grind lebih halus. Aplikasi tidak membuat confidence score, matriks rekomendasi tanpa bukti, atau koreksi angka dari processing/storage.

## Penyimpanan, migrasi, dan backup

Key utama tetap **coffee-brew-lab:data:v1**. Sufiks :v1 adalah nama lama; payload V1.2 memakai **schemaVersion: 2**, recipes, ID resep, dan daftar versions yang sama, ditambah beanMetadata pada setiap versi. Semua field lama tetap dipertahankan.

### Aktivasi dari format 1

1. Tutup tab versi lama pada origin yang sama. Unduh backup dan pastikan filenya ada di Downloads.
2. Saat membaca format 1, aplikasi menyiapkan format 2 di memori tanpa menulis migrasi diam-diam. Pilih pemberitahuan **Aktifkan V1.2**, lalu setujui dialog aktivasi untuk memperbarui storage.
3. Raw string asal disimpan dahulu pada **coffee-brew-lab:data:v1:pre-v2**. Salinan identik dipakai ulang. Jika berbeda, gunakan slot bernomor `:pre-v2:1` dan seterusnya (maksimal 1.000 snapshot); tidak ada salinan lama yang ditimpa. Cadangan menyediakan unduhan JSON asli setiap snapshot.
4. ID resep/versi, nomor/riwayat versi, parameter, skor, dan catatan lama diperiksa; hasil format 2 juga melalui round-trip. Metadata yang belum ada tetap kosong.
5. Raw sumber dibandingkan ulang sebelum menulis key utama, lalu hasil dibaca kembali. Kegagalan sebelum penulisan utama meninggalkan data utama lama. Konflik setelah penulisan menghentikan proses dan meminta reload; tidak ada rollback yang bisa menimpa data tab lain.

Semua penulisan V1.2 memakai exclusive Web Lock dengan nama key jurnal, lalu memeriksa raw storage di dalam lock. Simpan, restore, dan migrasi memerlukan secure context HTTPS serta Web Locks; tanpa dukungan itu, penulisan ditolak dengan pesan jelas, sementara kalkulator/pembacaan/raw rescue tetap tersedia. localStorage sendiri bukan transaksi lintas key atau compare-and-swap atomik. Kode V1.1 yang tidak mengikuti lock masih dapat menulis: **tutup semua tab lama sebelum aktivasi**. Jaminan multi-tab absolut untuk kode lama tidak diklaim. Jangan menghapus data situs untuk menyelesaikan konflik; unduh data utama dan salinan pemulihan untuk diperiksa.

Penulisan jurnal, termasuk restore, memeriksa raw storage saat ini terhadap salinan yang dibaca tab ini. Jika berbeda, penulisan diblokir agar tidak menimpa perubahan tab lain. Setelah konflik migrasi pascapenulisan, ekspor normal juga diblokir sampai reload; jangan menganggap salinan memori sebagai kondisi storage terbaru.

Snapshot menambah pemakaian storage kira-kira sebesar jurnal lama: sediakan ruang untuk data lama dan baru. Jika quota/akses menolak penulisan snapshot atau format baru, aktivasi dibatalkan; baca pesan sebelum mencoba lagi. **coffee-brew-lab:last-backup** tetap mencatat unduhan dimulai, bukan bukti file sudah tersimpan.

| Asal | Dibaca V1.2 | Kompatibilitas aplikasi lama |
| --- | --- | --- |
| Backup V1.0/V1.1 format 1 | Ya; menjadi format 2, field lama utuh, metadata kosong | Backup aslinya tetap dapat dibaca aplikasi asal |
| Backup V1.2 format 2 | Ya; metadata harus utuh saat ekspor/restore | V1.0/V1.1 menolak format 2, bukan membuang metadata diam-diam |
| Skema masa depan/field belum didukung | Ditolak sebelum mengganti data | Tidak diubah menjadi format yang lebih rendah |

Ekspor V1.2 hanya menghasilkan objek dengan app "Coffee Brew Lab", **schemaVersion: 2**, exportedAt, dan recipes. Tidak ada ekspor downgrade tersembunyi. Impor maksimum **5 MiB**, memvalidasi isi, menampilkan ringkasan, lalu mengganti **seluruh jurnal setelah konfirmasi**, bukan menggabungkan. Batal tidak mengubah jurnal. Ekspor standar memeriksa primary terkini dan ukuran UTF-8 ≤5 MiB sebelum unduhan/timestamp. Jurnal yang lebih besar tetap dapat diselamatkan lewat **Unduh raw data untuk pemulihan**, tetapi impor biasa belum menerima raw >5 MiB; jangan menganggap file itu backup standar yang sudah siap direstore.

Tab lama menolak payload format 2 pada alur normal. Namun pengguna yang secara eksplisit melakukan restore format 1 lewat aplikasi lama masih dapat mengganti jurnal di origin itu; versi baru tidak bisa menghapus fungsi restore dari kode lama. Hindari tab lama dan simpan backup format 2 terpisah.

Data melekat pada origin/profil browser. Hostname, protokol, port, browser, atau profil berbeda dapat memiliki storage berbeda. Fixture tes harus sintetis. Jangan simpan backup pribadi dalam repository atau direktori preview.

## Preview dan UAT Android

Belum ada URL V1.2 yang diterbitkan pada tahap lokal ini. Setelah review, commit/push feature serta pembuatan preview HTTPS memerlukan persetujuan terpisah. Gunakan alamat HTTPS terpisah dari GitHub Pages produksi, hanya dengan data contoh; jangan mengubah deployment produksi untuk UAT.

HP Android tidak dapat membuka localhost lingkungan pengembangan hanya dengan mengetik localhost di Chrome. UAT ini tidak memerlukan laptop, server LAN, atau port forwarding pengguna. Gunakan URL HTTPS yang benar-benar disediakan dan diverifikasi setelah publikasi disetujui.

Jika memakai GitHack, SHA menjaga snapshot file tetap sama, tetapi path SHA berbeda pada host yang sama tetap berbagi origin/storage. Jangan restore jurnal pribadi ke GitHack. Impor hanya fixture sintetis, periksa nama host, dan simpan backup produksi di luar preview.

Catat URL/SHA, versi Chrome Android, model HP, viewport, tanggal uji, hasil, dan langkah reproduksi. **Semua checklist V1.2 berikut masih belum dicentang.** Tes Node/DOM simulasi tidak menggantikan verifikasi visual Android.

### UAT-C01–UAT-C17: langkah UI tambahan

ID langkah berikut adalah urutan UAT lokal, bukan penomoran acceptance criteria baseline TC-01–TC-17. Pemetaan baseline yang benar tersedia di [checklist pre-release](docs/android-uat-and-preview.md) dan [RTM](docs/requirement-traceability.md).

- [ ] **UAT-C01 — Buka Tools.** Navigasi Jurnal/Tools bekerja. Default 15 g, 1:15, 225 ml; aktual kosong, hasil aktual tidak dibuat-buat.
- [ ] **UAT-C02 — Preset.** Coba ketujuh preset: 1:8, 1:10, 1:12, 1:15, 1:16, 1:17, 1:18. Hasil mengikuti rumus, preset aktif jelas, jurnal tersimpan tidak berubah.
- [ ] **UAT-C03 — Custom.** 15 g pada 1:14,5 menghasilkan 217,5 ml. Nilai custom tidak dipaksa menjadi preset.
- [ ] **UAT-C04 — Hitung air.** 15 g pada 1:15 menghasilkan 225 ml; ubah dosis/rasio dan periksa label satuan.
- [ ] **UAT-C05 — Hitung kopi.** 240 ml pada 1:16 menghasilkan 15 g. Field yang tidak dipakai tidak menimbulkan error tersembunyi.
- [ ] **UAT-C06 — Hitung rasio.** 15 g dan 240 ml menghasilkan 1:16. Preset tidak menimpa rasio yang dihitung.
- [ ] **UAT-C07 — Desimal/keyboard.** 15,5 dan 15.5 memberi hasil sama; pada 1:15 menghasilkan 232,5 ml. Keyboard dan tombol Hitung terjangkau.
- [ ] **UAT-C08 — Aktual lebih banyak.** 15 g, target 225 ml, aktual 240 ml menampilkan target 1:15, aktual 1:16, selisih +15 ml; target tidak berubah.
- [ ] **UAT-C09 — Aktual kurang/sama.** Aktual 210 ml menghasilkan 1:14 dan −15 ml; 225 ml menghasilkan selisih nol. Kosongkan aktual: hasil aktual hilang, tombol pemakaian aktual nonaktif.
- [ ] **UAT-C10 — Reset.** Kembali ke awal memulihkan default dan mengosongkan aktual. Pesan error/eksperimen lama tidak menyesatkan setelah input berubah; jurnal tersimpan tetap sama.
- [ ] **UAT-C11 — Validasi.** Coba field wajib kosong, nol, negatif, teks campuran, angka tidak terbatas, dan hasil di luar batas hitung. Error jelas dan fokus tepat; aktual kosong tetap boleh.
- [ ] **UAT-C12 — Presisi.** 250 ml pada 1:3 menampilkan dosis 83,33 g. Saat dipakai ke resep, nilai internal tidak dipotong ke 83,33; backup menyimpan hasil hitung.
- [ ] **UAT-C13 — Pakai target.** Formulir resep baru berisi dosis/air target saja. Nama/kategori masih harus diisi, angka bisa diedit, metadata Tools tidak ikut, dan jurnal belum bertambah sebelum Simpan.
- [ ] **UAT-C14 — Pakai aktual.** Dengan aktual valid, formulir memakai dosis tetap/air aktual. Pilihan target/aktual eksplisit. Batal tidak membuat resep otomatis.
- [ ] **UAT-C15 — Back/form kotor.** Uji Back/Forward browser, Back Android, kembali UI, dan pindah navigasi. Batal mempertahankan isian; Buang meninggalkannya. Tidak ada loop atau form tersimpan terbuka kembali sebagai edit kotor.
- [ ] **UAT-C16 — Mobile.** Uji lebar 320–412 px, teks 200%, landscape, address bar berubah, keyboard terbuka, dan teks panjang. Dropdown compare sejajar dengan tanggal di bawah; tidak ada overflow horizontal, teks/tombol terpotong. Periksa TalkBack, fokus, label, kontras, target sentuh.
- [ ] **UAT-C17 — Regresi jurnal.** Buat/edit/duplikasi dari versi lama, skor kosong dan 1–5, overall independen, kartu terbaru, compare/filter, Cadangan, scroll, dan Back dari history compare setelah restore hanya satu versi. Tidak ada hasil compare lama tertinggal.

### Metadata, hipotesis, dan referensi

- [ ] Isi delapan metadata; simpan/reload/edit/duplikasi/bandingkan/ekspor/restore. Nilai cocok dan versi lama tidak berubah.
- [ ] Coba lima roast level dan unknown; coba semua jenis kopi. Bedakan belum dicatat/unknown; semua metadata kosong menampilkan placeholder yang jujur.
- [ ] Roasting kosong memberi umur belum diketahui; roasting setelah tanggal seduh ditolak tanpa kehilangan isian/data lama.
- [ ] Roasting 1 Desember, seduh 10 Desember memberi umur 9 hari meskipun dibuka pada hari lain. Tanggal seduh kosong tidak diganti hari ini.
- [ ] Uji 28/29 Februari/1 Maret tahun kabisat, pergantian tahun, serta zona waktu dekat tengah malam. Umur historis mengikuti tanggal kalender; default planning mengikuti hari lokal.
- [ ] H001 hanya sesuai pada V60, medium, Arabica. Metode/roast lain, blend, dan metadata belum diketahui tidak dianggap memenuhi syarat.
- [ ] Baseline 1:15 dan 92°C memberi usulan terpisah 1:13 dan 94°C serta grind kualitatif. Uji penyebut ≤2 dan suhu yang hasilnya >100°C: jangan dipaksakan. Parameter kalkulator/resep tidak berubah otomatis.
- [ ] Ubah acuan 21 hari; informasi sebelum/sesudah acuan tidak menyebut kedaluwarsa atau mewajibkan koreksi. Tanpa tanggal, umur tetap belum diketahui. Processing/storage tidak menghasilkan koreksi angka.
- [ ] Label Bukti ilmiah, Usulan eksperimen, Hipotesis pribadi, dan anjuran satu parameter terlihat. H001 tidak dianggap kesimpulan tujuh sumber.
- [ ] Buka KB-001–007: ID, isi, metode, batasan, judul/tahun, URL HTTPS, tanggal review, status abstrak/full text, serta koreksi KB-007. Jika link sumber terblokir, catat; jangan tandai akses berhasil.
- [ ] Setelah aset tersedia, ringkasan KB dapat dibaca tanpa API. Link sumber memang memerlukan internet; ini bukan jaminan aplikasi pertama kali dapat dimuat tanpa jaringan.

### Migrasi, backup, konflik, dan kegagalan

Gunakan origin/profil preview serta fixture sintetis. Jangan menghapus, mengisi quota, atau menguji kegagalan pada data produksi.

- [ ] Buka fixture format 1 V1.0/V1.1: jumlah resep/versi, ID, parameter, skor, dan history utuh; key utama belum berubah ke format 2 sebelum aktivasi.
- [ ] Batal aktivasi tidak mengubah storage. Setuju setelah menutup tab lama menghasilkan format 2, metadata kosong, dan raw :pre-v2 identik dengan sumber.
- [ ] Snapshot :pre-v2 identik boleh dipakai ulang; snapshot berbeda disimpan ke slot baru tanpa menimpa yang lama. Unduh dan periksa setiap snapshot dari Cadangan.
- [ ] Simulasikan quota/akses gagal saat menulis snapshot dan saat menulis utama. Periksa pesan, data utama lama, dan snapshot yang sudah tersimpan; isian belum disimpan tetap tersedia.
- [ ] Simulasikan tab lain berubah sebelum/sesudah penulisan migrasi. Proses berhenti sesuai konflik, tidak ada rollback/overwrite otomatis atas data tab lain. Tutup tab lama dan reload untuk memeriksa kondisi terbaru.
- [ ] Ekspor format 2, cek file nyata di Downloads, restore pada origin/profil uji. Delapan metadata, ID, history, parameter, skor cocok. Timestamp unduhan bukan bukti file tersimpan.
- [ ] Impor format 1 ke V1.2: field lama utuh, ekspor berikutnya format 2. Uji backup format 2 pada aplikasi lama di lingkungan terpisah: harus ditolak, bukan diterima sambil membuang metadata.
- [ ] JSON invalid, skema/field masa depan, tanggal/enum metadata invalid, ID ganda, dan file >5 MiB ditolak tanpa menimpa jurnal. Batal restore valid juga tidak mengubahnya.
- [ ] Dialog restore menyebut seluruh jurnal diganti. Konfirmasi menghasilkan isi backup, bukan gabungan. History ke versi/resep hilang kembali ke layar valid.
- [ ] Data rusak memberi pesan dan opsi unduh raw. Jangan menimpa raw pemulihan atau menghapus storage untuk menyembunyikan error.

## Pemeriksaan otomatis dan berkas utama

Gunakan Node.js 24 dari direktori repository:

    cd /workspace/coffee-brew-lab
    node --test --test-isolation=none tests/*.test.js
    for file in ./*.js tests/*.test.js; do node --check "$file" || exit; done
    node --check tests/fixtures/v1-core.cjs
    git diff --check

Verifikasi akhir 3 Desember 2026: **115/115 tes otomatis lulus setelah perbaikan pre-release (baseline awal 97/97)**, pemeriksaan sintaks seluruh JavaScript aplikasi/tes dan `git diff --check` lulus. Aset lokal, ID/label/deskripsi HTML, CSP yang tetap sama, serta fixture V1 yang tidak diubah juga diperiksa. Hasil ini mencakup simulasi DOM/history dan storage, bukan browser atau Android.

Suite mencakup kalkulator; metadata/tanggal/H001; KB; migrasi dengan storage sintetis; persistence/backup; kompatibilitas V1; navigasi dan DOM simulasi. Core V1 dipatok pada tests/fixtures/v1-core.cjs. Jalankan seluruh suite setelah integrasi dan catat hasil aktual dalam laporan pekerjaan. Angka baseline V1.1 tidak menjadi total V1.2.

Modul baru: **brew-calculator.js** untuk hitungan; **bean-intelligence.js** untuk metadata/tanggal/H001; **knowledge-base.js** untuk sumber lokal; **storage-migration.js** untuk aktivasi; **brew-tools-ui.js** dan **brew-tools.css** untuk layar Tools. Integrasi jurnal/editor/detail/compare/navigasi/Cadangan berada di **app.js**, **index.html**, dan **style.css**.

Satu percobaan Chromium untuk V1.2 gagal saat startup dengan **setsockopt: Operation not permitted (EPERM)**, sebelum halaman dibuka. Tidak ada assertion browser atau pemeriksaan Android yang berjalan. Checklist visual tetap belum lulus; lanjutkan UAT Android melalui preview HTTPS setelah persetujuan publikasi. Jika lingkungan browser tetap tidak tersedia, jangan mengulang tanpa batas atau menyatakan browser lulus hanya karena tes modul/DOM atau sintaks lulus.

## Dokumen pre-release quality review

- [Penilaian, temuan, perbaikan, recovery/rollback, dan keputusan Go/No-Go](docs/pre-release-quality-review.md)
- [Requirement Traceability Matrix](docs/requirement-traceability.md)
- [Audit tujuh referensi ilmiah](docs/scientific-reference-audit.md)
- [Pilihan preview terisolasi dan checklist UAT Android](docs/android-uat-and-preview.md)

Dokumen ini bukan persetujuan commit, push, PR, merge, deployment, atau perubahan GitHub Pages.

## Controlled preview dan input V1.3

Product Owner telah memberi persetujuan terbatas untuk commit dan push **hanya `feature/v1.2-brew-calculator`** guna persiapan preview sintetis. Persetujuan ini tidak mengizinkan PR, merge, perubahan main/develop, deployment produksi, atau perubahan GitHub Pages. Pernyataan status lokal pada dokumen quality review adalah rekaman tahap sebelum persetujuan publikasi feature ini.

- [Checklist UAT ringkas dalam 12 kelompok dengan expected results](docs/controlled-preview-uat.md).
- [Empat fixture JSON sintetis dan petunjuk unduh](tests/fixtures/uat/README.md). Fixture invalid sengaja dipakai untuk menguji penolakan; bukan backup pengguna.
- [V1.3 data foundation input](docs/v1.3-data-foundation-input.md): dictionary V1.2 aktual dan usulan mapping PostgreSQL untuk konteks project `coffee-brew-lab-dev`. Tidak ada koneksi Supabase, SQL, pembuatan tabel, atau integrasi V1.3.

Preview utama tetap HTTP Preview Cloud terautentikasi pada origin terpisah. Jika daftar HTTP Previews kosong, pemilik perlu membuka **Edit Environment → HTTP Previews → tambahkan port 3000 → Apply to this chat**. Setelah itu listener dan URL HTTPS harus diverifikasi; localhost workspace bukan URL yang bisa langsung dibuka dari HP. Belum ada URL yang boleh disebut siap hanya karena port atau branch tersedia.

Gunakan data sintetis saja. Hentikan server dan cabut portal setelah UAT/cleanup disetujui, verifikasi URL tidak lagi melayani app, dan bersihkan hanya data origin preview bila diperlukan. Detail isolasi, autentikasi, biaya/dependensi, alternatif, serta batas penghapusan cache GitHack tersedia pada [strategi preview](docs/android-uat-and-preview.md).
