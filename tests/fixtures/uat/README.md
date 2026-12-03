# Fixture UAT Coffee Brew Lab V1.2

Seluruh file di folder ini dibuat khusus untuk **data uji sintetis**. Nama kopi, grinder, catatan, skor, dan ID adalah contoh fiktif; tidak berasal dari jurnal pengguna, backup produksi, atau akun apa pun. Tanggal dipatok agar hasil dapat diulang. Tidak ada password, token, atau kredensial.

| File | Hasil yang diharapkan |
| --- | --- |
| [synthetic-schema1-journal.json](synthetic-schema1-journal.json) | Backup format 1: 2 resep, 3 versi. V60 memiliki V1/V2; cold brew memiliki V1. Diimpor V1.2 tanpa perubahan ID/parameter/skor. Metadata belum diisi, bukan dibuat-buat. |
| [synthetic-schema2-journal.json](synthetic-schema2-journal.json) | Backup format 2 dengan 2 resep dan 3 versi yang sama, ditambah seluruh 8 field metadata per versi. Export/restore harus mempertahankan nilainya. |
| [synthetic-schema1-single-version.json](synthetic-schema1-single-version.json) | Backup format 1: 1 resep, 1 versi, memakai ID V60/V1 yang sama. Untuk regresi riwayat compare setelah restore menghapus V2 dan resep cold brew. |
| [synthetic-invalid-roast-after-brew.json](synthetic-invalid-roast-after-brew.json) | **Sengaja invalid.** Roast date V60/V1 4 Desember 2026 melewati brew date 3 Desember 2026. Import harus ditolak tanpa mengganti jurnal saat ini. |

## Nilai acuan format 2

- ID resep: `synthetic-r-v60`, `synthetic-r-cold`.
- ID versi: `synthetic-v-v60-1`, `synthetic-v-v60-2`, `synthetic-v-cold-1`.
- V60 V1: kopi 15 g, air 225 ml, suhu 92°C, rasio 1:15; overall 4. Roast 10 November → brew 3 Desember = **23 hari**.
- V60 V2: kopi 15 g, air 210 ml, suhu 94°C, rasio 1:14; overall 5. Roast 9 November → brew 3 Desember = **24 hari**. Roast/open date, setelan grinder, parameter, dan skor tertentu berbeda.
- Perbedaan V1/V2 hanya dibuat untuk menguji compare dan persistence, bukan hasil penelitian atau validasi H001. Skor palsu ini tidak menganjurkan mengubah beberapa parameter sekaligus; eksperimen nyata tetap satu parameter per percobaan.
- Cold brew: kopi 50 g, air 500 ml, rasio 1:10, durasi 43.200 detik = 12 jam; overall 3 dan empat skor karakter kosong (`null`). Roast 20 November → brew 3 Desember = **13 hari**.
- Semua versi memakai tanggal seduh `2026-12-03`. Umur harus tetap 23/24/13 hari ketika dibuka pada hari lain.
- V60 memakai Arabica/medium, cold brew memakai blend/medium-dark. `tool: "Hario V60"` adalah teks jurnal; pengguna tetap harus memilih metode V60 secara eksplisit di Bean Intelligence. Aplikasi tidak boleh menebak kelayakan H001 dari nama alat.

## Cara pakai di Android

1. Buka file JSON melalui tautan unduhan yang disediakan bersama preview/feature branch. Jika GitHub menampilkan source, buka **Raw/Download** lalu simpan file di Downloads. Pastikan nama dan isi bertanda sintetis.
2. Pastikan URL aplikasi adalah origin preview HTTPS terpisah dari produksi. Pada Cadangan, pilih file di Downloads, baca ringkasan, lalu konfirmasi hanya bila jurnal yang diganti adalah jurnal uji.
3. Mulai dari format 2 untuk UAT editor, metadata, compare, export dan restore. Gunakan format 1 untuk uji kompatibilitas impor. File invalid harus ditolak.
4. **Import file format 1 melalui V1.2 langsung menormalisasi hasilnya menjadi format 2. Ini menguji importer, bukan aktivasi migrasi primary schema 1.** Untuk uji migrasi asli, petugas teknis perlu menyiapkan primary sintetis schema 1 pada origin preview yang disetujui sebelum membuka aplikasi, kemudian PO menjalankan aktivasi. Tidak ada seeding otomatis di aplikasi.
5. Jangan memasukkan file produksi/pribadi ke repository atau origin bersama seperti GitHack. Semua file di folder ini boleh dibagikan sebagai contoh karena sintetis.

Checklist lengkap: [controlled-preview-uat.md](../../../docs/controlled-preview-uat.md).
