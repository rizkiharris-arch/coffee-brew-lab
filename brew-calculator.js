(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CoffeeBrewCalculator = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEFAULTS = Object.freeze({ mode: 'water', coffeeGrams: 15, waterMl: 225, ratioDenominator: 15, actualWaterMl: null });
  const PRESETS = Object.freeze([8, 10, 12, 15, 16, 17, 18]);
  const LABELS = { coffeeGrams: 'Dosis kopi', waterMl: 'Air target', ratioDenominator: 'Angka rasio', actualWaterMl: 'Air aktual' };

  class CalculatorError extends Error {
    constructor(message, field) { super(message); this.name = 'CalculatorError'; this.field = field; }
  }
  const fail = (message, field) => { throw new CalculatorError(message, field); };

  function positive(value, field, optional = false) {
    if (value === null || value === undefined || (typeof value === 'string' && !value.trim())) {
      if (optional) return null;
      fail('Isi ' + LABELS[field].toLowerCase() + ' dulu.', field);
    }
    let parsed = value;
    if (typeof value === 'string') {
      const text = value.trim();
      if (!/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(text)) {
        fail(LABELS[field] + ' perlu diisi angka positif. Koma atau titik boleh dipakai untuk desimal.', field);
      }
      parsed = Number(text.replace(',', '.'));
    }
    if (typeof parsed !== 'number' || !Number.isFinite(parsed) || parsed <= 0) {
      fail(LABELS[field] + ' harus berupa angka lebih dari nol dan dalam batas hitung.', field);
    }
    return parsed;
  }

  function computed(value, field) {
    if (!Number.isFinite(value) || value <= 0) {
      fail('Hasil di luar batas hitung. Coba angka yang lebih kecil atau rasio yang berbeda.', field);
    }
    return value;
  }

  function calculate(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input) || !['water', 'coffee', 'ratio'].includes(input.mode)) {
      fail('Pilih dulu yang mau dihitung: air, kopi, atau rasio.', 'mode');
    }
    let coffeeGrams, targetWaterMl, ratioDenominator;
    if (input.mode === 'water') {
      coffeeGrams = positive(input.coffeeGrams, 'coffeeGrams');
      ratioDenominator = positive(input.ratioDenominator, 'ratioDenominator');
      targetWaterMl = computed(coffeeGrams * ratioDenominator, 'ratioDenominator');
    } else if (input.mode === 'coffee') {
      targetWaterMl = positive(input.waterMl, 'waterMl');
      ratioDenominator = positive(input.ratioDenominator, 'ratioDenominator');
      coffeeGrams = computed(targetWaterMl / ratioDenominator, 'ratioDenominator');
    } else {
      coffeeGrams = positive(input.coffeeGrams, 'coffeeGrams');
      targetWaterMl = positive(input.waterMl, 'waterMl');
      ratioDenominator = computed(targetWaterMl / coffeeGrams, 'coffeeGrams');
    }
    const actualWaterMl = positive(input.actualWaterMl, 'actualWaterMl', true);
    const actualRatioDenominator = actualWaterMl === null ? null : computed(actualWaterMl / coffeeGrams, 'actualWaterMl');
    const waterDeviationMl = actualWaterMl === null ? null : actualWaterMl - targetWaterMl;
    return { coffeeGrams, targetWaterMl, ratioDenominator, actualWaterMl, actualRatioDenominator, waterDeviationMl };
  }

  return Object.freeze({ DEFAULTS, PRESETS, calculate });
}));
