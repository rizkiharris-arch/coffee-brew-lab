# Coffee Brew Lab V1.2 — Requirement Traceability Matrix

Tanggal review: **3 Desember 2026**. Branch lokal: `feature/v1.2-brew-calculator`. Baseline produksi yang diperiksa: `2c3c8fad6e796829d1be292b99f0697df52354d1` (V1.1). Dokumen ini menelusuri **Brew Calculator Baseline Specification** dan **Bean Intelligence & Scientific Knowledge Base Addendum**, termasuk desain migrasi format 2 yang telah disetujui Product Owner. Ini bukan persetujuan rilis.

## Cara membaca hasil

- **Terpenuhi otomatis**: perilaku memiliki bukti tes unit atau integrasi simulasi yang lulus. Ini tidak menyatakan penerimaan visual oleh Product Owner.
- **Sebagian**: implementasi ada, tetapi bukti belum mencakup seluruh requirement atau ada batas teknis yang masih terbuka.
- **Menunggu browser/PO**: perlu pengujian browser/perangkat fisik atau keputusan Product Owner.
- **Menunggu audit sumber**: struktur dan isi lokal ada; penyelarasan klaim dengan publikasi harus mengikuti audit eksternal per sumber.
- **Terblokir**: ada temuan yang perlu diselesaikan atau pembatasan yang perlu disepakati sebelum requirement dinyatakan terpenuhi.

**Snapshot awal review:** perintah `node --test --test-isolation=none --test-reporter=tap tests/*.test.js` dijalankan ulang dan menghasilkan **97/97 lulus**, 0 gagal, 0 dilewati. Suite terdiri dari 16 kompatibilitas, 14 kalkulator, 12 Bean Intelligence, 4 Knowledge Base, 11 persistensi metadata, 22 navigasi/integrasi UI simulasi, dan 18 migrasi. Angka ini adalah baseline sebelum perbaikan pre-release. **Verifikasi akhir setelah perbaikan: 115/115 lulus**, 0 gagal, 0 dilewati, dijalankan ulang saat rekonsiliasi matriks ini. Komposisi akhir: 16 kompatibilitas, 14 kalkulator, 12 Bean Intelligence, 4 KB, 11 persistensi metadata, 32 navigasi/integrasi aplikasi simulasi, 20 migrasi, dan 6 event UI Brew Tools simulasi. Delapan file tes dijalankan. Tes tambahan menutup cacat mode switching, tampilan angka sangat kecil, penulisan terkoordinasi V1.2, pemulihan snapshot berbeda, ekspor stale/oversized, dan native-date sanitization.

Tes navigasi memakai stub DOM/history; tes migrasi memakai storage sintetis. **Tidak ada visual UAT V1.2 yang lulus:** Satu percobaan Chromium pada review ini gagal saat startup dengan `setsockopt: Operation not permitted`, sebelum halaman dimuat; tidak ada screenshot atau assertion browser yang berjalan. Pemeriksaan CSS atau tes simulasi tidak membuktikan tidak adanya overflow pada Android.

Kode tes pendek pada matriks merujuk judul persis dalam katalog di akhir dokumen. `CHECK-CSP` adalah pemeriksaan read-only yang membandingkan meta CSP `index.html` dengan `git show HEAD:index.html`; hasil saat penyusunan matriks: **PASS**. Fixture `tests/fixtures/v1-core.cjs` juga dibandingkan dengan HEAD dan tidak berubah.

## A. Brew Calculator dan integrasi resep

| Requirement ID | Requirement yang ditelusuri | Implementasi: file / fungsi | Test case dan hasil | Batas / pekerjaan tersisa | Status penerimaan |
| --- | --- | --- | --- | --- | --- |
| FR-01 | Menu navigasi Brew Tools baru | `index.html` nav `data-nav="tools"`; `app.js` `navigate()`, `showView()`, `restoreRoute()` | NAV-TOOLS **PASS** | Penempatan, keterbacaan empat menu, dan touch target perlu Android | Sebagian; menunggu browser/PO |
| FR-02 / TC-01 | Air = kopi × penyebut rasio; 15 g × 15 = 225 ml | `brew-calculator.js` `calculate()` mode `water` | CAL-01 **PASS** | Jalur klik/input pada UI belum diuji browser | Terpenuhi otomatis; UI menunggu |
| FR-03 / TC-02 | Kopi = air ÷ penyebut rasio; 250/15 ≈ 16,67 g | `brew-calculator.js` `calculate()` mode `coffee`; UI mode handoff | CAL-02, UI-MODE, UI-PRECISION **PASS** | Precision internal dan rencana dipertahankan lintas mode; jalur browser fisik belum diuji | Terpenuhi otomatis/simulasi; browser menunggu |
| FR-04 / TC-03 | Rasio = air ÷ kopi; 20 g/300 ml = 1:15 | `brew-calculator.js` `calculate()` mode `ratio`; `brew-tools-ui.js` `configureMode()`, listener `tools-mode` change | CAL-03, UI-MODE, UI-INVALID-MODE **PASS** | Mode switching diuji dengan urutan event input→change simulasi, bukan native browser | Terpenuhi otomatis/simulasi; browser menunggu |
| FR-05a / TC-04 | Actual water opsional; dosis kopi tetap; rasio aktual dari dosis itu | `brew-calculator.js` `calculate()`; `brew-tools-ui.js` `renderResult()` | CAL-04, CAL-ACTUAL-COFFEE **PASS** | Label target/aktual dan pemahaman pengguna perlu UAT | Terpenuhi otomatis; UI menunggu |
| FR-05b | Deviasi air bertanda = aktual − target, termasuk negatif/nol/positif | `brew-calculator.js` `calculate()`; `brew-tools-ui.js` `renderResult()`, `formatDeviation()` | CAL-04, UI-TINY-DEVIATION **PASS** | Deviasi kecil memakai ±<0,01 dan tidak tampil sebagai −0; keterbacaan Android belum dinilai | Terpenuhi otomatis/simulasi; UI menunggu |
| FR-05c | Target-versus-actual hanya kalkulator; tidak menambah persistent target fields | `brew-tools-ui.js` state `result`; `app.js` `useCalculatedRecipe()`, `VERSION_KEYS`, `normalizeData()` | NAV-TRANSFER-TARGET, NAV-TRANSFER-ACTUAL, META-STRICT **PASS**; inspeksi schema | Hanya nilai yang dipilih menjadi `coffeeGrams`/`waterMl`; tidak ada riwayat target/aktual tersimpan | Terpenuhi otomatis |
| FR-06a / TC-11 | Tombol eksplisit memakai target atau aktual ke resep baru | `brew-tools-ui.js` `useRecipe()`; `app.js` `useCalculatedRecipe()` | NAV-TRANSFER-TARGET, NAV-TRANSFER-ACTUAL **PASS** | Event tombol asli belum dijalankan browser | Sebagian; menunggu browser/PO |
| FR-06b | Prefill field konvensional; tetap editable; tidak otomatis menyimpan | `app.js` `useCalculatedRecipe()`, `editableDecimal()`, `openEditor()` | NAV-TRANSFER-TARGET, NAV-TRANSFER-ACTUAL, NAV-INVALID-TRANSFER, NAV-DECIMAL **PASS** | Simulasi membuktikan state dirty dan tidak ada akses storage; perlu interaksi keyboard Android | Terpenuhi otomatis; UI menunggu |
| FR-06c / TC-15 | Pertahankan perlindungan form belum disimpan | `app.js` `canLeave()`, `ask()`, `navigate()`, `onHistoryChange()` | NAV-CANCEL, NAV-DISCARD **PASS** | Tes memanggil dialog dan route nyata dengan stub; Back perangkat/dialog cepat belum browser | Sebagian; menunggu browser/PO |
| FR-07 / TC-09 | Preset 1:8, 10, 12, 15, 16, 17, 18 dan custom | `brew-calculator.js` `PRESETS`; `brew-tools-ui.js` loop preset / `calculate()`, `configureMode()` | CAL-09, UI-MODE **PASS** | Rencana rasio dan disabled preset mode rasio diuji simulasi; klik preset fisik belum browser | Terpenuhi otomatis/simulasi; UI menunggu |
| FR-08 / TC-10 | Reset: mode water, 15 g, 1:15, 225 ml, aktual kosong | `brew-calculator.js` `DEFAULTS`; `brew-tools-ui.js` listener `tools-reset` | CAL-10, UI-RESET **PASS** | Reset dijalankan pada controls/event handler mount asli dengan DOM simulasi; belum browser | Terpenuhi otomatis/simulasi; browser menunggu |
| FR-09a / TC-05 | Input koma/titik menghasilkan angka yang sama | `brew-calculator.js` `positive()`; `app.js` `parseDecimal()` | CAL-05, COMP-NUMERIC **PASS** | Keyboard desimal Android belum diuji | Terpenuhi otomatis; UI menunggu |
| FR-09b | Maksimal dua desimal pada UI; precision internal tidak dipotong | `brew-tools-ui.js` formatter, `renderResult()`, `inputDecimal()`; `app.js` `editableDecimal()` | CAL-02, NAV-TRANSFER-TARGET, NAV-DECIMAL, UI-PRECISION, UI-TINY-VALUE, UI-TINY-DEVIATION **PASS** | Nilai positif di bawah presisi tampil <0,01; deviasi bertanda tidak menjadi −0; rendering aktual belum browser | Terpenuhi otomatis/simulasi; browser menunggu |
| FR-10a / TC-06 | Tolak nol dan negatif | `brew-calculator.js` `positive()`, `computed()` | CAL-06 **PASS** | Berlaku untuk field yang dipakai pada mode aktif; actual kosong tetap tidak diketahui | Terpenuhi otomatis |
| FR-10b / TC-07 | Tolak non-numeric, non-finite, overflow/underflow; cegah pembagian nol | `brew-calculator.js` `positive()`, `computed()`, `calculate()` | CAL-07, CAL-BOUNDS, CAL-MODE **PASS** | Tidak mengganti aturan parameter resep historis V1.1 dengan batas eksperimen H001 | Terpenuhi otomatis |
| FR-10c / TC-08 | Input kosong tidak menghasilkan hasil menyesatkan, NaN atau Infinity | `brew-calculator.js` `positive()`; `brew-tools-ui.js` `calculate()`, `renderResult()` | CAL-08, CAL-BOUNDS **PASS** | Pesan/hasil kosong pada UI belum browser; hasil lama disembunyikan saat invalid menurut inspeksi | Terpenuhi otomatis; UI menunggu |
| FR-10d | Validasi bahasa Indonesia, label field dan fokus error jelas | `brew-calculator.js` `CalculatorError`; `brew-tools-ui.js` `reportError()`, `clearError()` | CAL-06/07/08 memeriksa error + field; inspeksi `aria-invalid`/`aria-describedby` | TalkBack, fokus aktual, serta pesan live-region belum diuji | Sebagian; menunggu browser/PO |
| CAL-INDEPENDENT / TC-16 | Kalkulator dapat dipakai tanpa Bean Intelligence atau metadata | `brew-calculator.js` factory / `calculate()`; `brew-tools-ui.js` kalkulator dan panel `<details>` terpisah | CAL-16 **PASS** | Tes core dapat bekerja tanpa DOM/storage/Bean; UI penuh tetap memuat modul Bean lokal | Terpenuhi otomatis; UI menunggu |

