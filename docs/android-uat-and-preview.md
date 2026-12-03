# V1.2 — audit mobile dan strategi preview terisolasi

Tanggal: 3 Desember 2026 (Asia/Jakarta). Audit read-only pada `/workspace/coffee-brew-lab`, branch `feature/v1.2-brew-calculator`. Tidak ada perubahan repository, server, commit, push, PR, merge, deployment, atau pengaturan Pages dari pemeriksaan ini.

## Bukti dan keterbatasan

Satu percobaan Playwright Chromium, default command sandbox dan timeout launch 10 detik, gagal dalam sekitar satu detik sebelum page/context aplikasi dibuat: `setsockopt: Operation not permitted (1)` dan browser tertutup. Tidak ada retry, eskalasi, screenshot, pengukuran DOM, assertion browser, atau UAT Android. Semua kesimpulan layout di bawah adalah inspeksi sumber, bukan verifikasi visual.

`cloud_environment.environment_status` berhasil dibaca untuk lingkungan yang dipilih, `observations_current: true`, `observed_phase: running`, dan `portals: []`. Dengan demikian, saat audit ini belum ada HTTP Preview yang dikonfigurasi. Tidak ada URL preview yang dapat diberikan atau diklaim berfungsi.

## Struktur mobile: hasil inspeksi

| Lebar | Struktur yang diharapkan dari CSS | Status penerimaan |
| --- | --- | --- |
| 320 px | App shell 288 px; form Tools satu kolom, hasil satu kolom, preset membungkus, nav empat kolom | Belum diukur melalui browser; UAT wajib |
| 360 px | App shell 328 px; form Tools dan hasil satu kolom | Belum diukur melalui browser; UAT wajib |
| 390 px | App shell 358 px; form tetap satu kolom, hasil menjadi dua kolom pada breakpoint 390 | Belum diukur melalui browser; UAT wajib |
| 412 px | App shell 380 px; form satu kolom, hasil dua kolom | Belum diukur melalui browser; UAT wajib |

Landasan sumber:

- `style.css`: app shell `calc(100% - 32px)`, global `box-sizing: border-box`, empat `minmax(0,1fr)` untuk nav, label nav membungkus, kartu/detail/catatan panjang memakai `overflow-wrap:anywhere`. Pemilih compare tetap memiliki baris bersama untuk label, select, dan tanggal. Tidak ada `overflow-x:hidden` pada body yang menyembunyikan masalah.
- `brew-tools.css`: input memakai satu kolom hingga 700 px, hasil satu kolom di bawah 390 dan dua kolom mulai 390, `min-width:0`/`max-width:100%`, fieldset preset tanpa min-width intrinsik, tombol dan source links minimal 48 px. Semua rule tambahan dibatasi pada `#tools-view`.
- `app.js` `updateNavigationSpace`: tinggi nav diukur melalui ResizeObserver/resize agar ruang bawah menyesuaikan pembungkusan label dan pembesaran teks. Efektivitas pada keyboard Android belum diuji.
- `index.html`: CSP tetap `script-src 'self'`, `connect-src 'none'`; hanya aset lokal. Source links eksplisit membuka HTTPS eksternal dengan `noopener noreferrer`; membaca KB lokal sendiri tidak memanggil API.
- `brew-tools-ui.js`: label terkait input, mode tidak aktif disembunyikan dan dinonaktifkan, error terkait lewat `aria-describedby`/`aria-invalid`, fokus error ke input, hasil memakai live region. Target/aktual dibedakan dengan judul, teks, nilai, dan tombol terpisah, bukan warna saja.
- Progressive disclosure: seluruh Bean Intelligence tertutup awal; masing-masing dari tujuh referensi memiliki disclosure sendiri. Editor metadata juga opsional dalam `details`. Kalkulator tetap tersedia tanpa metadata.

## Temuan dan risiko UX/a11y

