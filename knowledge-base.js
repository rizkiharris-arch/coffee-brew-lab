(function (root) {
  'use strict';

  // Curated local references. Reading this file never contacts the source sites.
  // Experimental H001 settings belong to the hypothesis tool, not these findings.
  const entries = [
    {
      id: 'KB-001',
      claim: 'Biji kopi melepas CO₂ setelah roasting; menggiling mempercepat perubahan ini.',
      explanation: 'Degassing dan perubahan aroma berjalan selama penyimpanan. Artikel SCA menjelaskan kaitannya dengan freshness, blooming pada filter brewing, dan crema pada espresso.',
      evidenceCategory: 'scientific-evidence',
      applicableMethods: ['all'],
      limitations: 'Ringkasan sains SCA, bukan uji penyesuaian resep. Acuan sekitar tiga minggu dari degassing bukan tanggal kedaluwarsa universal, ukuran pasti kualitas rasa, atau alasan wajib mengubah suhu, rasio, dan grind.',
      sourceTitle: 'Coffee Decoded: What is “freshly roasted” coffee?',
      publicationYear: 2026,
      sourceUrl: 'https://sca.coffee/sca-news/coffee-decoded-9-fresh-coffee',
      verificationUrl: 'https://sca.coffee/sca-news?offset=1786431289779',
      sourceType: 'science-communication',
      sourceAccess: 'full-text',
      reviewDate: '2026-12-03'
    },
    {
      id: 'KB-002',
      claim: 'Staling dipengaruhi oksigen, kelembapan, suhu penyimpanan, dan kondisi whole bean atau ground.',
      explanation: 'Kehilangan aroma dan reaksi kimia setelah roasting dapat mengubah rasa. Menggiling memperbesar permukaan yang terpapar dan mempercepat perubahan selama penyimpanan.',
      evidenceCategory: 'scientific-evidence',
      applicableMethods: ['all'],
      limitations: 'Tinjauan naratif SCA merangkum beragam penelitian, bukan model umur simpan setiap kopi. Suhu penyimpanan berbeda dari suhu air brewing. Tidak ada rumus koreksi parameter resep berdasarkan umur biji.',
      sourceTitle: 'What is the Shelf Life of Roasted Coffee? A Literature Review on Coffee Staling',
      publicationYear: 2012,
      sourceUrl: 'https://sca.coffee/sca-news/2012/02/15/what-is-the-shelf-life-of-roasted-coffee-a-literature-review-on-coffee-staling-bjcx7',
      sourceType: 'narrative-review',
      sourceAccess: 'full-text',
      reviewDate: '2026-12-03'
    },
    {
      id: 'KB-003',
      claim: 'Roast level dan kondisi hot atau cold brewing berkaitan dengan ekstraksi sejumlah komponen kimia kopi.',
      explanation: 'Percobaan pada Arabica Kolombia light, medium, dan dark membandingkan immersion dengan air panas awal 100°C selama 6 menit dan air suhu ruang selama 7 jam. Beberapa ukuran kimia hasil seduhannya berbeda.',
      evidenceCategory: 'scientific-evidence',
      applicableMethods: ['hot-immersion', 'cold-immersion'],
      limitations: 'Kondisi laboratorium memakai satu asal kopi dan rasio 20 g:200 ml. Ini bukan uji V60, umur pascasangrai, peningkatan suhu 2°C, atau preferensi rasa pemilik. Hasilnya tidak menetapkan suhu optimal untuk setiap roast level.',
      sourceTitle: 'Physiochemical Characteristics of Hot and Cold Brew Coffee Chemistry: The Effects of Roast Level and Brewing Temperature on Compound Extraction',
      publicationYear: 2020,
      sourceUrl: 'https://doi.org/10.3390/foods9070902',
      sourceType: 'controlled-study',
      sourceAccess: 'full-text',
      reviewDate: '2026-12-03'
    },
    {
      id: 'KB-004',
      claim: 'Pada full immersion mendekati kesetimbangan, rasio air dan kopi memengaruhi kekuatan seduhan.',
      explanation: 'Model desorpsi menjelaskan hubungan rasio, konsentrasi seduhan, dan extraction yield pada full immersion. Kekuatan seduhan dan extraction yield adalah dua ukuran berbeda.',
      evidenceCategory: 'scientific-evidence',
      applicableMethods: ['full-immersion'],
      limitations: 'Model full immersion tidak langsung berlaku sebagai aturan V60 atau percolation. Penelitian ini tidak memvalidasi koreksi penyebut rasio berdasarkan umur kopi. Verifikasi kali ini mencakup metadata dan abstrak.',
      sourceTitle: 'An equilibrium desorption model for the strength and extraction yield of full immersion brewed coffee',
      publicationYear: 2021,
      sourceUrl: 'https://doi.org/10.1038/s41598-021-85787-1',
      verificationUrl: 'https://escholarship.org/uc/item/37k3b0dp',
      sourceType: 'experimental-model',
      sourceAccess: 'abstract-only',
      reviewDate: '2026-12-03'
    },
    {
      id: 'KB-005',
      claim: 'Suhu biji saat digiling dapat memengaruhi distribusi ukuran partikel.',
      explanation: 'Penelitian grinding menguji biji dari beberapa asal pada kondisi suhu biji yang berbeda. Suhu yang dibahas di sini adalah suhu biji saat grinding, bukan suhu air seduh.',
      evidenceCategory: 'scientific-evidence',
      applicableMethods: ['grinding'],
      limitations: 'Bukan penelitian umur pascasangrai atau aturan bahwa kopi lebih tua wajib digiling lebih halus. Tidak memberi konversi klik antargrinder atau membuktikan satu langkah grind tertentu optimal. Verifikasi kali ini mencakup abstrak PubMed; halaman PMC meminta pemeriksaan browser.',
      sourceTitle: 'The effect of bean origin and temperature on grinding roasted coffee',
      publicationYear: 2016,
      sourceUrl: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4834475/',
      verificationUrl: 'https://pubmed.ncbi.nlm.nih.gov/27086837/',
      sourceType: 'controlled-study',
      sourceAccess: 'abstract-only',
      reviewDate: '2026-12-03'
    },
    {
      id: 'KB-006',
      claim: 'Cara membuka, menutup, dan menyimpan kemasan memengaruhi perubahan indikator freshness.',
      explanation: 'Penelitian membandingkan beberapa cara penyimpanan setelah kemasan kopi dibuka. Perbedaan indikator kimia diamati pada biji Arabica dalam kondisi kemasan dan penyimpanan yang diuji.',
      evidenceCategory: 'scientific-evidence',
      applicableMethods: ['all'],
      limitations: 'Hasil pada kemasan tertentu tidak menjadi peringkat universal semua canister. Durasi resting dalam metode bukan batas kedaluwarsa. Tidak ada koreksi numerik resep dari jenis penyimpanan. Judul, tahun, DOI, dan abstrak diverifikasi lewat repositori ZHAW; full text belum berhasil diperiksa.',
      sourceTitle: 'Effects of different coffee storage methods on coffee freshness after opening of packages',
      publicationYear: 2022,
      sourceUrl: 'https://www.sciencedirect.com/science/article/pii/S2214289422000850',
      verificationUrl: 'https://digitalcollection.zhaw.ch/items/48122922-c9a1-49de-94f8-1d74c0d33c5c',
      sourceType: 'controlled-study',
      sourceAccess: 'abstract-only',
      reviewDate: '2026-12-03'
    },
    {
      id: 'KB-007',
      claim: 'Pada drip brew yang diuji, pengaruh suhu pada profil sensori kecil ketika strength dan extraction dikendalikan.',
      explanation: 'Penelitian membandingkan 87, 90, dan 93°C sambil mengendalikan TDS, extraction yield, dan suhu penyajian. Variabel lain disesuaikan untuk mencapai strength dan extraction yang ditargetkan.',
      evidenceCategory: 'scientific-evidence',
      applicableMethods: ['drip-filter'],
      limitations: 'Bukan bukti suhu selalu tidak penting atau aturan untuk setiap V60 dan umur kopi. Kesimpulan terbatas pada rentang dan kontrol eksperimen. Tidak membuktikan peningkatan 2°C sebagai koreksi wajib pada kopi lebih tua.',
      sourceTitle: 'Brew temperature, at fixed brew strength and extraction, has little impact on the sensory profile of drip brew coffee',
      publicationYear: 2020,
      sourceUrl: 'https://doi.org/10.1038/s41598-020-73341-4',
      verificationUrl: 'https://escholarship.org/content/qt7200z8cg/qt7200z8cg.pdf',
      correctionUrl: 'https://doi.org/10.1038/s41598-021-82505-9',
      correctionNote: 'Author Correction (2021): takaran mineral air pada Methods adalah per 100 liter, bukan per liter. Fitur ini tidak menyalin formula mineral air tersebut.',
      sourceType: 'controlled-study',
      sourceAccess: 'full-text',
      reviewDate: '2026-12-03'
    }
  ];

  for (const entry of entries) {
    Object.freeze(entry.applicableMethods);
    Object.freeze(entry);
  }
  const api = Object.freeze({ entries: Object.freeze(entries) });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CoffeeKnowledgeBase = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
