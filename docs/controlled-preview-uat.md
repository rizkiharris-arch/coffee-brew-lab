# Coffee Brew Lab V1.2 — UAT preview terkontrol

Gunakan Chrome Android atau browser desktop melalui URL HTTPS preview yang benar-benar sudah diverifikasi. **Dokumen ini tidak menyatakan preview sudah tersedia.** Origin harus terpisah dari produksi; pilih akses terautentikasi bila tersedia. Jangan memakai jurnal produksi untuk latihan ini.

Semua kotak di bawah **belum diuji PO**. Untuk setiap kelompok, catat PASS/FAIL/BLOCKED, perangkat/versi browser, tanggal, hasil aktual, dan screenshot bila halaman memang berhasil dibuka. Tes Node/DOM simulasi bukan UAT visual.

## Mulai dari data sintetis

Unduh ke Downloads:

- [Format 2 lengkap — 2 resep, 3 versi](../tests/fixtures/uat/synthetic-schema2-journal.json).
- [Format 1 lengkap — 2 resep, 3 versi](../tests/fixtures/uat/synthetic-schema1-journal.json).
- [Format 1 satu versi — untuk regresi compare](../tests/fixtures/uat/synthetic-schema1-single-version.json).
- [Sengaja invalid — roasting setelah brewing](../tests/fixtures/uat/synthetic-invalid-roast-after-brew.json).
- [Nilai acuan, ID, tanggal, dan provenance fixture](../tests/fixtures/uat/README.md).

Jika tautan dibuka melalui GitHub, gunakan Raw/Download untuk menyimpan JSON. Impor hanya pada **Cadangan di origin preview**, setelah membaca konfirmasi penggantian seluruh jurnal. Mulai dengan fixture format 2. Jangan memasukkan data pribadi ke GitHub atau GitHack; SHA/path GitHack berbeda tetap memakai origin CDN bersama.

Simpan/restore/migrasi V1.2 membutuhkan secure context dan Web Locks. Jika dukungan itu tidak tersedia, write harus ditolak tanpa mengubah data; kalkulator, pembacaan, dan raw rescue tetap dapat dipakai.

## 1. Regresi dasar Jurnal

- [ ] Impor format 2 lengkap. **Harapan:** 2 kartu resep, total 3 versi; V60 V1/V2 dan cold brew V1 dapat dibuka.
- [ ] Edit V1, kemudian buat versi baru dari V1 ketika V2 tersedia. **Harapan:** edit mempertahankan ID/nomor; duplikasi menyalin V1 yang dipilih dan memakai nomor tertinggi + 1. V2 tidak berubah.
- [ ] Kosongkan satu skor lalu simpan/reload. **Harapan:** tetap belum dinilai, bukan nol; overall tidak dirata-ratakan. Uji kopi/air dan cold brew 12 jam.
- [ ] Buka compare V60, lalu pulihkan fixture satu versi dan gunakan Back/Forward. **Harapan:** history lama menuju detail V1 yang tersedia; V2/pilihan/hasil compare lama tidak muncul. History ke cold brew yang sudah tidak ada kembali ke Jurnal.

## 2. Brew Calculator

- [ ] Hitung Air: 15 g × 1:15 → **225 ml**. Preset 1:17 → **255 ml**. Custom 1:14,5 → **217,5 ml**.
- [ ] Hitung Kopi: 250 ml ÷ 15 → tampilan **16,67 g**, dengan presisi internal tetap utuh.
- [ ] Hitung Rasio: 20 g dan 300 ml → **1:15**. Input `11,8` dan `11.8` harus setara.
- [ ] Sesudah 15 g × 17 → 255 ml, pindah Air → Kopi → Rasio → Air. **Harapan:** rencana tetap 15 g/255 ml/1:17, bukan memakai angka tersembunyi lama.
- [ ] Coba kosong, 0, negatif, teks campuran dan angka terlalu besar/kecil. **Harapan:** error jelas, tidak ada NaN/Infinity atau tombol transfer valid palsu. Nilai positif kecil memakai penanda `<0,01`, bukan nol yang menyesatkan.
- [ ] Reset. **Harapan:** Hitung Air, 15 g, rasio 1:15, target 225 ml, aktual kosong. Kalkulator tetap bekerja tanpa membuka Bean Intelligence.

## 3. Target versus aktual

- [ ] Kopi 15 g, target 225 ml, aktual 150 ml. **Harapan:** rasio target 1:15, aktual **1:10**, deviasi **−75 ml**, dosis kopi tetap.
- [ ] Aktual 240 ml → **1:16 / +15 ml**; aktual 225 ml → deviasi **0 ml**. Aktual 224,999 ml → deviasi negatif kecil, bukan `-0 ml`.
- [ ] Kosongkan aktual. **Harapan:** hasil aktual tidak dibuat-buat dan tombol memakai aktual nonaktif. Target tidak berubah.