| ID | Tingkat | Temuan | Bukti dan batas | Tindakan |
| --- | --- | --- | --- | --- |
| UX-01 | Medium, gap verifikasi | Tidak ada bukti layout, keyboard, overflow, atau focus order pada empat ukuran yang diminta | Chromium gagal sebelum membuka aplikasi | Wajib UAT fisik sebelum penerimaan visual/produksi; tidak perlu mengklaim kode rusak |
| UX-02 | Low, risiko usability | Setelah Bean Intelligence dibuka, pengguna melihat banyak field opsional sebelum hasil dan referensi | Satu disclosure memuat metode, tanggal planning, delapan metadata, suhu, dan acuan freshness | Nilai melalui UAT apakah bagian ini terasa melelahkan; disclosure awal sudah mengurangi beban, jangan redesain di luar scope tanpa temuan pengguna |
| UX-03 | Low, belum diuji pengguna | Live region hasil yang `aria-atomic=true` diperbarui saat input dapat menghasilkan pengumuman cukup panjang pada TalkBack | Inspeksi markup/event; tidak ada uji screen reader | Uji TalkBack dengan input bertahap dan perpindahan fokus; jangan menyatakan gagal tanpa pengamatan |

Defek mode switching dan tampilan angka kecil telah diperbaiki dan diperiksa lewat tes event DOM simulasi. Ini tetap bukan kelulusan browser. Tidak ditemukan bukti statis yang cukup untuk menyatakan horizontal overflow pasti terjadi pada ukuran normal yang diminta. Tidak juga ada bukti browser untuk menyatakan overflow pasti tidak terjadi.

## Strategi preview: urutan rekomendasi

### A. Pilihan utama: HTTP Preview Cloud yang terautentikasi untuk pemilik

Cocok untuk satu Product Owner yang memakai Chrome Android, tanpa laptop. Panduan Cloud runtime menyatakan HTTP Preview merupakan URL hosted terautentikasi yang dapat dipakai pada mobile, bukan URL localhost di HP. Ini memberi origin berbeda dari GitHub Pages produksi; hostname yang benar tetap harus diperiksa setelah URL tersedia.

Saat ini `portals: []`. Langkah yang diusulkan, belum dilakukan:

1. Setelah ada persetujuan terpisah untuk menyiapkan preview, pemilik menambahkan port **3000** di **Edit Environment → HTTP Previews → Apply to this chat**.
2. Baca ulang status dan URL portal. Pastikan port bebas, lalu sajikan hanya aset aplikasi pada port 3000 dengan bind yang sesuai. Jangan menyajikan direktori backup pribadi, `.git`, seluruh workspace, atau laporan/fixture yang tidak diperlukan.
3. Verifikasi listener, respons HTML/CSS/JS, semua aset tambahan, CSP, akses login, `window.isSecureContext`, dan `navigator.locks.request` melalui URL HTTPS yang benar sebelum mengirim link. Penulisan V1.2 gagal secara aman tanpa secure context/Web Locks; kalkulator dan raw rescue tetap tersedia. Periksa `location.origin` di browser atau melalui pengujian; origin harus berbeda dari produksi dan tidak dibagi dengan aplikasi tak tepercaya.
4. Mulai dengan fixture sintetis. Salinan backup V1.1 diimpor lewat pemilih file Android dan tidak dimasukkan ke Git/repository, server root, log, atau paket preview. Backup asli produksi tetap tersimpan terpisah. Impor hanya salinan yang memang ingin diuji pada origin preview.
5. Setelah UAT dan persetujuan cleanup, hentikan server dan cabut portal HTTP Preview yang dipakai. Verifikasi link tidak lagi melayani app. Export data uji bila diperlukan; hapus data situs **origin preview saja** dari pengaturan Chrome bila ingin membersihkannya. Jangan menyentuh data situs produksi.