## B. Metadata biji dan tanggal

Semua field berada pada `version.beanMetadata` dan bersifat opsional. Tidak ada field lama `grind`, `beans`, `tool`, `process`, atau skor yang diganti maknanya. `null`/belum diisi berbeda dari pilihan eksplisit `unknown`.

| Requirement ID | Requirement yang ditelusuri | Implementasi: file / fungsi | Test case dan hasil | Batas / pekerjaan tersisa | Status penerimaan |
| --- | --- | --- | --- | --- | --- |
| BM-01.1 | Roast date opsional | `bean-intelligence.js` `validateMetadata()` key `roastDate`; `app.js` `metadataFieldIds` | BEAN-FIELDS, BEAN-DATES, META-CREATE, META-ROUNDTRIP **PASS** | Date picker native Android belum diuji | Terpenuhi otomatis; UI menunggu |
| BM-01.2 | Roast level: light, light-medium, medium, medium-dark, dark, unknown | `bean-intelligence.js` `ROAST_LEVELS`, `validateMetadata()`; pilihan editor/Tools | BEAN-ROAST, META-ENUMS **PASS** | Label dan select native perlu UAT | Terpenuhi otomatis; UI menunggu |
| BM-01.3 | Species: Arabica, Robusta, Liberica, blend, other, unknown | `bean-intelligence.js` `SPECIES`, `validateMetadata()` | BEAN-FIELDS, META-ENUMS **PASS** | Penyimpanan memakai enum lowercase; UI label sesuai spesies | Terpenuhi otomatis; UI menunggu |
| BM-01.4 | Processing method opsional | `validateMetadata()` key `processingMethod`; `app.js` pemetaan form | BEAN-FIELDS, META-CREATE, META-ROUNDTRIP **PASS** | Teks dicatat tanpa menerjemahkan ke koreksi resep | Terpenuhi otomatis |
| BM-01.5 | Package opening date opsional | `validateMetadata()` key `packageOpeningDate`, `dayOrdinal()` | BEAN-FIELDS, BEAN-STRICT, META-ROUNDTRIP **PASS** | Tidak menambah asumsi tanggal pembukaan yang tidak diberikan | Terpenuhi otomatis; UI menunggu |
| BM-01.6 | Storage method opsional | `validateMetadata()` key `storageMethod` | BEAN-FIELDS, META-ROUNDTRIP, BEAN-NO-ADJUST **PASS** | Nama cara simpan bukan penilaian mutu/umur simpan numerik | Terpenuhi otomatis |
| BM-01.7 | Grinder identity opsional | `validateMetadata()` key `grinderIdentity` | BEAN-FIELDS, META-CREATE, META-ROUNDTRIP **PASS** | Tidak menebak grinder dari `grind` lama | Terpenuhi otomatis |
| BM-01.8 | Grinder setting opsional | `validateMetadata()` key `grinderSetting` | BEAN-FIELDS, META-CREATE, META-ROUNDTRIP **PASS** | Tidak ada konversi klik antargrinder | Terpenuhi otomatis |
| BM-02 | Umur historis memakai tanggal seduh versi, bukan hari ini | `bean-intelligence.js` `roastAgeDays()`; `app.js` `renderDetail()`, `compareVersions()`, `updateEditorRoastAge()` | BEAN-AGE, META-COMPARE **PASS** | `roastAgeDays` merupakan nilai turunan, tidak menyimpan umur yang basi | Terpenuhi otomatis; UI menunggu |
| BM-03 | Planning default tanggal lokal hari ini | `bean-intelligence.js` `localDate()`; `brew-tools-ui.js` `mount()` | BEAN-TIMEZONE **PASS** | Midnight saat panel sudah terbuka tidak otomatis mengganti rencana pengguna | Terpenuhi otomatis; UI menunggu |
| BM-04 | Missing date tetap unknown; roast date setelah brew date ditolak | `dayOrdinal()`, `roastAgeDays()`, `validateMetadata()`; `app.js` `readForm()` | BEAN-AGE, BEAN-DATES, META-INVALID, META-MISSING **PASS** | Jika salah satu tanggal hilang, umur tidak dibuat-buat | Terpenuhi otomatis |
| BM-05 | Leap year, batas zona waktu, tanggal valid, kompatibilitas tahun lama | `dayOrdinal()` memakai ordinal hari UTC; `app.js` `setDateInputValue()` fallback text untuk tanggal yang disanitasi native input | BEAN-LEAP, BEAN-TIMEZONE, META-YEAR-ZERO, NAV-YEAR-ZERO **PASS** | Tahun 0000 lama tidak hilang saat edit/save dalam simulasi sanitization; native Android tetap perlu diuji | Terpenuhi otomatis/simulasi; browser menunggu |
| BM-06 | Metadata ada pada editor, detail, dan compare | `index.html` `.bean-fields`; `app.js` `openEditor()`, `readForm()`, `renderDetail()`, `compareVersions()`, `renderCompare()` | META-CREATE, META-EDIT, META-COMPARE, NAV-COMPARE **PASS** untuk data dan render stub; inspeksi markup | Tampilan collapsed section, fokus error, dan 28 baris compare belum browser | Sebagian; menunggu browser/PO |
| BM-07 | Tidak menebak metadata; unknown hanya pilihan pengguna | `validateMetadata()` mengembalikan null untuk kosong dan mempertahankan unknown | BEAN-ROAST, BEAN-FIELDS, META-ENUMS, META-MISSING **PASS** | Tidak melakukan inferensi spesies/roast/metode dari nama resep bebas | Terpenuhi otomatis |
| BM-08 | Metadata bertahan pada edit dan duplikasi versi terpilih | `app.js` `updateVersion()`, `duplicateVersion()`, `validateVersion()` | META-EDIT, META-DUPLICATE **PASS** | Duplikasi dari versi lama diuji terpisah dari versi terbaru | Terpenuhi otomatis |