## 4. Prefill resep

- [ ] Pilih **Pakai target ke resep baru** dan ulangi dengan **Pakai aktual ke resep baru**. **Harapan:** kopi sama; air sesuai tombol yang dipilih. Nama/kategori masih perlu diisi; nilai editable; belum ada resep tersimpan otomatis.
- [ ] Pakai hasil 250/15. **Harapan:** input resep membawa hasil presisi penuh, bukan sekadar 16,67 yang ditampilkan. Metadata Tools tidak ikut disalin diam-diam.
- [ ] Dari form kotor coba pindah menu/Back, pilih Batal. **Harapan:** seluruh isian tetap ada. Hanya persetujuan Buang yang meninggalkannya.

## 5. Metadata biji

- [ ] Buka metadata V60 V1 dari fixture format 2. **Harapan:** delapan field terlihat: roast date/level, species, processing, opening date, storage, grinder, setting.
- [ ] Ubah satu field, simpan/reload, duplikasi versi lama, export/restore. **Harapan:** field lain, skor dan ID lama tetap utuh; duplikasi menyalin metadata versi yang dipilih.
- [ ] Uji light/light-medium/medium/medium-dark/dark/unknown serta pilihan species. **Harapan:** unknown eksplisit berbeda dari belum dicatat. Ukuran giling lama terpisah dari setting grinder.
- [ ] Bandingkan V1/V2. **Harapan:** 19 atribut lama ditambah 8 metadata dan umur roasting (28 baris pada filter Semua); filter Berbeda tetap benar.

## 6. Perhitungan umur roasting

- [ ] V60 V1 harus **23 hari**, V2 **24 hari**, cold brew **13 hari**, termasuk bila dibuka setelah 3 Desember 2026. **Harapan:** tanggal seduh versi dipakai, bukan tanggal sekarang.
- [ ] Kosongkan roast date atau brew date. **Harapan:** umur belum diketahui, bukan perkiraan. Planning Tools default tanggal lokal hari ini dan dapat diubah.
- [ ] Impor fixture invalid. **Harapan:** ditolak karena roast 4 Desember melewati brew 3 Desember; jurnal saat ini tidak berubah.
- [ ] Pada resep uji gunakan roast `2024-02-28`, brew `2024-03-01`. **Harapan:** **2 hari**. Untuk tanggal legacy tahun 0000 yang diterima backup, editor tidak boleh mengosongkan nilai; fallback teks dapat muncul.

## 7. Scientific Knowledge Base

- [ ] Buka Bean Intelligence dan ketujuh referensi. **Harapan:** ID, klaim, penjelasan, metode, batas, judul/tahun, URL dan tanggal review terbaca; artikel penuh versus abstrak-only dibedakan.
- [ ] Masukkan metadata lalu lihat konteks. **Harapan:** sumber relevan ditampilkan tanpa menilai rasa atau memberi koreksi angka dari usia/processing/storage.
- [ ] Buka tautan sumber secara eksplisit. **Harapan:** HTTPS pada situs lain; kembali ke jurnal tidak menghilangkan isian. Catat link yang gagal dibuka; jangan menandai sukses tanpa akses nyata. Full text KB-004/005/006 masih pending external verification pada review.

## 8. H001

- [ ] Pilih metode **V60** secara eksplisit, roast **medium**, species **Arabica**, tanggal fixture, rasio baseline 1:15 dan suhu baseline 92°C. Tekan eksplorasi. **Harapan:** kategori Hipotesis pribadi/Bukti ilmiah/Usulan eksperimen jelas; contoh usulan **1:13**, **94°C**, dan langkah kecil lebih halus ditandai eksperimen, satu parameter per percobaan.
- [ ] Ganti metode lain, roast lain, blend/unknown. **Harapan:** usulan H001 tidak diterapkan pada konteks itu. Nama alat Hario V60 di jurnal tidak menggantikan pemilihan metode eksplisit.
- [ ] Ganti acuan 21 hari, processing dan storage. **Harapan:** 21 hari bukan kedaluwarsa atau trigger ilmiah; tidak ada angka kalkulator/resep yang berubah otomatis. Suhu +2°C yang melampaui batas eksperimen tidak dipaksa/clamp.

## 9. Migrasi primary schema 1 → schema 2

**Bedakan dari impor:** memilih file format 1 lewat Cadangan V1.2 langsung menormalisasi data menjadi format 2. Itu menguji kompatibilitas importer, **bukan** aktivasi primary lama.