Biaya/dependensi: tidak membutuhkan akun hosting tambahan; bergantung pada Cloud environment aktif, autentikasi pemilik, koneksi internet, dan limit/biaya paket Cloud yang digunakan. Tidak ada janji biaya nol atau masa aktif tanpa batas. Menghentikan server tidak otomatis menghapus localStorage pada HP, dan preview tidak cocok untuk akses orang lain atau akses yang perlu bertahan di luar lifecycle Cloud.

### B. Alternatif: hosting statis preview dengan hostname khusus pada akun pemilik

Jika Cloud HTTP Preview tidak dapat dikonfigurasi atau diperlukan akses lebih lama, buat **proyek preview terpisah** di Cloudflare Pages atau Netlify (atau layanan Sites yang tersedia), dengan persetujuan deployment terpisah. Jangan menghubungkan atau mengubah proyek GitHub Pages produksi. Upload hanya bundle aset statis yang sudah direview; ini dapat dilakukan sebagai manual/direct deployment tanpa membuat PR. Untuk alur Git pilih feature branch saja setelah persetujuan commit/push, bukan main.

Pilih URL deployment dengan **hostname unik**, bukan sekadar path berbeda. Jika data backup pribadi akan diuji, prefer proteksi akses/login yang tersedia pada akun tersebut; fitur autentikasi dan biayanya harus diperiksa terlebih dahulu. Jangan menganggap URL acak atau `noindex` sebagai autentikasi. Static app tetap tidak memerlukan API runtime, tetapi penyedia hosting/CDN dan akun pemilik menjadi dependensi layanan.

Dokumentasi Cloudflare menyediakan URL preview berbasis hash, opsi Access, serta penghapusan preview. Free plan saat ditinjau mencantumkan 500 build per bulan; batas akun dan Access harus diperiksa sebelum dipilih. Dokumentasi Netlify menyediakan deployment manual/API serta URL individual; paket Free/paid memakai limit/credit sesuai akun. Tidak ada akun, pembayaran, deploy, atau biaya yang diotorisasi/dijalankan dalam audit ini. Referensi biaya harus diperiksa lagi pada saat eksekusi.

Setelah pengujian, export data uji yang ingin dipertahankan, hapus deployment/proyek preview dan alias terkait pada layanan, verifikasi hostname tidak lagi melayani aplikasi, lalu bersihkan data origin preview di Android bila diperlukan. Jangan mengandalkan retensi otomatis untuk mencabut akses; penghapusan host juga tidak menghapus file JSON yang sudah diunduh atau localStorage pada perangkat.

Sumber resmi yang dapat dibaca saat audit:

- [Cloudflare preview deployments](https://developers.cloudflare.com/pages/configuration/preview-deployments/)
- [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/)
- [Netlify create deploys](https://docs.netlify.com/deploy/create-deploys/)
- [Netlify plans](https://www.netlify.com/pricing/)
- [Netlify manage/delete deploys](https://docs.netlify.com/deploy/manage-deploys/manage-deploys-overview/)

### C. Fallback GitHack: hanya data sintetis

GitHack mudah untuk Android setelah commit/push feature branch yang diotorisasi, tetapi URL `rawcdn.githack.com/owner/repo/SHA/index.html` memakai origin CDN bersama. Mengganti branch, commit SHA, atau path **tidak** mengisolasi localStorage. Ini tidak memenuhi pilihan utama isolated-origin untuk salinan backup pribadi.

Gunakan hanya fixture sintetis dan jangan mengimpor backup pribadi pada origin bersama tersebut. GitHack juga melibatkan GitHub publik dan cache CDN. Menghapus branch tidak menjamin commit atau snapshot CDN dapat ditarik kembali. Karena pencabutan preview tidak dapat dijamin, GitHack tidak disarankan jika kontrol penghapusan atau data pribadi diperlukan. Audit ini tidak membuat commit, push, atau URL GitHack baru.

## Checklist UAT fisik Product Owner

Semua butir berikut **belum dijalankan**, bukan PASS.

- [ ] Catat URL/origin HTTPS, versi Chrome Android, model HP, lebar viewport aktual, dan orientasi. Pastikan origin berbeda dari produksi, login/proteksi sesuai rencana, serta data awal hanya sintetis.
- [ ] Uji 320/360/390/412 px dengan emulasi yang tersedia dan perangkat fisik yang relevan; jika HP tidak dapat menyediakan semua ukuran, tandai ukuran yang belum diuji. Screenshot hanya dari aplikasi yang benar-benar berhasil dibuka.
- [ ] Ukur/gulir apakah ada horizontal overflow pada Jurnal, editor dengan metadata terbuka, detail, compare, Cadangan, Tools, H001, dan referensi terbuka. Uji portrait/landscape, nama 120 karakter, notes panjang, metadata 200 karakter, dan URL/source title panjang.
- [ ] Besarkan teks hingga 200%; label nav boleh membungkus, tetapi tetap terbaca dan tidak bertumpuk. Isi terakhir dan footer tidak tertutup nav atau bar Simpan/Batal.
- [ ] Buka/tutup Bean Intelligence dan metadata editor. Kalkulator harus dapat dipakai tanpa membuka keduanya. Nilai apakah optional scientific info terlalu panjang atau membingungkan.
- [ ] Uji tiga mode hitung, tujuh preset, rasio custom, reset, koma/titik, field kosong, nol/negatif, non-angka, nilai sangat kecil/besar, serta perpindahan mode setelah hasil berubah. Target–aktual dan dosis tetap harus jelas.
- [ ] Dengan 15 g, target 225 ml, aktual 150 ml: lihat rasio aktual 1:10 dan selisih -75 ml. Coba aktual di atas target dan sama dengan target. Uji selisih kecil yang dibulatkan agar tidak menyesatkan.
- [ ] Pilih tombol target/aktual secara terpisah: hanya kopi dan air yang sesuai masuk ke resep baru, bisa diedit, belum tersimpan. Batalkan navigasi dari form kotor: seluruh isian tetap ada.
- [ ] Buka keyboard desimal, date picker, textarea, tombol Enter/Next/Back HP, dan address bar yang berubah tinggi. Field aktif, error, hasil, Simpan/Batal, dan nav tetap terjangkau.
- [ ] Dengan TalkBack/keyboard eksternal: urutan fokus logis, label terbaca, mode tersembunyi tidak fokus, summary dapat dibuka, source links menjelaskan tujuan, error terhubung, dan hasil tidak diumumkan berlebihan tiap digit.
- [ ] Uji semua roast level/species, missing vs unknown, future roast date, tanggal historis dan leap day. Tanggal kecil pemilih compare tidak terpotong dan kedua dropdown tetap sejajar.
- [ ] Isi H001 untuk V60 + medium + Arabica; bandingkan dengan metode/roast/species lain. Tiga kategori bukti/hipotesis/eksperimen harus terlihat jelas. Usulan tidak mengubah nilai apa pun, 21 hari bukan kedaluwarsa, dan satu parameter per percobaan tetap jelas.
- [ ] Buka ketujuh referensi; ringkasan/batas studi terbaca, link HTTPS terbuka di situs sumber secara eksplisit, dan halaman aplikasi tetap tersedia saat kembali.
- [ ] Uji Back/Forward dari Tools, editor, compare, backup dan dialog; tidak ada loop, kehilangan draft yang dibatalkan, atau data compare lama setelah restore.
- [ ] Pada origin preview saja, gunakan fixture/salinan V1.1 untuk aktivasi migrasi, batal aktivasi, export format 2, reload, dan restore. Verifikasi ID/history/skor/8 metadata dan snapshot. Kegagalan/quota/multi-tab memerlukan langkah recovery yang disetujui reviewer data; jangan menjadikan jurnal produksi sebagai alat uji.
- [ ] Setelah UAT, simpan hasil PASS/FAIL per butir, reproduksi bug, screenshot aktual, dan data uji yang perlu dipertahankan. Cleanup preview hanya setelah disetujui dan tanpa menghapus data produksi.

## Rekomendasi preview dari sudut mobile

**Go bersyarat untuk menyiapkan preview terisolasi berisi data sintetis setelah persetujuan terpisah, bukan Go produksi atau penerimaan visual.** Cloud owner-only HTTP Preview merupakan pilihan pertama setelah port tersedia dan akses diverifikasi. Bila blocker integritas data pada review utama belum diperbaiki, uji visual sintetis dapat dilakukan tanpa memakai backup produksi; penerimaan migrasi/backup tetap No-Go hingga cacat dan prosedur pemulihan terselesaikan. Android visual UAT dan browser accessibility tetap blocker penerimaan UI karena belum ada browser yang berhasil membuka aplikasi pada lingkungan ini.

## Acceptance criteria baseline: ID asli untuk UAT Product Owner

Semua baris di bawah **belum diuji pada Chrome Android**. Catat PASS/FAIL/BLOCKED, langkah, dan bukti aktual per ID. Tes otomatis/simulasi terkait dapat dilihat di RTM, bukan pengganti hasil ini.

| ID baseline | Langkah dan hasil yang diharapkan | Hasil PO |
| --- | --- | --- |
| TC-01 | Hitung Air: kopi 15 g, rasio 1:15 → air 225 ml | Belum diuji |
| TC-02 | Hitung Kopi: air 250 ml, rasio 1:15 → tampilan sekitar 16,67 g; presisi transfer tetap utuh | Belum diuji |
| TC-03 | Hitung Rasio: kopi 20 g, air 300 ml → 1:15 | Belum diuji |
| TC-04 | Kopi 15 g, target 225 ml, aktual 150 ml → aktual 1:10, selisih −75 ml; target tetap jelas | Belum diuji |
| TC-05 | Input 11,8 dan 11.8 menghasilkan hitungan yang sama | Belum diuji |
| TC-06 | Nol/negatif pada input aktif ditolak tanpa perubahan jurnal | Belum diuji |
| TC-07 | Teks campuran, NaN/Infinity, overflow/underflow ditolak; tidak ada hasil NaN/Infinity | Belum diuji |
| TC-08 | Kosongkan input wajib: hasil/use button tidak menyesatkan; aktual kosong tetap boleh | Belum diuji |
| TC-09 | Preset 1:17 dengan kopi 15 g → 255 ml | Belum diuji |
| TC-10 | Reset → Hitung Air, 15 g, 1:15, 225 ml; aktual kosong | Belum diuji |
| TC-11 | Pilih target/aktual secara eksplisit → kopi/air yang sesuai pada resep baru; editable, belum tersimpan | Belum diuji |
| TC-12 | Buat/edit/duplikasi dari versi lama/reload: ID, nomor, skor, parameter, dan versi lain tetap sesuai | Belum diuji |
| TC-13 | Impor salinan format 1 V1.0/V1.1 → nilai lama utuh; ekspor format 2 dan restore pada origin uji | Belum diuji |
| TC-14 | Tidak ada horizontal overflow pada lebar yang benar-benar tersedia/diuji; 320/360/390/412 yang belum tersedia tetap pending | Belum diuji |
| TC-15 | Back/Forward, tombol kembali, pindah menu, dialog form kotor: Batal mempertahankan isian | Belum diuji |
| TC-16 | Pakai seluruh kalkulator tanpa mengisi atau membuka Bean Intelligence | Belum diuji |
| TC-17 | Jelajahi H001: tidak ada input kalkulator/resep atau data tersimpan yang berubah otomatis | Belum diuji |

## UAT tambahan setelah perbaikan review

- [ ] **QR-U01 — Rencana saat mode berubah:** 15 g × 17 → 255 ml; pindah Air → Kopi → Rasio → Air tetap merepresentasikan rencana itu. Uji juga 250/15 dan input invalid yang harus tetap dapat diperbaiki.
- [ ] **QR-U02 — Angka kecil:** nilai positif di bawah 0,01 ditandai `<0,01`, rasio `1:(<0,01)`. Aktual 224,999 versus target 225 memberi selisih negatif kecil tanpa `-0 ml`; hasil internal yang ditransfer tetap utuh.
- [ ] **QR-U03 — Metadata lengkap:** simpan delapan field; edit satu tanpa mengubah lainnya; duplikasi V1 saat V2 ada; export/restore dan bandingkan 28 atribut. Lima roast level + unknown dan enam species tetap berbeda dari kosong.
- [ ] **QR-U04 — Tanggal:** umur historis memakai tanggal seduh, bukan hari ini; roast future ditolak; tanpa tanggal umur tidak ditebak. Leap day dan nilai legacy tahun 0000 dipertahankan lewat fallback teks bila native date picker tidak mendukungnya.
- [ ] **QR-U05 — Batas ilmiah:** H001 hanya untuk V60 + medium + Arabica yang dipilih jelas. Ganti roast/species/metode, processing/storage, dan acuan freshness: tidak ada koreksi otomatis, tidak ada kedaluwarsa 21 hari. Pisahkan fakta dan usulan.
- [ ] **QR-U06 — Format/aktivasi:** tutup tab lama; buka fixture format 1, batal lalu setujui aktivasi. Primary tidak berubah sebelum konfirmasi; snapshot raw lengkap tersedia, ID/history tetap utuh, aktivasi ulang tidak menulis ulang.
- [ ] **QR-U07 — Snapshot berbeda:** uji di origin sintetis yang sudah memiliki snapshot lain; migrasi berhasil ke slot bernomor tanpa overwrite. Setiap snapshot dapat diunduh sebagai JSON asli dan dibaca ulang dengan aplikasi yang sesuai.
- [ ] **QR-U08 — Dua tab V1.2:** gunakan dua tab preview HTTPS dengan Web Locks; simpan perubahan pada tab A, lalu coba simpan/restore dari tab B yang stale. Penulisan B ditolak sampai reload dan perubahan A tetap ada. Kode V1.1 tidak ikut lock; jangan menguji race itu pada origin/data produksi.
- [ ] **QR-U09 — Lock/queue/error:** bila lock tidak tersedia/ditolak, isian tetap ada dan tidak ada primary write. Saat menunggu lock, form/navigasi tidak dapat mengganti draft yang sedang disimpan. Quota/blocked storage dan race injection sudah diuji sintetis; hasil browser teknis tetap perlu dilengkapi ketika alat tersedia.
- [ ] **QR-U10 — Freshness ekspor:** tab stale tidak mengunduh backup dari memori lama. Reload untuk backup standar; raw rescue membaca primary terkini. Timestamp hanya menyatakan unduhan dimulai.
- [ ] **QR-U11 — Batas ukuran:** backup standar UTF-8 ≤5 MiB dapat direstore; lebih besar diblokir dengan pesan dan raw rescue tetap tersedia. Raw >5 MiB belum dapat diimpor lewat UI; ini bukan backup standar yang dinyatakan lulus round-trip.
- [ ] **QR-U12 — Recovery:** uji hanya dengan data sintetis/salinan pada origin terpisah. Simpan raw dan snapshot sebelum tindakan pemulihan. Konflik setelah write harus menyebabkan reload, bukan rollback otomatis. Ikuti runbook dalam laporan review.

Pengguna yang hanya memiliki satu HP cukup mencatat viewport/perangkat yang benar-benar diuji. Ukuran lain, emulasi empat viewport, quota injection, dan pengujian race teknis tetap **pending** bila tidak dapat dilakukan; tidak perlu laptop untuk menyelesaikan alur UAT yang tersedia melalui URL HTTPS.