## C. Bean Intelligence, hipotesis, dan pengetahuan ilmiah

| Requirement ID | Requirement yang ditelusuri | Implementasi: file / fungsi | Test case dan hasil | Batas / pekerjaan tersisa | Status penerimaan |
| --- | --- | --- | --- | --- | --- |
| BI-01 | Bean Intelligence opsional dalam Brew Tools, terpisah dari hitungan | `brew-tools-ui.js` `mount()` panel `tools-bean-intelligence` | CAL-16 **PASS**; inspeksi struktur `<details>` | Buka/tutup panel dan beban baca perlu PO Android | Sebagian; menunggu browser/PO |
| BI-02 | Informasi kontekstual berdasarkan metadata yang tersedia | `brew-tools-ui.js` `renderBeanContext()` dipanggil eksplisit dari `explore()` | Inspeksi mapping metadata → KB-001/002/003/005/006/007 | Belum ada tes browser/DOM lengkap untuk kartu konteks; klaim mengikuti audit sumber independen | Sebagian |
| BI-03 | Tiga kategori: bukti ilmiah, usulan eksperimen, hipotesis pribadi | `bean-intelligence.js` `exploreHypothesis()` category/experimentCategory; `knowledge-base.js` evidenceCategory; tiga section UI | BEAN-H001, KB-SCOPE **PASS**; inspeksi headings | Pembedaan visual dan pemahaman pengguna belum UAT | Sebagian; menunggu browser/PO |
| BI-04 | Hipotesis tidak ditampilkan sebagai fakta mapan | `exploreHypothesis()` `warning`; UI section H001, eksperimen dan bukti | BEAN-H001, BEAN-GATING, BEAN-REFERENCE **PASS**; [audit sumber](scientific-reference-audit.md) | Ketujuh klaim sempit didukung pada bukti yang dibaca; tidak satu pun memvalidasi H001 sebagai aturan universal | Terpenuhi untuk guard dan batas klaim; PO membaca copy |
| H001-01 | Pengamatan pemilik dipertahankan sebagai hipotesis pribadi yang belum universal | `brew-tools-ui.js` `tools-hypothesis-title` dan uraian; `exploreHypothesis()` warning | BEAN-H001 **PASS**; inspeksi copy pemilik | Tidak mengklaim eksperimen pengguna telah memvalidasinya | Terpenuhi lewat inspeksi; PO membaca copy |
| H001-02 | Hanya V60 + Arabica + medium diketahui; bukan semua manual brew/roast lain | `bean-intelligence.js` `exploreHypothesis()` reasons/applicable | BEAN-H001, BEAN-GATING **PASS** | Pilihan metode eksplisit; `category:"manual"` atau nama alat tidak dianggap bukti V60 | Terpenuhi otomatis |
| H001-03 | Eksplorasi penyebut rasio baseline −2 | `exploreHypothesis()` ratioDenominator | BEAN-H001, BEAN-BOUNDS **PASS** | Baseline >2 diperlukan; usulan baca-saja, bukan optimum ilmiah | Terpenuhi otomatis |
| H001-04 | Eksplorasi suhu baseline +2°C dalam batas input valid | `exploreHypothesis()` temperatureC; `brew-tools-ui.js` `optionalTemperature()` | BEAN-H001, BEAN-BOUNDS **PASS** | Guard eksperimen 0 < suhu ≤100°C bukan matriks optimum atau perubahan validasi suhu resep historis | Terpenuhi otomatis; UI menunggu |
| H001-05 | Grind satu penyesuaian kecil lebih halus, tanpa mapping klik | `exploreHypothesis()` grindSuggestion | BEAN-H001 **PASS**; inspeksi teks | Langkah tergantung grinder; tidak mengarang skala klik | Terpenuhi otomatis |
| H001-06 | Referensi freshness awal 21 hari dapat dikonfigurasi; bukan expiry/trigger wajib | `exploreHypothesis()` freshnessReferenceDays/pastFreshnessReference; input Tools | BEAN-REFERENCE **PASS** | Umur bukan syarat tunggal rasio/suhu/grind ideal; H001 tidak dipicu otomatis setelah 21 hari | Terpenuhi otomatis; UI menunggu |
| H001-07 | Ubah satu parameter per percobaan | `exploreHypothesis()` warning; UI `tools-experiment-title` | BEAN-H001 **PASS** memeriksa warning; inspeksi copy | Aplikasi tidak memaksakan protokol eksperimen atau merekam hasil baru di luar scope | Terpenuhi lewat tes/inspeksi; PO membaca copy |
| BI-05 / TC-17 | Tidak otomatis menimpa input kalkulator atau parameter resep | Modul Bean pure; `brew-tools-ui.js` `explore()` hanya membangun output; `app.js` transfer eksplisit | BEAN-H001, BEAN-NO-ADJUST, NAV-TRANSFER-TARGET/ACTUAL **PASS** | Event UI lengkap dan perubahan input setelah eksplorasi perlu browser | Terpenuhi otomatis untuk core; UI menunggu |
| BI-06 | Processing/storage dicatat tanpa koreksi angka yang tidak didukung | `validateMetadata()`, `exploreHypothesis()`; `renderBeanContext()` | BEAN-NO-ADJUST **PASS** | Kartu konteks memberi informasi, tidak menilai mutu dari nama isian | Terpenuhi otomatis; alignment sumber menunggu |
| KB-STRUCT | Setiap entri: ID unik, claim, explanation, category, methods, limitations, sourceTitle, verified year, sourceUrl, reviewDate | `knowledge-base.js` `entries`; `brew-tools-ui.js` loop archive | KB-FIELDS, KB-SCOPE **PASS** | Tes field bukan bukti sumber benar; penulis/institusi disajikan pada audit ilmiah, tidak disyaratkan schema awal entri | Terpenuhi otomatis untuk struktur |
| KB-LOCAL | KB dipelihara lokal, tanpa API/dependency runtime | `knowledge-base.js` factory/export; script self-hosted `index.html` | KB-OFFLINE **PASS** | Membaca file lokal tidak menghubungi sumber; pembukaan tautan tetap butuh internet. Tidak ada jaminan first-load offline | Terpenuhi otomatis |
| KB-001 | Freshness dan degassing; sumber SCA | `knowledge-base.js` entry KB-001; `renderBeanContext()` | KB-FIELDS/KB-SCOPE **PASS**; [audit KB-001](scientific-reference-audit.md#kb-001): dukungan langsung | Artikel lengkap dan arsip tahun 2026 dibaca; komunikasi sains, bukan studi resep V60 | Klaim sempit terverifikasi; PO copy menunggu |
| KB-002 | Staling dan aroma; tinjauan SCA | Entry KB-002; `renderBeanContext()` | KB-FIELDS/KB-SCOPE **PASS**; [audit KB-002](scientific-reference-audit.md#kb-002): dukungan langsung | Artikel lengkap dibaca; suhu penyimpanan berbeda dari suhu air seduh dan tidak memberi rumus umur → resep | Klaim sempit terverifikasi; PO copy menunggu |
| KB-003 | Roast level dan kondisi hot/cold immersion | Entry KB-003; `renderBeanContext()` | KB-FIELDS/KB-SCOPE **PASS**; [audit KB-003](scientific-reference-audit.md#kb-003): dukungan langsung | Full text penerbit dibaca; hot/cold juga berbeda durasi, bukan isolasi +2°C atau optimum V60 | Klaim sempit terverifikasi; PO copy menunggu |
| KB-004 | Ratio, strength dan extraction pada full immersion | Entry KB-004; archive UI | KB-FIELDS/KB-SCOPE **PASS**; [audit KB-004](scientific-reference-audit.md#kb-004): dukungan langsung pada abstrak | Abstrak/metadata primer mendukung klaim sempit; **full text pending external verification**; akses canonical langsung terbatas tool | Diterima pada lingkup abstrak; verifikasi full text terbuka |
| KB-005 | Grinding dan suhu biji, bukan umur atau suhu air | Entry KB-005; `renderBeanContext()` | KB-FIELDS/KB-SCOPE **PASS**; [audit KB-005](scientific-reference-audit.md#kb-005): dukungan langsung pada abstrak | Metadata/abstrak repositori primer dibaca; **full text pending external verification**; tidak mendukung konversi klik / finer karena umur | Diterima pada lingkup abstrak; verifikasi full text terbuka |
| KB-006 | Penyimpanan dan freshness setelah kemasan dibuka | Entry KB-006; `renderBeanContext()` | KB-FIELDS/KB-SCOPE **PASS**; [audit KB-006](scientific-reference-audit.md#kb-006): dukungan langsung pada abstrak | Abstrak resmi ZHAW dibaca; **full text pending external verification**; tidak menggeneralisasi kondisi kemasan studi menjadi mutu storage pengguna | Diterima pada lingkup abstrak; verifikasi full text terbuka |
| KB-007 | Suhu pada strength/extraction terkontrol, termasuk koreksi penulis | Entry KB-007; `renderBeanContext()` dan correction link | KB-SCOPE **PASS**; [audit KB-007](scientific-reference-audit.md#kb-007): dukungan langsung | PDF paper lengkap dibaca; koreksi ditinjau lewat PubMed/indeks, teks koreksi langsung terbatas; hasil drip bersyarat bukan aturan umur +2°C | Klaim sempit terverifikasi; batas akses koreksi tetap dicatat |
| KB-NO-INVENT | Tidak mengarang citations/findings/confidence scores/matriks parameter | Tujuh entri statis; `exploreHypothesis()` terpisah | KB-FIELDS, KB-SCOPE, BEAN-H001 **PASS**; [audit independen tujuh sumber](scientific-reference-audit.md) | Tidak mengklaim full text semua sumber terbaca; keterbatasan metode dan akses dicatat per entri | Terpenuhi untuk klaim sempit dan guard; verifikasi lanjutan terbuka |

## D. Integritas data, migrasi dan kompatibilitas

| Requirement ID | Requirement yang ditelusuri | Implementasi: file / fungsi | Test case dan hasil | Batas / pekerjaan tersisa | Status penerimaan |
| --- | --- | --- | --- | --- | --- |
| MIG-01 | Audit normalisasi sebelum ekstensi; desain migrasi material disetujui PO | `app.js` `validateVersion()`, `normalizeData()`; `storage-migration.js` `migrateStorage()`; README migrasi | COMP-SHAPE, MIG-REAL **PASS**; persetujuan desain dalam percakapan | Normalisasi V1 sebelumnya membuang field ekstra; format 2 sengaja dipilih | Desain disetujui; penerimaan rilis belum |
| MIG-02 / TC-12 | Pertahankan semua IDs, nomor/history versi, skor, parameter dan teks lama | `preservesLegacy()`; `normalizeData()`, CRUD | MIG-VALUES, MIG-LOSS, MIG-MUTATION, COMP-EDIT/DUPLICATE, META-LEGACY **PASS** | Semua fixture sintetis, bukan data produksi pribadi | Terpenuhi otomatis |
| MIG-03 / TC-13 | Impor backup V1.0/V1.1 format 1 tanpa kehilangan nilai lama | `app.js` `parseBackup()`, `normalizeData()`; migrator | COMP-LEGACY-FULL/MINIMAL/EMPTY, META-LEGACY, MIG-REAL **PASS** | Import menghasilkan data format 2 di memori; aktivasi journal lama tetap eksplisit | Terpenuhi otomatis |
| MIG-04 | Backup V1.2 mempertahankan delapan metadata pada export/restore | `serializeBackup()`, `parseBackup()`, `validateVersion()` | META-ROUNDTRIP, META-ENUMS **PASS** | Unduhan/berkas Downloads dan file picker belum browser | Terpenuhi otomatis; browser menunggu |
| MIG-05 | Jangan silent downgrade/discard; aplikasi lama menolak format 2 | `normalizeData()` accepted schemas / `knownKeys()`; export selalu 2; copy Cadangan | COMP-LEGACY-FULL/MINIMAL/EMPTY, META-ROUNDTRIP, META-STRICT **PASS** | V1.0/V1.1 tidak bisa mengimpor backup format 2. Restore format 1 yang dikonfirmasi mengganti seluruh jurnal termasuk metadata | Terpenuhi otomatis; komunikasi PO menunggu |
| MIG-06 | Satu jurnal aktif pada key lama, schema 2; tidak menulis otomatis saat load | `app.js` `STORAGE_KEY`, `load()`, `activateV2()`, `persist()` | NAV-LOAD-LEGACY, NAV-CANCEL-MIGRATION **PASS** | Suffix `:v1` adalah namespace lama, bukan schema aktif; butuh aktivasi sebelum save/restore schema 1 aktif | Terpenuhi otomatis |
| MIG-07 | Migrasi idempotent | `migrateStorage()` path schema 2; `load()` | MIG-IDEMPOTENT, NAV-ACTIVATE **PASS** | Tidak menulis ulang snapshot atau primary saat membuka data format 2 yang valid | Terpenuhi otomatis |
| MIG-08 | Snapshot raw lengkap, immutable, recoverable dan dapat diunduh | `migrateStorage()` numbered recovery keys; `listRecoverySnapshots()`; `app.js` `renderBackup()` / handler `data-recovery-key` | MIG-VALUES, MIG-REUSE, MIG-RECOVERY-CONFLICT, MIG-NUMBERED, MIG-SNAPSHOT-LIMIT, NAV-RECOVERY-LIST **PASS** | Dead-end snapshot berbeda diperbaiki: raw identik dipakai ulang, raw berbeda mendapat suffix baru, setiap snapshot muncul sendiri di Cadangan. Batas 1000 snapshot gagal aman tanpa overwrite; unduhan fisik belum browser | Terpenuhi otomatis/simulasi; browser menunggu |
| MIG-09 | Migrasi gagal sebelum primary write tidak menimpa sumber valid | `migrateStorage()` validasi/expectedRaw; `app.js` `withJournalWrite()` exclusive lock | MIG-INVALID, MIG-LOSS, MIG-ROUNDTRIP, MIG-MUTATION, MIG-STALE, MIG-CONFLICT, NAV-QUEUE-MIGRATION **PASS** | V1.2 dikoordinasikan satu lock; historical V1.1 tidak ikut lock dan tetap merupakan batas keselamatan | Terpenuhi untuk penulis V1.2 dan kegagalan diuji; legacy residual tinggi |
| MIG-10 | Quota atau blocked storage aman | `migrateStorage()` error handling; `app.js` `activateV2()` catch | MIG-QUOTA, MIG-READ, MIG-SNAPSHOT-VERIFY, NAV-QUOTA-RECOVERY/PRIMARY **PASS** | Snapshot + data format 2 dapat perlu sekitar dua kali kapasitas; tidak menghapus snapshot/original untuk mencari ruang | Terpenuhi otomatis; UX kegagalan menunggu |
| MIG-11 | Corrupt storage aman; raw rescue dan restore eksplisit | `app.js` `load()`, `renderBackup()`, `persist()`, raw download handlers | NAV-CORRUPT-RESTORE **PASS**; COMP-INVALID, META-STRICT **PASS** | Recovery hanya boleh mengganti raw yang masih sama; blocked browser tidak menjamin unduhan dapat dimulai | Terpenuhi otomatis; browser menunggu |
| MIG-12 | Konflik yang terdeteksi tidak di-rollback otomatis; blokir ekspor state tak pasti | Migrator post-write check; `persist()` readback; `markUncertainWrite()`; `prepareStandardBackup()` | MIG-POST-CONFLICT, MIG-POST-READ, NAV-POST-CONFLICT, NAV-SAVE-INTERFERENCE, NAV-STALE-EXPORT **PASS** | Primary tidak dikembalikan otomatis setelah write; raw recovery membaca nilai primary terbaru, bukan memori stale | Terpenuhi otomatis/simulasi untuk konflik terdeteksi |
| MIG-13 | Beberapa tab tidak boleh diam-diam menimpa data migrasi | `app.js` `withJournalWrite()` memakai required exclusive `navigator.locks` untuk persist/restore/migration; expectedRaw checks + post-write readback | NAV-QUEUE-WRITES, NAV-QUEUE-MIGRATION, NAV-NO-LOCKS, NAV-LOCK-REJECT, NAV-STALE-WRITE **PASS** pada beberapa VM context | **Race dua penulis V1.2 ditutup lewat lock bersama; API hilang/insecure gagal aman. V1.1/historical code tidak mengikuti lock, sehingga jaminan mutlak lintas versi belum bisa dipenuhi. Tutup tab lama; residual HIGH untuk produksi. Actual Web Locks multi-tab browser belum diuji.** | **Sebagian; penulis V1.2 terkoordinasi, legacy/actual-browser gate terbuka** |
| MIG-14 | Unsupported schema/field ditolak, bukan dibuang | `app.js` `knownKeys()`, `normalizeData()`; `validateMetadata()` | COMP-INVALID, BEAN-STRICT, META-STRICT **PASS** | Format 1 yang berisi metadata V1.2 ditolak sebagai salah versi, termasuk sebelum normalisasi menghilangkannya | Terpenuhi otomatis |
| MIG-15 | Restore jelas mengganti seluruh data, tidak merge; metadata hilang dari format 1 dijelaskan | `app.js` `importFile()`, `restore()`, `ask()`; teks Cadangan | NAV-STALE-WRITE, NAV-CORRUPT-RESTORE **PASS** guard; inspeksi confirm/summary | File picker, cancel/confirm restore aktual belum browser; V1.2 tidak mengekspor downgrade | Sebagian; menunggu browser/PO |
| MIG-16 | Batas file 5 MiB, backup export/import konsisten, file async diganti tidak diproses stale | `app.js` `BACKUP_MAX_BYTES`, `importableBackupText()`, `prepareStandardBackup()`, `importFile()` size/token checks | NAV-BACKUP-SIZE **PASS** UTF-8 batas 5 MiB + raw rescue; inspeksi token file | Export standar >5 MiB diblokir agar tidak menjanjikan file yang importer tolak. Jurnal besar tetap tersimpan dan raw dapat diunduh, tetapi **standard round-trip >5 MiB belum didukung**. File picker race/browser download belum diuji | Sebagian; blocker produksi jika data nyata melewati batas |
| MIG-17 | Prosedur failure recovery dan rollback produksi eksplisit | README; [quality review / runbook](pre-release-quality-review.md) | Review prosedur dan tes recovery; bukan pelaksanaan rollback produksi | Code rollback saja tidak membuat schema 2 bisa dibaca V1.1; pemulihan metadata penuh perlu V1.2 + backup format 2. Jalur dan kehilangan saat restore format lama harus eksplisit | Runbook disediakan; review/latihan PO dan approval rilis menunggu |
| MIG-18 | Tes migrasi memakai fixture sintetis, bukan data produksi pribadi | `tests/storage-migration.test.js`, `metadata-persistence.test.js`, `navigation.test.js` | Inspeksi fixture + seluruh suite **PASS** | Salinan backup pribadi untuk UAT harus tetap di origin privat, tidak masuk repo/preview publik | Terpenuhi untuk otomatis; governance UAT berlanjut |

| MIG-19 | Ekspor tidak memakai state memori stale; raw recovery membaca primary aktual | `app.js` `prepareStandardBackup()`, `currentPrimaryRaw()`; export handlers | NAV-STALE-EXPORT, NAV-BACKUP-SIZE **PASS** | Stale/unknown state menghentikan ekspor normal; read/export bukan pengganti transaksi dan unduhan fisik belum browser | Terpenuhi otomatis; browser menunggu |

## E. UI/UX, aksesibilitas, arsitektur, dan governance

| Requirement ID | Requirement yang ditelusuri | Implementasi: file / fungsi | Test case dan hasil | Batas / pekerjaan tersisa | Status penerimaan |
| --- | --- | --- | --- | --- | --- |
| UX-01 | Identitas premium V1.1: ivory/beige/caramel/espresso/charcoal; bahasa Indonesia natural | `style.css` tokens; `brew-tools.css` scoped styles; teks index/UI | Inspeksi tokens/copy | Tidak menandai desain diterima dari source review saja | Menunggu visual PO |
| UX-02 / TC-14 | Mobile ≥320 px; uji 320, 360, 390, 412 px; tanpa overflow horizontal | Grid `minmax(0,1fr)`, min-width 0, wrapping pada kedua CSS; nav 4 kolom | Inspeksi CSS saja | **Keempat viewport belum browser. Tidak ada screenshot aktual.** | Menunggu browser/PO |
| UX-03 | Navigation Tools jelas; mode kalkulator mempertahankan rencana dan mengatur input aktif | `brew-tools-ui.js` `configureMode()`, listener `tools-mode` change; `app.js` `showView()` | NAV-TOOLS, UI-MODE, UI-PRECISION, UI-INVALID-MODE **PASS** simulasi event input→change | Mode handoff bug diperbaiki tanpa memakai hasil lama saat input invalid; native select/tap switching nyata belum browser | Sebagian; menunggu browser |
| UX-04 | Optional metadata dan ilmu tidak membanjiri pengguna | Editor `<details class="bean-fields">`; Tools `<details>` dan archive per sumber | Inspeksi progressive disclosure | Beban baca, panjang source summary dan pemahaman target/aktual perlu PO | Menunggu visual PO |
| UX-05 | Long recipe names/descriptions tetap terbaca | `style.css` h1/cards/notes/compare `overflow-wrap`; core text limits/escaping | COMP-TEXT **PASS** data round-trip; inspeksi CSS | Long text 200%, 28 baris compare dan date select perlu browser | Sebagian; menunggu browser |
| UX-06 | Touch targets nyaman, keyboard, visible focus, accessibility | CSS min-height 48 px; labels; summary focus; `reportError()` dan `formError()` | Inspeksi markup/CSS; NAV-CANCEL/DISCARD **PASS** flow simulasi | TalkBack, date picker, Tab/Enter/Escape, target aktual dan fokus nyata belum diuji | Sebagian; menunggu browser/PO |
| UX-07 / TC-15 | Browser Back/Forward dan scroll terpelihara | `app.js` route/history functions; Tools tidak reset saat navigasi biasa | NAV-TOOLS, NAV-COMPARE, NAV-CANCEL, NAV-DISCARD **PASS** | Back Android, reload history, keyboard/address bar/safe area, navigasi cepat perlu browser | Sebagian; menunggu browser/PO |
| UX-08 | Jurnal/resep/skor/detail/Cadangan V1.1 tetap berfungsi | `app.js` core dan render; existing HTML/CSS | COMP-SHAPE/EDIT/DUPLICATE/SCORES/RATIO/TEXT; NAV-COMPARE **PASS** | Produksi V1.1 7/7 smoke dan 4/4 visual adalah laporan baseline PO, bukan UAT V1.2 | Terpenuhi otomatis untuk data; visual regresi menunggu |
| UX-09 | Layout tombol tetap terjangkau saat keyboard/font membesar | `app.js` `updateViewport()`, `updateNavigationSpace()`; CSS keyboard/safe-area/nav wrapping | Inspeksi CSS/ResizeObserver | Tidak ada bukti browser pada font 200%, keyboard desimal, landscape atau reduced motion | Menunggu browser/PO |
| TECH-01 | Tetap HTML/CSS/vanilla JS; tanpa runtime API atau dependency cloud | Enam script lokal; UMD/CommonJS modules; DOM dan Web Locks browser native | CAL-16, KB-OFFLINE, COMP-NO-DOM **PASS**; inspeksi script | Web Locks adalah API browser lokal, bukan service eksternal; tautan sumber butuh internet dan first-load offline tidak dijanjikan | Terpenuhi otomatis/inspeksi |
| TECH-02 | Pertahankan CSP | `index.html` meta Content-Security-Policy | CHECK-CSP **PASS** saat matriks dibuat | Tidak menambahkan inline script/style, fetch runtime, atau sumber CDN untuk aplikasi | Terpenuhi lewat pemeriksaan aktual |
| TECH-03 | Reuse helper, konvensi coffeeGrams/waterMl; es/susu/bahan lain tidak masuk rasio | `brew-calculator.js` `calculate()`; `app.js` `ratio()`, `parseDecimal()`, `useCalculatedRecipe()` | CAL-03, COMP-RATIO, NAV-TRANSFER-TARGET/ACTUAL **PASS** | Air seduh tetap ml, dosis g; tidak memperluas fitur milk/ice calculator | Terpenuhi otomatis |
| TECH-04 | Penulisan aman memerlukan secure context dan Web Locks | `app.js` `withJournalWrite()` sebelum save/restore/migration | NAV-NO-LOCKS, NAV-LOCK-REJECT **PASS** | Browser tanpa Web Locks atau konteks tidak aman tidak dapat menulis; draft, kalkulator, read/export/raw tetap tersedia. Capability harus diperiksa pada preview Android HTTPS | Batas kompatibilitas eksplisit; capability UAT terbuka |
| SEC-01 | Teks pengguna tidak dieksekusi; sumber eksternal jelas | `app.js` escape sebelum innerHTML; UI memakai textContent; `sourceLink()` https + noopener/noreferrer; CSP | COMP-TEXT, META-STRICT, KB-FROZEN **PASS** data/struktur; inspeksi sinks | Belum dynamic XSS/browser security test; bukti teks bertahan JSON bukan otomatis bukti DOM aman | Sebagian; review kode dan browser berlanjut |
| GOV-01 | Periksa baseline main dan tes sebelum implementasi; feature branch terisolasi | Git baseline `2c3c8fa`; local `feature/v1.2-brew-calculator`; README status | Verifikasi riwayat kerja; sebelum implementasi 23/23; snapshot review 97/97 | Tidak mengubah main/develop/Pages; jangan menyamakan branch lokal dengan push remote | Terpenuhi untuk tahap lokal |
| GOV-02 | Semua tes lama dan tambahan; bedakan browser vs simulasi | Delapan file `tests/*.test.js`; fixture V1 immutable | **115/115 final PASS**, naik dari 97 baseline; CHECK-CSP dan fixture check **PASS** | Termasuk event UI DOM simulasi dan queue locks beberapa VM; bukan browser/Android PASS. Satu launch pada review gagal EPERM sebelum halaman | Otomatis final lulus; browser tetap terbuka |
| GOV-03 | Tidak commit/push/PR/merge/deploy/Pages tanpa persetujuan terpisah | Pekerjaan lokal dan review docs saja | `git status` menunjukkan pending local changes; tidak ada operasi publikasi dari review ini | Preview belum diterbitkan; strategi dan approval terpisah dibutuhkan | Governance aktif; bukan persetujuan rilis |
| GOV-04 | Summary implementasi, file, tes, release notes, UAT disediakan | README; RTM ini; laporan quality review dan audit/runbook | Review dokumen | Laporan akhir harus menggabungkan temuan terbuka, fixes dan go/no-go preview, bukan sekadar angka tes | Dalam penyelesaian review |

## F. Pemetaan acceptance criteria baseline TC-01–TC-17

| Acceptance criterion | Requirement terkait | Bukti aktual | Status |
| --- | --- | --- | --- |
| TC-01 15 g, 1:15 →225 ml | FR-02 | CAL-01 PASS | Core lulus; UI Android menunggu |
| TC-02 250 ml, 1:15 →≈16,67 g | FR-03, FR-09b | CAL-02, UI-PRECISION PASS | Core dan event UI simulasi lulus; browser menunggu |
| TC-03 20 g, 300 ml →1:15 | FR-04 | CAL-03 PASS | Core lulus; UI menunggu |
| TC-04 15 g, target225, aktual150 →1:10/−75 ml | FR-05 | CAL-04 PASS | Core lulus; keterbacaan target/aktual menunggu |
| TC-05 11,8 sama dengan11.8 | FR-09a | CAL-05 PASS | Otomatis lulus; keyboard Android menunggu |
| TC-06 nol/negatif ditolak | FR-10a | CAL-06 PASS | Core lulus |
| TC-07 nonnumeric/nonfinite ditolak | FR-10b | CAL-07/CAL-BOUNDS PASS | Core lulus |
| TC-08 input kosong tidak menyesatkan | FR-10c | CAL-08 PASS | Core lulus; tampilan hasil kosong menunggu |
| TC-09 preset1:17+15g→255ml | FR-07 | CAL-09 PASS | Core lulus; event preset UI menunggu |
| TC-10 reset default | FR-08 | CAL-10, UI-RESET PASS pada mounted controls simulasi | Otomatis/simulasi lulus; klik browser belum diuji |
| TC-11 transfer hasil editable | FR-06 | NAV-TRANSFER-TARGET/ACTUAL PASS simulasi | Integrasi simulasi lulus; interaksi browser menunggu |
| TC-12 recipes/history lama utuh | MIG-02, BM-08 | COMP-EDIT/DUPLICATE, META-LEGACY/DUPLICATE, MIG-VALUES PASS | Data sintetis lulus; physical UI menunggu |
| TC-13 impor backupV1.0/V1.1 | MIG-03/04/05 | COMP-LEGACY dan META-LEGACY/ROUNDTRIP PASS | Core lulus; file UI menunggu |
| TC-14 ChromeAndroid tanpa overflow | UX-02 | Inspeksi CSS, belum browser | **Belum diterima** |
| TC-15 unsaved/navigation tetap bekerja | FR-06c, UX-07 | NAV-CANCEL/DISCARD/TOOLS/COMPARE PASS simulasi | Sebagian, Android Back/Forward menunggu |
| TC-16 calculator tanpa metadata | CAL-INDEPENDENT | CAL-16 PASS | Core lulus; UI opsional menunggu |
| TC-17 no automatic adjustment | BI-05/06, H001-02–07 | BEAN-H001/GATING/NO-ADJUST PASS; inspeksi output-only | Core lulus; event UI menunggu |

## G. Katalog tes yang dirujuk

Nama di bawah mengikuti string judul tes Node yang benar-benar ada pada snapshot akhir 115/115; katalog awal 97 tes dipertahankan, lalu tes perbaikan ditambahkan. Sebutan `PASS` pada matriks selalu mengacu pada cakupan ini, bukan pada skenario browser yang tidak dijalankan.

| Kode | Berkas | Judul tes persis / ekspansi judul dinamis |
| --- | --- | --- |
| CAL-01 | `tests/calculator.test.js` | `TC-01 calculates water from dose and target ratio` |
| CAL-02 | sama | `TC-02 calculates coffee while retaining precision beyond two display decimals` |
| CAL-03 | sama | `TC-03 calculates the ratio from coffee and water only` |
| CAL-04 | sama | `TC-04 actual comparison keeps dose fixed and reports signed water deviation` |
| CAL-ACTUAL-COFFEE | sama | `actual comparison uses the calculated coffee dose in Calculate Coffee mode` |
| CAL-05 | sama | `TC-05 comma and period decimal inputs produce identical values` |
| CAL-06 | sama | `TC-06 rejects zero and negative values in each used input` |
| CAL-07 | sama | `TC-07 rejects nonnumeric, nonfinite, ambiguous and unsupported string values` |
| CAL-08 | sama | `TC-08 empty required fields fail clearly while empty actual remains unknown` |
| CAL-09 | sama | `TC-09 presets include 1:17 producing 255 ml with 15 g, and allow custom ratios` |
| CAL-10 | sama | `TC-10 immutable defaults define the reset state and calculation does not mutate input` |
| CAL-BOUNDS | sama | `overflow and underflow never return zero, NaN or Infinity as a valid result` |
| CAL-MODE | sama | `invalid modes cannot accidentally run another calculation` |
| CAL-16 | sama | `TC-16 browser global loads and calculates without metadata, storage, DOM or network` |
| BEAN-ROAST | `tests/bean-intelligence.test.js` | `all five roast levels and explicit unknown remain distinct from missing metadata` |
| BEAN-FIELDS | sama | `species choices and all eight metadata fields validate without guessing or changing input` |
| BEAN-STRICT | sama | `unsupported fields, enums, types, and oversized metadata are rejected instead of discarded` |
| BEAN-AGE | sama | `historical roast age uses the supplied brew date, including missing values and same-day roasting` |
| BEAN-DATES | sama | `negative roast ages and impossible Gregorian dates are rejected with a relevant field` |
| BEAN-LEAP | sama | `leap days, century rules, and years below 100 retain calendar-day accuracy` |
| BEAN-TIMEZONE | sama | `planning defaults to local calendar date while historical ages stay stable across timezone boundaries` |
| BEAN-H001 | sama | `H001 exposes only explicit experiments for known V60 medium Arabica and never mutates baseline` |
| BEAN-GATING | sama | `H001 never extends automatically to other methods, roasts, species, or unknown metadata` |
| BEAN-REFERENCE | sama | `freshness reference is configurable context, not a fixed eligibility threshold or expiration` |
| BEAN-BOUNDS | sama | `invalid experimental baselines never generate zero, negative, infinite, or clamped suggestions` |
| BEAN-NO-ADJUST | sama | `recorded processing and storage change context only, not numeric experiment steps` |
| COMP-SHAPE | `tests/compatibility.test.js` | `the storage key and legacy values remain intact in the explicit schema-2 wire shape` |
| COMP-LEGACY-FULL/MINIMAL/EMPTY | sama | `full V1 fixture preserves all legacy values; V1.2 exports format 2 that V1.0 rejects`; judul sama diawali `minimal` dan `empty` untuk dua fixture lain |
| COMP-EDIT | sama | `editing keeps recipe ID, version ID and number without creating a version` |
| COMP-DUPLICATE | sama | `duplicating an older selected version uses that source and max(number) + 1` |
| COMP-SCORES | sama | `all tasting scores accept null and integers 1–5, with independent overall` |
| COMP-NUMERIC | sama | `decimal comma/dot, blank versus zero and positive-only parameters retain V1 meaning` |
| COMP-RATIO | sama | `ratio is derived only from coffee/water and duration supports cold brew and explicit zero` |
| COMP-INVALID | sama | `invalid JSON, schemas, categories, dates and duplicate identities are rejected` |
| COMP-TEXT | sama | `maximum text lengths and user-supplied markup survive JSON round-trip as text` |
| COMP-NO-DOM | sama | `loading the CommonJS core without a DOM never reads or writes localStorage` |
| META-LEGACY | `tests/metadata-persistence.test.js` | `both legacy backup envelopes migrate to schema 2 with exact legacy values and identities` |
| META-YEAR-ZERO | sama | `accepted legacy year-zero brew dates remain importable without invented metadata` |
| META-CREATE | sama | `new recipes retain all eight metadata fields without mutating the supplied fields` |
| META-EDIT | sama | `editing metadata or other recipe fields preserves IDs, old history, scores, and unedited metadata` |
| META-DUPLICATE | sama | `duplicating an older selected version copies its metadata, not the latest version metadata` |
| META-ROUNDTRIP | sama | `schema 2 backup round-trip retains metadata and old apps explicitly reject it` |
| META-ENUMS | sama | `all roast and species values, explicit unknown, and omitted metadata survive export and restore` |
| META-STRICT | sama | `unknown fields are rejected at every backup level instead of silently discarding metadata` |
| META-INVALID | sama | `invalid date edits and metadata imports fail without changing the existing journal` |
| META-COMPARE | sama | `comparison adds all eight metadata attributes and uses each version historical brew date for roast age` |
| META-MISSING | sama | `comparison distinguishes changed metadata from missing values without inventing freshness` |
| KB-FIELDS | `tests/knowledge-base.test.js` | `all seven reviewed references have unique IDs and complete evidence records` |
| KB-SCOPE | sama | `evidence distinguishes study scope, verification limits, and the published temperature-study correction` |
| KB-OFFLINE | sama | `the local knowledge base loads in browser and CommonJS contexts without network, storage, or dependencies` |
| KB-FROZEN | sama | `a consumer cannot replace verified records or their method scopes in place` |
| NAV-COMPARE | `tests/navigation.test.js` | Enam tes route: `old compare history becomes detail after restoring the same recipe with one version`; `a removed selected version recovers to the remaining version of the same recipe`; `a recipe absent from the restored backup returns home and clears stale comparison`; `missing version selections in a valid comparison recover to the latest two versions`; `valid historical pairs retain their chosen order and allow the same version`; `preparing comparison for a single version reports failure and clears the old DOM`. Tes ketujuh: `comparison labels stay short while dates follow selection changes without modifying journal data` |
| NAV-TOOLS | sama | `Brew Tools history restores the view and active navigation without accessing journal storage` |
| NAV-TRANSFER-TARGET/ACTUAL | sama | `TC-11 target transfer opens an editable, unsaved new recipe at full calculation precision`; judul sama memakai `actual` |
| NAV-INVALID-TRANSFER | sama | `invalid transfer payloads leave existing form values and journal data untouched` |
| NAV-CANCEL | sama | `cancelling the real unsaved-form confirmation prevents a calculator transfer from clearing the editor` |
| NAV-DISCARD | sama | `only an explicit discard confirmation lets navigation leave a prefilled dirty recipe` |
| NAV-DECIMAL | sama | `editable decimal formatting preserves finite calculation values without exponent notation` |
| NAV-LOAD-LEGACY | sama | `legacy load prepares schema 2 in memory but blocks all saves and restores until explicit activation` |
| NAV-CANCEL-MIGRATION | sama | `cancelling the actual V1.2 activation dialog leaves legacy raw, recovery and pending state untouched` |
| NAV-ACTIVATE | sama | `confirmed activation preserves exact recovery bytes and enables schema 2 only after verified storage success` |
| NAV-QUOTA-RECOVERY/PRIMARY | sama | `activation recovery quota failure leaves primary raw and in-memory pending journal intact`; judul sama memakai `primary` |
| NAV-POST-CONFLICT | sama | `post-write activation conflict blocks further work and preserves the other tab value without rollback` |
| NAV-STALE-WRITE | sama | `stale-tab protection blocks both a normal save and an explicit restore from replacing newer storage` |
| NAV-CORRUPT-RESTORE | sama | `explicit restore can recover an unreadable journal only while the exact corrupt raw value still matches` |
| MIG-VALUES | `tests/storage-migration.test.js` | `schema 1 migration preserves exact raw recovery and all legacy values before writing schema 2` |
| MIG-REAL | sama | `migration works with the real V1.2 normalizer and its resulting backup is rejected safely by V1.0` |
| MIG-REUSE | sama | `identical existing recovery is reused without being overwritten` |
| MIG-RECOVERY-CONFLICT | sama | `different existing recovery is retained while the new raw source gets another immutable snapshot` |
| MIG-INVALID | sama | `invalid source, missing raw, unsupported schema or invalid normalization never writes storage` |
| MIG-LOSS | sama | `losing or modifying legacy IDs, history, parameters or scores is rejected before a recovery write` |
| MIG-ROUNDTRIP | sama | `round-trip metadata loss is rejected before any storage write` |
| MIG-MUTATION | sama | `a normalizer mutating its input cannot hide loss of original legacy fields` |
| MIG-STALE | sama | `a stale primary value stops before creating recovery` |
| MIG-CONFLICT | sama | `a primary change during recovery is detected without overwriting another tab` |
| MIG-QUOTA | sama | `quota or blocked writes for recovery and primary leave the primary raw unchanged` |
| MIG-READ | sama | `blocked reads before the primary write abort without changing primary data` |
| MIG-SNAPSHOT-VERIFY | sama | `recovery must read back exactly before the primary can be written` |
| MIG-POST-CONFLICT | sama | `post-write conflict reports possible primary changes and never rolls back another tab` |
| MIG-POST-READ | sama | `post-write read failure is distinguished from a failure before the primary write` |
| MIG-IDEMPOTENT | sama | `opening an existing schema 2 journal is idempotent and never rewrites primary or recovery` |
| UI-MODE | `tests/brew-tools-ui.test.js` | `mode changes retain the current valid plan through native input then change events` |
| UI-PRECISION | sama | `switching modes and transferring a recipe retain full precision rather than display rounding` |
| UI-INVALID-MODE | sama | `invalid current inputs are not replaced with a stale previous plan during mode switching` |
| UI-TINY-VALUE | sama | `positive sub-precision quantities and ratio denominators never display as zero` |
| UI-TINY-DEVIATION | sama | `tiny signed water deviations have an explicit magnitude and never show negative zero` |
| UI-RESET | sama | `reset returns actual mounted controls and results to their defined defaults` |
| NAV-QUEUE-WRITES | `tests/navigation.test.js` | `two V1.2 tabs queue real writes on the same exclusive lock and stale queued data cannot replace the first write` |
| NAV-QUEUE-MIGRATION | sama | `migration and a second tab write use the same queued lock and preserve the migrated primary` |
| NAV-NO-LOCKS | sama | `missing secure Web Locks fails closed without discarding the draft or writing primary data: {}`; ekspansi lain berakhir `{"secure":false}` |
| NAV-LOCK-REJECT | sama | `a rejected Web Lock and a queued write keep the editor intact and block competing navigation or transfer` |
| NAV-SAVE-INTERFERENCE | sama | `a normal save detects post-write interference without rollback or clearing its unsaved editor` |
| NAV-YEAR-ZERO | sama | `native date sanitization cannot erase accepted legacy year-zero dates during edit and save` |
| NAV-STALE-EXPORT | sama | `stale normal backups are blocked while raw recovery reads the current primary instead of stale memory` |
| NAV-BACKUP-SIZE | sama | `normal backup size is checked in UTF-8 bytes and raw rescue remains available for oversized valid journals` |
| NAV-RECOVERY-LIST | sama | `all immutable recovery snapshots remain individually downloadable after re-migration of different legacy data` |
| MIG-NUMBERED | `tests/storage-migration.test.js` | `numbered recovery snapshots reuse identical raw and remain individual importable JSON without overwriting originals` |
| MIG-SNAPSHOT-LIMIT | sama | `the bounded snapshot limit fails closed without overwriting primary or any existing recovery` |

## H. Hal yang belum boleh dinyatakan diterima

1. TC-14 dan semua klaim visual pada empat lebar Android, keyboard, TalkBack, fokus aktual, serta font 200% masih menunggu browser/perangkat fisik. Tes event UI tambahan tetap simulasi DOM.
2. Penulisan dua tab V1.2 kini memerlukan exclusive Web Locks dan memeriksa freshness di dalam lock. Jaminan mutlak lintas versi tetap tidak tersedia karena V1.1/historical code tidak ikut lock; menutup tab lama adalah mitigasi, bukan bukti historical code dapat dikunci. Uji browser asli dan residual risiko HIGH tetap gate produksi.
3. Dead-end snapshot berbeda telah diperbaiki dengan numbered immutable snapshots dan daftar unduhan individual. Batas 1000 snapshot serta quota tetap gagal aman; file unduhan dan prosedur pemulihan di perangkat fisik belum diuji.
4. Ketujuh klaim sempit memiliki dukungan langsung sesuai [audit ilmiah](scientific-reference-audit.md). KB-004/005/006 hanya diverifikasi pada abstrak/metadata primer; full text tetap pending external verification. Tidak ada sumber yang menjadikan H001 aturan universal.
5. Format 2 tidak dapat dibuka V1.1. Rollback aplikasi tidak otomatis mengembalikan kompatibilitas data. Restore format 1 mengembalikan data lama, bukan mempertahankan metadata V1.2; ikuti [runbook review](pre-release-quality-review.md).
6. Ekspor standar di atas 5 MiB sekarang diblokir dengan jelas, dan raw rescue tetap tersedia. Standard import/export round-trip untuk jurnal >5 MiB tetap belum didukung; jika data produksi mencapai ukuran ini, itu blocker produksi yang harus diselesaikan sebelum rollout.
7. HTTPS dan Web Locks wajib untuk write/save/restore/migration. Browser tanpa capability tersebut gagal aman, sehingga capability aktual pada Chrome Android preview harus diperiksa.
8. Tidak ada persetujuan produksi atau publikasi preview dari matriks ini. Penerimaan Product Owner dan persetujuan commit/push/deploy tetap terpisah. Checklist baseline TC-01–TC-17 yang otoritatif ada pada [UAT Android dan preview](android-uat-and-preview.md); nomor langkah UAT-C pada README bukan pengganti ID requirement.
