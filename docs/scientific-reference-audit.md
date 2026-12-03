# Audit Referensi Ilmiah Coffee Brew Lab V1.2

Tanggal review: **3 Desember 2026, Asia/Jakarta**. Audit independen membaca ulang sumber yang dapat diakses melalui internet, lalu mencocokkan tujuh klaim persis dengan `knowledge-base.js`. Hasil ini bukan persetujuan rilis atau hasil UAT browser.

## Penilaian ringkas

**Ketujuh klaim sempit yang ditampilkan mendapat dukungan langsung pada bukti yang berhasil dibaca.** Klasifikasi ini tidak memperluas klaim menjadi rekomendasi resep. Untuk KB-004/005/006, dukungan dibatasi abstrak/metadata primer; peninjauan full text dan rincian metode masih **pending external verification**. Akses sumber dicatat per entri, bukan dianggap semuanya berhasil hanya karena URL tersedia.

| ID | Dukungan terhadap klaim aplikasi | Akses pada audit ini | Batas verifikasi |
| --- | --- | --- | --- |
| KB-001 | Langsung | Artikel lengkap SCA dan arsip tahun publikasi | Komunikasi sains, bukan studi resep |
| KB-002 | Langsung | Artikel lengkap SCA | Tahun 2012 dari URL publikasi resmi bertanggal |
| KB-003 | Langsung | Artikel lengkap penerbit lewat DOI | Immersion hot/cold; suhu dan durasi berbeda bersamaan |
| KB-004 | Langsung pada abstrak | Abstrak/metadata primer; DOI langsung tidak dapat dibuka tool | Full text pending external verification |
| KB-005 | Langsung pada abstrak | Abstrak/metadata repositori MIT/Bath; PMC/PubMed meminta pemeriksaan browser | Full text pending external verification |
| KB-006 | Langsung pada abstrak | Abstrak/metadata resmi ZHAW; ScienceDirect langsung tidak dapat dibuka tool | Full text pending external verification |
| KB-007 | Langsung | PDF terbitan melalui repositori UC Davis; DOI langsung terblokir tool | Koreksi ditinjau lewat PubMed/indeks PDF; akses langsung teks koreksi terbatas |

## Audit per referensi

### KB-001

**Klaim persis di aplikasi:** “Biji kopi melepas CO₂ setelah roasting; menggiling mempercepat perubahan ini.”

