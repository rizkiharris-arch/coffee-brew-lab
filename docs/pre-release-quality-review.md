# Coffee Brew Lab V1.2 — Pre-release Quality Review

Tanggal: **3 Desember 2026**, Asia/Jakarta. Repository: `rizkiharris-arch/coffee-brew-lab`. Workspace: `/workspace/coffee-brew-lab`; branch lokal `feature/v1.2-brew-calculator`; HEAD/baseline V1.1 `2c3c8fad6e796829d1be292b99f0697df52354d1`. Seluruh implementasi V1.2 dan perbaikan review masih berupa perubahan lokal, belum commit/push.

## 1. Executive quality assessment

**GO bersyarat untuk menyiapkan preview HTTPS terisolasi dengan data sintetis setelah persetujuan terpisah. NO-GO untuk produksi saat ini.** Ini rekomendasi review, bukan izin publikasi.

Review tidak hanya menjalankan ulang tes: kode diperiksa oleh reviewer terpisah, pola kegagalan storage/race dicoba dengan fixture sintetis, urutan event kalkulator direproduksi lewat mount produksi dalam DOM simulasi, dan tujuh referensi ilmiah ditinjau ulang lewat sumber primer yang tersedia. Baseline 97/97 tes ternyata belum menangkap beberapa cacat yang dijelaskan di bawah. Setelah perbaikan, **115/115 tes otomatis lulus**.

Tidak ada data browser produksi atau jurnal pribadi yang dibaca/dimigrasikan. Bukti migrasi berasal dari fixture V1 dan storage sintetis, bukan klaim seluruh data produksi nyata sudah diuji.

Satu percobaan Chromium pada review ini gagal sebelum halaman dibuka (`setsockopt: Operation not permitted`). Tidak ada screenshot, assertion browser, atau Chrome Android visual UAT yang lulus. Inspeksi CSS dan tes DOM bukan bukti visual.

Dokumen pendamping:

- [Requirement Traceability Matrix](requirement-traceability.md): setiap requirement, implementasi, tes, hasil, batas, status penerimaan.
- [Scientific Reference Audit](scientific-reference-audit.md): tujuh klaim persis beserta sumber, penulis, temuan, metode, batas, dukungan dan akses.
- [Mobile UX, preview dan UAT Product Owner](android-uat-and-preview.md): empat viewport, opsi hosting/biaya/removal dan checklist baseline TC-01–TC-17 serta kasus tambahan.

## 2. Metode dan cakupan review

Pemeriksaan mencakup rumus/validasi/presisi kalkulator, perpindahan mode, prefill target/aktual, metadata CRUD/duplikasi/perbandingan, umur tanggal-only, H001, KB, history/form kotor, storage/migrasi/recovery/backup, CSP/XSS dari sumber, aksesibilitas dan CSS responsif. Pemisahan tugas reviewer dan probe baru dipakai untuk mencari kelemahan yang tidak tertangkap tes sebelumnya.

Hasil positif dari inspeksi:

- Tiga rumus benar; actual memakai dosis kopi tetap dan deviasi bertanda. Tidak ada penyimpanan target tambahan ke resep.
- Prefill hanya mengisi kopi/air resep baru, mempertahankan presisi dan dirty-form protection, tanpa auto-save.
- Delapan metadata bertahan pada normalisasi, edit, duplikasi dari versi terpilih, perbandingan dan backup format 2. Kosong berbeda dari `unknown` eksplisit.
- Umur historis memakai tanggal seduh versi; planning default tanggal lokal. Leap year, zona waktu dan umur negatif diuji.
- H001 hanya mengeluarkan usulan baca-saja untuk V60 + medium + Arabica yang dipilih jelas. Processing/storage tidak memicu koreksi angka.
- Teks resep/metadata dirender dengan escaping atau `textContent`; link sumber hanya HTTPS dengan `noopener noreferrer`. CSP tetap sama, tidak ada API/dependency runtime eksternal baru. Web Locks adalah API browser lokal, bukan layanan eksternal.
- Tidak ditemukan jalur XSS konkret pada review sumber. Ini bukan hasil penetration test browser.
- Modul hitung, metadata, KB dan migrasi terpisah dari pengikatan DOM; tidak ditambah framework atau layanan server.

## 3. Temuan kode dan perbaikan

Severity menunjukkan dampak saat ditemukan. Status sesudah perbaikan dibedakan dari bukti browser yang belum ada.