- [ ] **Persiapan teknis terpisah:** setelah preview HTTPS terisolasi disetujui dan tersedia, petugas teknis menyiapkan primary sintetis schema 1 dari fixture pada origin uji yang belum berisi schema 2, sebelum aplikasi dimuat. Gunakan browser automation/alat origin yang disetujui; tidak ada seeding otomatis atau fitur aplikasi baru. Jika alat ini belum tersedia, tandai **BLOCKED**, jangan meminta PO Android mengedit localStorage atau menghapus produksi.
- [ ] Buka primary fixture schema 1. **Harapan:** catatan terbaca, primary belum ditulis ulang; aktivasi diperlukan sebelum save/restore. Batal aktivasi tidak mengubah raw.
- [ ] Tutup tab lama, setujui aktivasi. **Harapan:** schema 2 aktif, snapshot raw byte-for-byte tersedia, 2 resep/3 versi/semua ID/skor/parameter utuh. Metadata yang belum ada tetap kosong.
- [ ] Reload/aktivasi ulang dan kasus snapshot berbeda. **Harapan:** tidak membuat versi atau menulis ulang data identik; snapshot berbeda memakai slot bernomor tanpa menimpa lama. Semua snapshot dapat diunduh sebagai JSON asli.

## 10. Export dan restore

- [ ] Export format 2, periksa file nyata di Downloads, lalu restore pada origin uji. **Harapan:** jumlah, ID, history, skor, parameter dan seluruh metadata sama.
- [ ] Import format 1 lengkap dan fixture satu versi. **Harapan:** nilai lama utuh; ekspor berikutnya format 2. Ringkasan memperingatkan bahwa format 1 tidak membawa metadata dan restore mengganti seluruh jurnal.
- [ ] Batalkan restore serta coba JSON invalid/field asing. **Harapan:** tidak ada penggantian data. V1.1 menolak format 2; rollback kode tidak membuat data format 2 kompatibel.
- [ ] Cadangan standar dibatasi UTF-8 **5 MiB**. **Harapan:** file lebih besar tidak disebut backup standar yang siap restore; raw rescue tetap utuh tetapi raw >5 MiB belum dapat diimpor biasa. Jangan memotong JSON atau mengubah schema untuk memaksa impor.

## 11. Mobile usability

- [ ] Uji Jurnal, Tools, editor metadata, detail, compare, Cadangan dan referensi terbuka. **Harapan:** tidak ada horizontal overflow, teks/tombol tidak terpotong, target/aktual jelas, disclosure opsional tidak menghalangi kalkulator.
- [ ] Uji portrait/landscape, keyboard desimal/date/textarea, address bar berubah, teks 200%, nama/catatan panjang, Back/Forward dan TalkBack bila tersedia. **Harapan:** fokus/error/field terakhir/Simpan/Batal/nav tetap terjangkau; field mode tersembunyi tidak menerima fokus.
- [ ] Catat viewport yang benar-benar diuji. Target review adalah **320/360/390/412 px**. Satu HP tidak wajib dapat menghasilkan semua ukuran; ukuran yang belum tersedia tetap **pending**, bukan PASS otomatis.

## 12. Integritas data dan multi-tab

- [ ] Dua tab **V1.2** pada preview HTTPS: muat data yang sama; simpan dari A, lalu simpan/restore/ekspor dari B yang stale. **Harapan:** B ditolak sampai reload; data A tidak ditimpa. Raw rescue membaca primary terkini.
- [ ] Saat antre write, coba perpindahan menu/transfer/form lain. **Harapan:** draft yang sedang disimpan tidak diganti. Kegagalan lock/readback tidak menghapus isian atau melakukan rollback otomatis.
- [ ] **Tes teknis sintetis:** quota/blocked storage, lock tak tersedia/ditolak, konflik pascawrite dan raw rusak diuji oleh suite otomatis. Bukti browser nyata tetap pending bila alat tidak tersedia; jangan mengisi quota produksi untuk mencoba kasus ini.
- [ ] Tutup seluruh tab V1.1 sebelum latihan migrasi. **Batas:** kode lama yang tidak mengikuti Web Locks tidak dapat dijamin aman terhadap race. Snapshot bukan backup perubahan pascamigrasi; amankan format 2 sebelum memilih pemulihan format 1.

## Selesai dan cleanup

Laporkan hasil per kelompok dan jangan merge/deploy produksi. Unduh data uji yang ingin dipertahankan. Penghentian server, pencabutan portal/deployment preview, serta pembersihan data **origin preview saja** dilakukan sesuai persetujuan cleanup; jangan menyentuh data situs produksi. Menghapus branch GitHub tidak menjamin cache GitHack hilang.

Panduan lebih rinci: [strategi preview dan UAT](android-uat-and-preview.md), [recovery/rollback dan blockers](pre-release-quality-review.md), [RTM baseline TC-01–TC-17](requirement-traceability.md).
