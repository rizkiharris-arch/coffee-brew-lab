(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CoffeeBeanIntelligence = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const ROAST_LEVELS = Object.freeze(['light', 'light-medium', 'medium', 'medium-dark', 'dark', 'unknown']);
  const SPECIES = Object.freeze(['arabica', 'robusta', 'liberica', 'blend', 'other', 'unknown']);
  const METADATA_KEYS = Object.freeze(['roastDate', 'roastLevel', 'species', 'processingMethod', 'packageOpeningDate', 'storageMethod', 'grinderIdentity', 'grinderSetting']);
  const LABELS = {
    roastDate: 'Tanggal roasting', roastLevel: 'Roast level', species: 'Jenis kopi',
    processingMethod: 'Proses pascapanen', packageOpeningDate: 'Tanggal kemasan dibuka',
    storageMethod: 'Cara penyimpanan', grinderIdentity: 'Grinder', grinderSetting: 'Setelan grinder',
    brewDate: 'Tanggal seduh'
  };

  class BeanError extends Error {
    constructor(message, field) { super(message); this.name = 'BeanError'; this.field = field; }
  }
  const fail = (message, field) => { throw new BeanError(message, field); };
  const missing = value => value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

  // A calendar date has no timezone. setUTCFullYear also handles years 0000–0099,
  // for which Date.UTC(year, ...) would otherwise assume the twentieth century.
  function dayOrdinal(value, field) {
    if (missing(value)) return null;
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail(LABELS[field] + ' belum valid. Pakai tanggal yang lengkap.', field);
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    date.setUTCHours(0, 0, 0, 0);
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
      fail(LABELS[field] + ' belum valid. Cek tanggalnya lagi, ya.', field);
    }
    return date.getTime() / 86400000;
  }

  function roastAgeDays(roastDate, brewDate) {
    const roast = dayOrdinal(roastDate, 'roastDate');
    const brew = dayOrdinal(brewDate, 'brewDate');
    if (roast === null || brew === null) return null;
    if (roast > brew) fail('Tanggal roasting nggak boleh setelah tanggal seduh.', 'roastDate');
    return brew - roast;
  }

  function localDate(now = new Date()) {
    if (!now || typeof now.getTime !== 'function' || !Number.isFinite(now.getTime())) fail('Tanggal planning belum valid.', 'brewDate');
    return [String(now.getFullYear()).padStart(4, '0'), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  }

  function validateMetadata(input, { brewDate } = {}) {
    if (input === undefined || input === null) {
      if (!missing(brewDate)) dayOrdinal(brewDate, 'brewDate');
      return null;
    }
    if (Object.prototype.toString.call(input) !== '[object Object]') fail('Format info biji kopi belum valid.', 'beanMetadata');
    for (const key of Object.keys(input)) {
      if (!METADATA_KEYS.includes(key)) fail('Info biji kopi punya field yang belum didukung: ' + key + '. Data belum diubah.', 'beanMetadata');
    }
    const clean = {};
    for (const key of METADATA_KEYS) {
      const value = input[key];
      if (missing(value)) { clean[key] = null; continue; }
      if (typeof value !== 'string' || value.length > 200) fail(LABELS[key] + ' perlu berupa teks, maksimal 200 karakter.', key);
      clean[key] = value;
    }
    if (clean.roastLevel !== null && !ROAST_LEVELS.includes(clean.roastLevel)) fail('Pilih roast level yang tersedia, atau kosongkan dulu.', 'roastLevel');
    if (clean.species !== null && !SPECIES.includes(clean.species)) fail('Pilih jenis kopi yang tersedia, atau kosongkan dulu.', 'species');
    dayOrdinal(clean.roastDate, 'roastDate');
    dayOrdinal(clean.packageOpeningDate, 'packageOpeningDate');
    roastAgeDays(clean.roastDate, brewDate);
    return METADATA_KEYS.every(key => clean[key] === null) ? null : clean;
  }

  function exploreHypothesis({ method, metadata, brewDate, baselineRatioDenominator, baselineTemperatureC, freshnessReferenceDays = 21 } = {}) {
    if (!Number.isSafeInteger(freshnessReferenceDays) || freshnessReferenceDays < 1) {
      fail('Referensi freshness perlu berupa jumlah hari bulat lebih dari nol.', 'freshnessReferenceDays');
    }
    const bean = validateMetadata(metadata, { brewDate });
    const age = roastAgeDays(bean && bean.roastDate, brewDate);
    const reasons = [];
    if (method !== 'v60') reasons.push('H001 hanya dibahas untuk V60, bukan semua manual brew.');
    if (!bean || bean.roastLevel !== 'medium') reasons.push('H001 butuh roast level medium yang sudah diketahui.');
    if (!bean || bean.species !== 'arabica') reasons.push('H001 butuh Arabica yang sudah diketahui, bukan blend atau jenis yang belum jelas.');
    const applicable = reasons.length === 0;
    const notes = [];
    let ratioDenominator = null, temperatureC = null;
    if (age === null) notes.push('Umur setelah roasting belum diketahui. Isi tanggal roasting dan tanggal seduh untuk melihat konteksnya.');
    if (applicable) {
      if (typeof baselineRatioDenominator === 'number' && Number.isFinite(baselineRatioDenominator) && baselineRatioDenominator > 2 && baselineRatioDenominator - 2 < baselineRatioDenominator) {
        ratioDenominator = baselineRatioDenominator - 2;
      } else notes.push('Isi rasio baseline dengan penyebut lebih dari 2 sebelum mencoba usulan rasio.');
      // This is an input guard for this V60 experiment, not a scientific optimum
      // or a new restriction on historical recipes. Do not clamp a +2°C step.
      if (typeof baselineTemperatureC === 'number' && Number.isFinite(baselineTemperatureC) && baselineTemperatureC > 0 && baselineTemperatureC + 2 <= 100) {
        temperatureC = baselineTemperatureC + 2;
      } else notes.push('Usulan suhu +2°C hanya ditampilkan kalau baseline dan hasilnya berada di atas 0 sampai 100°C.');
    }
    return {
      id: 'H001', category: 'personal-hypothesis', experimentCategory: 'suggested-experiment',
      applicable, reasons, notes, roastAgeDays: age, freshnessReferenceDays,
      pastFreshnessReference: age === null ? null : age >= freshnessReferenceDays,
      ratioDenominator, temperatureC,
      grindSuggestion: applicable ? 'Coba satu langkah kecil ke gilingan yang lebih halus. Arah dan besar langkah bergantung pada grinder; tidak ada konversi klik otomatis.' : '',
      warning: 'H001 adalah hipotesis brewing pribadi, belum terbukti sebagai aturan universal. Ubah satu parameter per percobaan. Referensi freshness bukan tanggal kedaluwarsa atau pemicu koreksi resep. Nilai kalkulator dan resep tidak diubah otomatis.'
    };
  }

  return Object.freeze({ ROAST_LEVELS, SPECIES, METADATA_KEYS, BeanError, validateMetadata, roastAgeDays, localDate, exploreHypothesis });
});