| ID | Severity | Cacat sebelum review | Perbaikan / bukti | Status akhir |
| --- | --- | --- | --- | --- |
| QR-01 | **High** | `localStorage` read/compare/write bukan CAS. Interleaving sintetis dapat menyisipkan write B setelah pemeriksaan A; migrasi menimpa B dan melaporkan sukses. | `app.js` `withJournalWrite()` memberi exclusive Web Lock pada seluruh persist/restore/migrasi; pengecekan raw dilakukan di dalam lock. Dua konteks V1.2 dengan antrean lock diuji; write kedua yang stale ditolak. Tanpa secure context/Web Locks, write gagal aman. | **Dimitigasi untuk V1.2 yang mengikuti lock, bukan jaminan absolut.** Kode V1.1/penulis lain tidak dapat dipaksa ikut lock. Tutup tab lama; residual High untuk rollout produksi. Browser multi-tab belum diuji. |
| QR-02 | **Medium** | Snapshot `:pre-v2` berbeda dari primary schema 1 membuat aktivasi menolak, sementara semua restore diblokir sampai aktivasi: dead-end setelah rollback/re-migrasi. | Migrator mempertahankan base snapshot dan memilih slot `:pre-v2:1`, dst. Snapshot identik dipakai ulang; tidak ada overwrite. Cadangan menyediakan unduhan JSON asli setiap snapshot. | **Diperbaiki otomatis/simulasi.** Maksimal 1.000 snapshot; quota masih dapat menghentikan migrasi dengan aman. |
| QR-03 | **Medium** | Ekspor normal menyerialisasi `state.data` walau primary sudah berubah dari tab lain. | `prepareStandardBackup()` membandingkan primary dengan `state.raw` dan menolak ekspor stale. `currentPrimaryRaw()` membaca raw terkini untuk rescue. | **Diperbaiki otomatis/simulasi.** Backup adalah snapshot saat pemeriksaan, bukan janji memuat perubahan yang belum terjadi. |
| QR-04 | **Medium** | Backup valid yang dihasilkan sendiri dapat >5 MiB dan ditolak importer UI; tidak ada peringatan sebelum unduhan. | Ekspor standar memeriksa ukuran UTF-8 sebelum download/timestamp. Batas 5 MiB tidak diubah. Ekspor raw tetap tersedia tanpa memotong data. | **Klaim backup menyesatkan diperbaiki; dukungan round-trip >5 MiB belum tersedia.** Raw besar bukan backup standar yang dinyatakan siap direstore. Keputusan ukuran/data besar tetap terbuka. |
| QR-05 | **Medium** | Setelah 15 g × 17 → 255 ml, ganti ke Hitung Kopi memakai hidden input 225 ml dan mengubah dosis menjadi 13,24 g. | Handler `input` mengabaikan select mode; `change` mengisi field baru dari hasil valid sebelumnya dengan presisi penuh. Tes menjalankan event `input` → `change`, seluruh mode, nilai invalid dan transfer. | **Diperbaiki melalui tes event DOM simulasi.** Belum browser. |
| QR-06 | **Medium** | Validator menerima tahun `0000`, tetapi native date input mensyaratkan tahun positif dan dapat mengosongkan nilai saat editor dibuka/simpan. | `setDateInputValue()` mencoba native date lalu fallback text jika browser menyanitasi nilai yang diterima. Berlaku pada brew/roast/open date; resep normal kembali memakai date picker. Tes menyimulasikan sanitasi dan edit/save. | **Diperbaiki otomatis/simulasi.** Perilaku date picker Android tetap UAT. Dasar sanitasi: [HTML Date input](https://html.spec.whatwg.org/multipage/input.html#date-state-(type=date)) dan [valid date string](https://html.spec.whatwg.org/multipage/common-microsyntaxes.html#valid-date-string). |
| QR-07 | **Low** | Angka positif kecil tampil sebagai 0 g/0 ml/1:0; deviasi kecil dapat tampil `-0 ml`. | UI memakai `<0,01`, rasio `1:(<0,01)`, dan deviasi `-<0,01`/`+<0,01`; angka internal tetap utuh. Tes mount/event/render dan reset ditambah. | **Diperbaiki otomatis/simulasi.** Kejelasan untuk pengguna perlu UAT. |
| QR-08 | **Low** | Nomor TC pada checklist README merupakan urutan lokal yang berbeda dari acceptance criteria baseline. | Langkah lokal dinamai UAT-C01–17; TC-01–17 asli dipetakan di RTM dan checklist pre-release. | **Dokumentasi diperbaiki.** |

Tidak ada temuan **Critical** yang terkonfirmasi pada review ini. Ini bukan jaminan tidak ada bug yang hanya muncul dalam browser/perangkat nyata.

Risiko verifikasi, bukan bug UI yang dinyatakan terbukti: empat ukuran belum diukur di browser; TalkBack/live announcements, keyboard, safe-area dan rapid Back saat write masih perlu UAT. Bean Intelligence memiliki banyak field setelah disclosure dibuka; beban baca perlu dinilai PO, tanpa redesign tambahan di luar scope.

### File yang diubah khusus untuk review

- `app.js`: lock/async write, penanganan write pending dan readback, ekspor fresh/size/raw, recovery UI hooks, fallback date.
- `storage-migration.js`: snapshot berbeda bernomor dan daftar snapshot.
- `index.html`: label dan daftar unduhan recovery.
- `brew-tools-ui.js`: mode switching dan presentasi angka kecil.
- `tests/navigation.test.js`, `tests/storage-migration.test.js`: regresi data/integrasi terkait.
- `tests/brew-tools-ui.test.js` baru: mount produksi dan urutan event UI simulasi.
- `README.md` serta empat dokumen `docs/`: traceability, temuan/fixes, ilmu, recovery/rollback, preview dan UAT.

File implementasi V1.2 lain dari pekerjaan sebelumnya tetap dipertahankan. Tidak ada perubahan pada fixture V1 yang dipatok.

## 4. Storage Migration and Recovery Assessment

### Invarian dan bukti

| Pemeriksaan release-critical | Bukti saat review | Penilaian |
| --- | --- | --- |
| Data V1.0/V1.1 masuk ke V1.2 | Fixture full/minimal/empty dan proyeksi setiap legacy scalar/score | Lulus otomatis; salinan data PO nyata belum diuji |
| ID/history/nomor/skor/parameter dipertahankan | Core compatibility, metadata persistence, `preservesLegacy()` dan integration tests | Lulus untuk fixture; tidak membuat versi baru saat migrasi |
| Delapan metadata export/restore | Format 2 round-trip, enum/kosong/unknown, edit/duplikasi/compare | Lulus dalam batas file UI ≤5 MiB |
| Idempotent | Schema 2 tidak menulis ulang; snapshot raw identik dipakai ulang | Lulus otomatis |
| Snapshot utuh dan dapat dipakai | Raw source byte-for-byte, numbered snapshots, tiap raw JSON dapat diparse/didownload | Lulus otomatis/simulasi; cek file nyata Downloads saat UAT |
| Gagal sebelum primary write | Validation, read/permission/quota/recovery conflict injection | Primary tidak ditimpa; snapshot yang sudah dibuat boleh tetap ada |
| Hasil write tidak pasti | Readback gagal/berbeda → blok normal write/export dan minta reload, tanpa rollback | Lulus simulasi |
| Corrupt storage | Raw rescue, normal write diblokir, restore eksplisit dari raw yang belum berubah | Lulus simulasi; data asli produksi tidak disentuh |
| Multi-tab | Exclusive lock + expected raw untuk semua write V1.2, guard selama antre | Lulus simulasi antar-V1.2; legacy writer tetap residual, browser pending |
| Kompatibilitas lama | V1.2 import 1/2, export 2; core lama menolak 2 | Terkomunikasikan; rollback kode tidak mengubah format data |

Key utama tetap `coffee-brew-lab:data:v1`; suffix `v1` adalah namespace historis, bukan schema aktif. Primary schema 1 hanya dibaca ke memori sebelum aktivasi. Aktivasi eksplisit melakukan validasi, verifikasi nilai lama, round-trip, snapshot, expected-raw check, write, dan readback di dalam exclusive V1.2 lock.

Snapshot `coffee-brew-lab:data:v1:pre-v2` dan slot bernomor tidak dihapus/diganti otomatis. Snapshot menambah pemakaian quota; data lama+baru dapat memerlukan kira-kira dua kali ruang, ditambah snapshot lain yang sudah ada. `localStorage` tetap bukan transaksi multi-key. Tidak ada rollback otomatis setelah write yang mungkin sudah digantikan pihak lain.

### Prosedur kegagalan migrasi / recovery

1. **Hentikan penulisan.** Salin draft yang belum disimpan di tempat aman. Tutup semua tab versi lama; jangan memakai jurnal produksi sebagai alat eksperimen.
2. **Amankan sumber.** Di Cadangan gunakan unduhan raw primary terkini dan seluruh snapshot yang relevan. Periksa file nyata di Downloads; toast dan timestamp bukan bukti file tersimpan. Jangan unggah file pribadi ke repo, server root, GitHack atau laporan review.
3. **Jika gagal sebelum primary write:** primary format 1 masih utuh. Atasi izin/ruang browser tanpa menghapus data aplikasi. Reload lalu ulangi aktivasi. Snapshot identik dipakai ulang; snapshot berbeda ditempatkan di slot baru. Jangan menimpa snapshot lama untuk memaksa proses.
4. **Jika konflik/read failure setelah write:** jangan memasang raw lama secara otomatis. Simpan raw/snapshot, reload V1.2, lalu periksa format dan jurnal yang benar-benar tersimpan. Jika terbaca, buat backup format 2 terbaru sebelum tindakan penggantian.
5. **Jika primary rusak:** unduh raw rusak lebih dahulu. Pilih backup valid yang sudah diperiksa (format 2 untuk mempertahankan metadata baru). Restore mengganti seluruh jurnal setelah konfirmasi, bukan merge. Expected raw tetap diperiksa; perubahan tab lain harus diselesaikan lewat reload, bukan overwrite paksa.
6. **Jika perlu memakai snapshot format 1:** pilih snapshot secara sadar berdasarkan isi/ID/versinya. Snapshot mewakili keadaan sebelum migrasi tertentu; perubahan sesudah snapshot, termasuk metadata baru, tidak otomatis ada di dalamnya. Amankan backup format 2 terlebih dahulu bila masih bisa dibaca. Nomor snapshot menunjukkan slot, bukan jaminan snapshot itu mencakup catatan terbaru.
7. **Jika file raw >5 MiB:** raw tetap disimpan utuh, tetapi importer biasa belum mendukungnya. Jangan memotong JSON, mengubah schema, atau menghapus sebagian resep. Hentikan restore biasa dan minta review data/keputusan ukuran terpisah. Jalur UI untuk file besar ini belum dinyatakan selesai.
8. **Jika HTTPS/Web Locks tidak tersedia:** tidak ada primary write. Gunakan Chrome/URL HTTPS yang sudah diverifikasi mendukungnya; kalkulator, pembacaan dan raw rescue tetap dapat digunakan. Jangan mengatasi ini dengan menonaktifkan pemeriksaan keamanan.

Semua latihan recovery dilakukan pada origin preview terpisah memakai fixture/salinan, bukan origin produksi. Tidak ada prosedur yang mengharuskan menghapus/reset workspace atau browser production storage.

### Prosedur rollback produksi — rencana saja

**Rollback kode ke V1.1 tidak mengembalikan kompatibilitas schema 2.** V1.1 akan menolak pembacaan normal, dan snapshot format 1 tidak memuat perubahan setelah migrasi.

1. Jangan menjalankan rollback/deployment tanpa persetujuan PO yang terpisah. Tutup tab lama dan hentikan penulisan selama penilaian.
2. Amankan backup schema 2 penuh, raw primary, dan snapshot format 1 yang tersedia. Verifikasi file Downloads. Catat jumlah resep/versi dan perubahan pascamigrasi yang perlu dipertahankan.
3. **Pilihan utama:** pertahankan data schema 2 dan perbaiki kode V1.2. Ini menghindari downgrade data.
4. Bila kode V1.1 wajib dipasang, PO harus memilih secara eksplisit: (a) mempertahankan schema 2 tetapi sementara tidak dapat membacanya di V1.1; atau (b) memulihkan snapshot schema 1 dengan menerima bahwa jurnal aktif kembali ke keadaan snapshot. Opsi (b) tidak mempertahankan metadata/catatan pascamigrasi pada jurnal aktif; backup schema 2 harus tetap disimpan terpisah untuk pemulihan V1.2.
5. Jangan mengganti `schemaVersion:2` menjadi 1 atau membuang metadata untuk memaksa impor. Tidak ada konverter downgrade lossless yang disediakan.
6. Uji pilihan rollback dan restore-back-to-V1.2 pada salinan/origin terpisah terlebih dahulu. Setelah PO menyetujui tindakan konkret, barulah jadwalkan perubahan produksi dan smoke test. Review ini tidak melakukan langkah deployment atau rollback apa pun.

Kode V1.1 historis masih dapat melakukan restore penuh schema 1 setelah konfirmasi; kode V1.2 tidak dapat secara retroaktif memaksa kode lama ikut lock. Ini alasan tab lama harus ditutup dan rollout membutuhkan prosedur nyata, bukan klaim transaksi absolut.

## 5. Hasil pengujian terbaru

Baseline sebelum review: **97/97**. Sesudah fixes: **115/115**, 0 gagal/dilewati. Tambahan 18 kasus mencakup enam tes event/render UI dan 12 regresi data/navigasi/migrasi. Tes menggunakan fixture sintetis.

Perintah:

```sh
node --test --test-isolation=none --test-reporter=tap tests/*.test.js
```

Pemeriksaan sintaks seluruh JS aplikasi/tes/fixture, `git diff --check`, aset lokal, unique HTML IDs/label/descriptions, CSP sama dengan baseline, serta fixture V1 immutable juga dijalankan. Hasil lengkap disimpan di `/workspace/scratch/coffee-brew-lab-v1.2-prerelease-test-results.txt`.

Tes DOM/history, sanitasi date dan antrean Web Lock memakai simulasi. Mereka mengeksekusi fungsi/handler produksi, tetapi **bukan** uji Chromium, tab Chrome nyata, screenshot, keyboard Android, TalkBack atau visual UAT. Satu launch Chromium gagal sebelum page; tidak dicoba berulang.

## 6. Scientific Knowledge Base assessment

Audit per sumber tersedia di [dokumen ilmiah](scientific-reference-audit.md). Klaim sempit KB-001–007 didukung langsung pada lingkup masing-masing. Full text KB-004/005/006 tetap pending external verification; detail di luar abstrak tidak dianggap sudah diperiksa. Canonical URL yang diblokir tool tidak disebut sebagai akses browser yang berhasil.

Tidak ditemukan dukungan ilmiah untuk hubungan universal umur kopi → rasio/suhu/grind optimal. Implementasi mempertahankan H001 sebagai hipotesis pribadi; langkah −2/+2°C/finer adalah usulan, 21 hari bukan kedaluwarsa, dan pengguna dianjurkan mengubah satu parameter per percobaan. Tidak ada parameter yang ditimpa otomatis.

## 7. Preview, UAT dan release blockers

Preview utama yang diusulkan: **Cloud HTTP Preview terautentikasi untuk pemilik**, pada URL HTTPS/origin terpisah yang diverifikasi. Saat audit `portals: []`, sehingga perlu konfigurasi dan persetujuan setup lebih dahulu. Tidak ada URL live atau server yang sudah dibuat. Alternatif beserta biaya/dependensi/removal: [strategi preview dan UAT](android-uat-and-preview.md).

GitHack SHA adalah fallback **sintetis saja**: host bersama tidak mengisolasi localStorage dan cache publik tidak dapat dijamin terhapus dengan menghapus branch. Jangan gunakan backup pribadi di sana.

| Blocker / batas | Preview terisolasi sintetis | Produksi |
| --- | --- | --- |
| Browser/Android belum berjalan: 320/360/390/412, overflow, keyboard, focus/TalkBack, rapid Back saat write | Tujuan UAT preview; belum acceptance | Blocker penerimaan UI/integrasi sampai bukti nyata |
| Secure context/Web Locks belum diuji di Chrome Android target | Verifikasi dahulu sebelum latihan tulis/migrasi | Blocker runtime sampai diuji |
| Penulis V1.1/nonkooperatif di origin sama masih dapat berlomba | Hanya jalankan kode V1.2 pada origin uji; tutup tab lama | Residual High; prosedur rollout/penutupan tab dan penerimaan risiko wajib. Requirement multi-tab absolut belum sepenuhnya terpenuhi |
| Jurnal/raw >5 MiB tidak bisa standard UI round-trip | Gunakan fixture kecil; uji batas secara aman | Blocker untuk dataset tersebut sampai ada kebijakan/solusi ukuran yang disetujui; jangan mengeklaim semua ukuran didukung |
| Full text KB-004/005/006 belum dibaca langsung | Klaim tetap sempit dan akses terbatas ditampilkan | Bukan bukti baru untuk memperluas rekomendasi; verifikasi eksternal diperlukan sebelum klaim di luar abstrak |
| Belum ada portal/host preview terisolasi terverifikasi | Setup membutuhkan persetujuan terpisah | Bukan persetujuan produksi |

**Keputusan:** layak melanjutkan **persiapan** preview terisolasi sintetis setelah persetujuan, untuk memperoleh bukti Android yang belum ada. Jangan memakai produksi atau data pribadi pada origin bersama sebagai pengganti UAT. Produksi tetap **NO-GO** sampai blocker relevan ditutup dan PO memberi persetujuan rilis terpisah.

Tidak ada commit, push, PR, merge, deployment, atau perubahan GitHub Pages dari review ini. `main` dan `develop-v1.1` tidak diubah oleh pekerjaan ini.