**Sumber:** *Coffee Decoded: What is “freshly roasted” coffee?*. Peter Giuliano (isi kolom); halaman mencantumkan byline Laurel Carmichael; Specialty Coffee Association (SCA). Tahun **2026**. [Sumber utama](https://sca.coffee/sca-news/coffee-decoded-9-fresh-coffee).

**Temuan dan metode:** Artikel menjelaskan pelepasan CO₂ setelah roasting serta percepatannya setelah grinding. Pembahasan juga menghubungkan gas dengan aroma, crema espresso, dan blooming filter. Cakupan: Pengetahuan umum whole bean/ground; Contoh espresso dan filter brewing.

**Batasan:** Komunikasi sains SCA yang merujuk studi degassing dan handbook, bukan uji resep V60 atau preferensi pemilik. Sekitar tiga minggu adalah panduan degassing dalam artikel, bukan kedaluwarsa universal ataupun aturan koreksi rasio, suhu, atau grind.

**Keselarasan:** Dukungan **langsung**. Teks utama secara eksplisit membahas degassing pascasangrai dan grinding yang mempercepat kehilangan CO₂.

**Akses dan tahun:** Artikel lengkap dan arsip resmi berhasil dibaca ulang melalui web tool. Arsip resmi SCA menampilkan entri 7/28/26; teks halaman artikel hanya menampilkan Jul 28.

[Verifikasi tambahan pada sumber primer](https://sca.coffee/sca-news?offset=1786431289779).

### KB-002

**Klaim persis di aplikasi:** “Staling dipengaruhi oksigen, kelembapan, suhu penyimpanan, dan kondisi whole bean atau ground.”

**Sumber:** *What is the Shelf Life of Roasted Coffee? A Literature Review on Coffee Staling*. Emma Sage, Coffee Science Manager SCAA; diterbitkan pada situs Specialty Coffee Association. Tahun **2012**. [Sumber utama](https://sca.coffee/sca-news/2012/02/15/what-is-the-shelf-life-of-roasted-coffee-a-literature-review-on-coffee-staling-bjcx7).

**Temuan dan metode:** Tinjauan mengidentifikasi keadaan whole bean/ground dan oksigen, kelembapan, serta suhu lingkungan sebagai faktor laju staling. Grinding menambah paparan permukaan dan mempercepat degassing serta staling. Cakupan: Penyimpanan kopi roasted whole bean dan ground; tidak menetapkan metode brewing tertentu.

**Batasan:** Tinjauan naratif beragam penelitian, bukan percobaan resep individual atau model batas umur simpan universal. Suhu yang dikaji pada klaim ini adalah suhu penyimpanan, bukan suhu brewing.

**Keselarasan:** Dukungan **langsung**. Bagian General Causes dan Main External Factors secara langsung merangkum semua faktor dalam klaim aplikasi.

**Akses dan tahun:** Artikel lengkap berhasil dibaca ulang; tahun 2012 bersumber dari URL publikasi bertanggal milik penerbit. URL kanonis penerbit memuat /2012/02/15/; halaman teks menampilkan Feb 15 tanpa tahun. Tahun tidak ditentukan dari copyright footer.

### KB-003

**Klaim persis di aplikasi:** “Roast level dan kondisi hot atau cold brewing berkaitan dengan ekstraksi sejumlah komponen kimia kopi.”

**Sumber:** *Physiochemical Characteristics of Hot and Cold Brew Coffee Chemistry: The Effects of Roast Level and Brewing Temperature on Compound Extraction*. Niny Z. Rao, Megan Fuller, Meghan D. Grim; Thomas Jefferson University; Foods/MDPI. Tahun **2020**. [Sumber utama](https://doi.org/10.3390/foods9070902). DOI: `10.3390/foods9070902`.

**Temuan dan metode:** Pada tiga roast level, sejumlah ukuran kimia berbeda antara seduhan panas dan dingin; pH, TTA, browned compounds, dan antioxidant capacity termasuk ukuran yang dilaporkan. Caffeine/CQA tidak semuanya berbeda, sehingga klaim tidak boleh digeneralisasi ke seluruh komponen. Cakupan: Immersion dengan French press plunger; 20 g kopi : 200 ml air; Hot: air awal 100°C, 6 menit; Cold: suhu ruang, 7 jam.

**Batasan:** Satu asal Arabica Kolombia, tiga level roasting, partikel tersaring. Temperatur dan durasi hot/cold berbeda bersamaan: bukan isolasi perubahan +2°C. Tidak menguji umur kopi, V60, rasio −2, grinder clicks, atau kesukaan pemilik.

**Keselarasan:** Dukungan **langsung**. Klaim aplikasi menyebut kondisi hot/cold dan sejumlah komponen secara terbatas, sesuai desain dan hasil studi; tidak mengklaim suhu optimal.

**Akses dan tahun:** DOI berhasil menuju artikel lengkap penerbit; metadata, methods, hasil dan conclusions dibaca ulang. Halaman penerbit menampilkan 9 July 2020 dan Foods 2020, 9(7), 902.

[Verifikasi tambahan pada sumber primer](https://www.mdpi.com/2304-8158/9/7/902).

### KB-004

**Klaim persis di aplikasi:** “Pada full immersion mendekati kesetimbangan, rasio air dan kopi memengaruhi kekuatan seduhan.”

**Sumber:** *An equilibrium desorption model for the strength and extraction yield of full immersion brewed coffee*. Jiexin Liang, Ka Chun Chan, William D. Ristenpart. University of California, Davis. Tahun **2021**. DOI: `10.1038/s41598-021-85787-1`. [Sumber utama](https://doi.org/10.1038/s41598-021-85787-1).

**Temuan dan metode:** Model dan percobaan full immersion menunjukkan hubungan terbalik antara rasio massa air/kopi dan TDS saat mendekati kesetimbangan. TDS dan extraction yield dibedakan. Cakupan: full immersion; pengujian beaker dan cupping.

**Batasan:** Klaim aman untuk kondisi kesetimbangan yang diuji. Model tidak menetapkan rasio V60, preferensi rasa individu, atau perubahan resep dari umur kopi.

**Keselarasan:** Dukungan **langsung** pada lingkup bukti yang dibaca. Klaim yang ditampilkan terbatas pada full immersion mendekati kesetimbangan dan langsung sejalan dengan abstrak.

**Akses:** DOI dan halaman Nature langsung tidak dapat dibuka lewat tool; hasil pencarian penerbit terindeks. Belum ditinjau langsung pada audit ini; detail di luar abstrak tetap pending external verification.

**Sumber verifikasi:** [Primer 1](https://pubmed.ncbi.nlm.nih.gov/33767250/) · [Primer 2](https://www.nature.com/articles/s41598-021-85787-1).

### KB-005

**Klaim persis di aplikasi:** “Suhu biji saat digiling dapat memengaruhi distribusi ukuran partikel.”

**Sumber:** *The effect of bean origin and temperature on grinding roasted coffee*. Erol Uman, Maxwell Colonna-Dashwood, Lesley Colonna-Dashwood, Matthew Perger, Christian Klatt, Stephen Leighton, Brian Miller, Keith T. Butler, Brent C. Melot, Rory W. Speirs, Christopher H. Hendon. Kolaborasi riset; metadata primer tersedia di University of Bath dan MIT. Tahun **2016**. DOI: `10.1038/srep24483`. [Sumber utama](https://pmc.ncbi.nlm.nih.gov/articles/PMC4834475/).

**Temuan dan metode:** Abstrak melaporkan bahwa menggiling biji lebih dingin menghasilkan distribusi partikel lebih sempit dan ukuran rata-rata lebih kecil pada percobaan tersebut. Cakupan: penggilingan roasted beans; bukan uji optimasi metode brewing.

**Batasan:** Suhu yang diteliti ialah suhu biji saat grinding. Bukan suhu air, umur kopi, aturan finer untuk kopi tua, atau konversi klik grinder.

**Keselarasan:** Dukungan **langsung** pada lingkup bukti yang dibaca. Klaim dibatasi pada suhu biji dan distribusi ukuran partikel, tepat sesuai temuan yang dilaporkan abstrak.

**Akses:** PMC dan PubMed langsung menampilkan pemeriksaan browser; Nature dan PDF langsung terblokir tool. Tautan PDF final published version tersedia pada repositori, tetapi unduhan tool gagal; metode rinci belum diverifikasi langsung.

**Sumber verifikasi:** [Primer 1](https://dspace.mit.edu/entities/publication/c9dc8319-f2a9-4798-a0b6-58cea68bf173) · [Primer 2](https://researchportal.bath.ac.uk/en/publications/the-effect-of-bean-origin-and-temperature-on-grinding-roasted-cof/) · [Primer 3](https://www.nature.com/articles/srep24483).

### KB-006

**Klaim persis di aplikasi:** “Cara membuka, menutup, dan menyimpan kemasan memengaruhi perubahan indikator freshness.”

**Sumber:** *Effects of different coffee storage methods on coffee freshness after opening of packages*. Samo Smrke, Jan Adam, Samuel Mühlemann, Ingo Lantz, Chahan Yeretzian. ZHAW; diterbitkan Elsevier dalam Food Packaging and Shelf Life. Tahun **2022**. DOI: `10.1016/j.fpsl.2022.100893`. [Sumber utama](https://www.sciencedirect.com/science/article/pii/S2214289422000850).

**Temuan dan metode:** Empat cara penyimpanan setelah kemasan dibuka dibandingkan melalui indikator volatil GC/MS. Kemasan screw-cap yang diuji mempertahankan indikator lebih baik dibanding tiga perlakuan lainnya. Cakupan: tidak membandingkan metode brewing; penyimpanan whole roasted beans setelah kemasan dibuka.

**Batasan:** Hasil bergantung pada kemasan dan kondisi percobaan. Tidak membuktikan semua canister buruk, umur kedaluwarsa universal, atau penyesuaian numerik resep.

**Keselarasan:** Dukungan **langsung** pada lingkup bukti yang dibaca. Klaim menyebut perubahan indikator, bukan penilaian sensoris universal atau ranking semua wadah; sesuai abstrak.

**Akses:** ScienceDirect langsung tidak dapat dibuka lewat tool, tetapi abstraknya terindeks; metadata dan abstrak primer ZHAW /full berhasil dibaca. PDF terdaftar pada ZHAW; unduhan langsung gagal. Metode rinci di luar abstrak belum diverifikasi langsung.

**Sumber verifikasi:** [Primer 1](https://digitalcollection.zhaw.ch/items/48122922-c9a1-49de-94f8-1d74c0d33c5c/full) · [Primer 2](https://www.sciencedirect.com/science/article/pii/S2214289422000850).

### KB-007

**Klaim persis di aplikasi:** “Pada drip brew yang diuji, pengaruh suhu pada profil sensori kecil ketika strength dan extraction dikendalikan.”

**Sumber:** *Brew temperature, at fixed brew strength and extraction, has little impact on the sensory profile of drip brew coffee*. Mackenzie E. Batali, William D. Ristenpart, Jean-Xavier Guinard. University of California, Davis. Tahun **2020**. DOI: `10.1038/s41598-020-73341-4`. [Sumber utama](https://doi.org/10.1038/s41598-020-73341-4).

**Temuan dan metode:** Studi drip 87/90/93°C mengendalikan TDS, extraction yield dan penyajian 65±1°C, dengan variabel brewing lain disesuaikan. Pengaruh suhu terhadap profil sensori kecil dalam kondisi ini. Cakupan: commercial flat-bottom paper-filter drip brewer.

**Batasan:** Satu kopi dan rentang suhu terbatas; panel deskriptif terlatih, bukan uji kesukaan semua pengguna. Tidak membuktikan suhu selalu tidak penting, berlaku sama pada V60, atau umur biji memerlukan +2°C.

**Keselarasan:** Dukungan **langsung** pada lingkup bukti yang dibaca. Klaim mempertahankan syarat strength/extraction dikendalikan dan membatasi kesimpulan pada drip yang diuji.

**Akses:** DOI/Nature langsung terblokir tool; full PDF terbitan di repositori UC Davis berhasil dibaca. Full text terbitan dapat dibaca melalui repositori primer alternatif; ini tidak membuktikan akses langsung DOI berhasil.

**Sumber verifikasi:** [Primer 1](https://escholarship.org/content/qt7200z8cg/qt7200z8cg.pdf) · [Primer 2](https://pubmed.ncbi.nlm.nih.gov/33020560/).

**Koreksi penulis (2021):** Typo takaran mineral air dikoreksi dari per liter menjadi per 100 liter. Tidak mengubah klaim sempit sensori yang ditampilkan. DOI `10.1038/s41598-021-82505-9`; [tautan koreksi](https://doi.org/10.1038/s41598-021-82505-9). Keberadaan koreksi terverifikasi pada PubMed; teks koreksi terbaca dari indeks PDF penerbit, direct open PDF/PMC terblokir. Bukti tambahan: [verifikasi 1](https://pubmed.ncbi.nlm.nih.gov/33495504/) · [verifikasi 2](https://www.nature.com/articles/s41598-021-82505-9.pdf#page=1).

## Batas ilmiah lintas referensi dan H001

- **Umur kopi saja tidak menetapkan rasio ideal.** KB-004 membahas full immersion mendekati kesetimbangan, bukan aturan penyesuaian rasio V60 berdasarkan umur.
- **Umur kopi saja tidak menetapkan suhu ideal.** KB-003 membandingkan kondisi hot/cold yang juga berbeda durasi. KB-007 mengendalikan strength/extraction dalam kondisi drip tertentu. Keduanya tidak membuktikan langkah +2°C untuk kopi lebih tua.
- **Umur kopi saja tidak menetapkan grind ideal.** KB-005 mengkaji suhu biji saat grinding, bukan koreksi grind akibat hari setelah roasting atau konversi klik antargrinder.
- **21 hari bukan kedaluwarsa.** Acuan freshness awal dapat diubah dan memberi konteks pribadi. Ia bukan indikator tunggal mutu rasa, jaminan freshness, atau pemicu ilmiah wajib mengubah parameter.
- **H001 tetap hipotesis pribadi yang belum tervalidasi secara universal.** Cakupannya V60, Arabica, roast medium yang diketahui. Rasio dengan penyebut −2, suhu +2°C dalam batas input eksperimen, dan grind sedikit lebih halus harus berlabel **usulan eksperimen**, satu parameter per percobaan.
- **Tidak ada sumber di atas yang memvalidasi paket numerik H001 sebagai optimum.** Isian processing/storage tidak membenarkan koreksi angka. Saran tidak boleh otomatis menimpa kalkulator atau resep.
- **Bukti dan batas akses harus tetap terlihat.** Ketujuh klaim yang sempit dapat dipertahankan; tidak ada alasan untuk menambah matriks parameter, skor keyakinan, atau klaim full-text-reviewed untuk KB-004/005/006 sebelum verifikasi lanjut.

## Tindak lanjut

- Full text KB-004/005/006: pending external verification; jangan memperluas klaim di luar abstrak yang tersedia.
- KB-007: pertahankan catatan koreksi per 100 liter; akses langsung teks koreksi melalui penerbit masih terbatas pada audit ini. Fitur tidak menyalin resep mineral air tersebut.
- Tidak ditemukan klaim aplikasi saat ini yang harus dihapus karena tidak didukung. Tautan kanonis yang diblokir tool tidak dinyatakan rusak; statusnya dibedakan dari akses melalui sumber primer alternatif.
- Audit ini hanya membuat dokumen review. Tidak melakukan publikasi, perubahan produksi, atau verifikasi visual Android.
