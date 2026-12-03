'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const bean = require('../bean-intelligence.js');

const fields = {
  roastDate: '2026-10-01', roastLevel: 'medium', species: 'arabica',
  processingMethod: 'Natural', packageOpeningDate: '2026-10-10',
  storageMethod: 'Kemasan asli, tertutup', grinderIdentity: 'Grinder contoh', grinderSetting: '20 klik'
};
const context = { method: 'v60', metadata: fields, brewDate: '2026-11-01', baselineRatioDenominator: 16, baselineTemperatureC: 92 };

test('all five roast levels and explicit unknown remain distinct from missing metadata', () => {
  assert.deepEqual(bean.ROAST_LEVELS, ['light', 'light-medium', 'medium', 'medium-dark', 'dark', 'unknown']);
  for (const roastLevel of bean.ROAST_LEVELS) assert.equal(bean.validateMetadata({ roastLevel }).roastLevel, roastLevel);
  assert.equal(bean.validateMetadata(), null);
  assert.equal(bean.validateMetadata(null), null);
  assert.equal(bean.validateMetadata({}), null);
  assert.equal(bean.validateMetadata({ roastLevel: '', species: '  ' }), null);
  const unknown = bean.validateMetadata({ roastLevel: 'unknown', species: 'unknown' });
  assert.equal(unknown.roastLevel, 'unknown');
  assert.equal(unknown.roastDate, null);
  assert.equal(unknown.species, 'unknown');
});

test('species choices and all eight metadata fields validate without guessing or changing input', () => {
  assert.deepEqual(bean.SPECIES, ['arabica', 'robusta', 'liberica', 'blend', 'other', 'unknown']);
  for (const species of bean.SPECIES) assert.equal(bean.validateMetadata({ species }).species, species);
  const input = Object.freeze({ ...fields, processingMethod: '  Natural, catatan gw  ' });
  const clean = bean.validateMetadata(input, { brewDate: '2026-10-23' });
  assert.deepEqual(Object.keys(clean), bean.METADATA_KEYS);
  assert.deepEqual(clean, input);
  assert.notEqual(clean, input);
  assert.deepEqual(bean.validateMetadata(JSON.parse(JSON.stringify(clean))), clean);
});

test('unsupported fields, enums, types, and oversized metadata are rejected instead of discarded', () => {
  for (const value of [[], 'Arabica', 42, new Date()]) assert.throws(() => bean.validateMetadata(value), bean.BeanError);
  for (const input of [{ extra: 'preserve me' }, { roastLevel: 'Medium' }, { species: 'Arabica' }, { grinderSetting: 20 }, { storageMethod: 'x'.repeat(201) }]) {
    assert.throws(() => bean.validateMetadata(input), bean.BeanError);
  }
  assert.throws(() => bean.validateMetadata(JSON.parse('{"__proto__":{"roastLevel":"medium"}}')), /field yang belum didukung/);
  assert.equal({}.roastLevel, undefined);
});

test('historical roast age uses the supplied brew date, including missing values and same-day roasting', () => {
  assert.equal(bean.roastAgeDays('2020-01-01', '2020-01-22'), 21);
  assert.equal(bean.roastAgeDays('2020-01-22', '2020-01-22'), 0);
  assert.equal(bean.roastAgeDays(null, '2020-01-22'), null);
  assert.equal(bean.roastAgeDays('2020-01-01', ''), null);
  assert.equal(bean.roastAgeDays(), null);
  assert.equal(bean.validateMetadata({ roastDate: '2020-01-01' }).roastDate, '2020-01-01');
  assert.equal(bean.roastAgeDays(bean.validateMetadata({ species: 'arabica' }).roastDate, '2020-01-22'), null);
});

test('negative roast ages and impossible Gregorian dates are rejected with a relevant field', () => {
  assert.throws(() => bean.roastAgeDays('2026-10-24', '2026-10-23'), error => error.field === 'roastDate');
  assert.throws(() => bean.validateMetadata({ roastDate: '2026-10-24' }, { brewDate: '2026-10-23' }), /setelah tanggal seduh/);
  for (const date of ['2026-02-29', '2024-02-30', '1900-02-29', '2026-13-01', '2026-00-01', '2026-10-00', '2026-1-01', '2026-10-23T00:00:00Z']) {
    assert.throws(() => bean.roastAgeDays(date, '2026-10-23'), bean.BeanError);
    assert.throws(() => bean.validateMetadata({ packageOpeningDate: date }), error => error.field === 'packageOpeningDate');
  }
  assert.throws(() => bean.roastAgeDays(null, 'invalid'), error => error.field === 'brewDate');
});

test('leap days, century rules, and years below 100 retain calendar-day accuracy', () => {
  assert.equal(bean.roastAgeDays('2024-02-28', '2024-03-01'), 2);
  assert.equal(bean.roastAgeDays('2023-02-28', '2023-03-01'), 1);
  assert.equal(bean.roastAgeDays('2000-02-28', '2000-03-01'), 2);
  assert.equal(bean.roastAgeDays('1900-02-28', '1900-03-01'), 1);
  assert.equal(bean.roastAgeDays('0099-12-31', '0100-01-01'), 1);
  assert.equal(bean.roastAgeDays('0000-02-28', '0000-03-01'), 2);
  assert.equal(bean.validateMetadata(undefined, { brewDate: '0000-01-01' }), null);
  assert.equal(bean.roastAgeDays('0001-01-01', '0001-01-02'), 1);
});

test('planning defaults to local calendar date while historical ages stay stable across timezone boundaries', () => {
  const previousZone = process.env.TZ;
  try {
    for (const [zone, expected] of [['Pacific/Kiritimati', '2026-12-04'], ['Etc/GMT+12', '2026-12-03'], ['America/New_York', '2026-12-03']]) {
      process.env.TZ = zone;
      assert.equal(bean.localDate(new Date('2026-12-03T23:30:00Z')), expected, zone);
      assert.equal(bean.roastAgeDays('2024-03-09', '2024-03-11'), 2, zone);
    }
  } finally {
    if (previousZone === undefined) delete process.env.TZ;
    else process.env.TZ = previousZone;
  }
  assert.throws(() => bean.localDate(new Date('invalid')), bean.BeanError);
});

test('H001 exposes only explicit experiments for known V60 medium Arabica and never mutates baseline', () => {
  const input = structuredClone(context);
  const before = JSON.stringify(input);
  const experiment = bean.exploreHypothesis(input);
  assert.equal(experiment.id, 'H001');
  assert.equal(experiment.category, 'personal-hypothesis');
  assert.equal(experiment.experimentCategory, 'suggested-experiment');
  assert.equal(experiment.applicable, true);
  assert.equal(experiment.roastAgeDays, 31);
  assert.equal(experiment.ratioDenominator, 14);
  assert.equal(experiment.temperatureC, 94);
  assert.match(experiment.grindSuggestion, /lebih halus/);
  assert.match(experiment.grindSuggestion, /tidak ada konversi klik otomatis/);
  assert.match(experiment.warning, /satu parameter per percobaan/);
  assert.match(experiment.warning, /belum terbukti/);
  assert.equal(JSON.stringify(input), before);
});

test('H001 never extends automatically to other methods, roasts, species, or unknown metadata', () => {
  const variants = [
    ...['manual', 'espresso', 'cold', 'V60', undefined].map(method => ({ ...context, method })),
    ...bean.ROAST_LEVELS.filter(level => level !== 'medium').map(roastLevel => ({ ...context, metadata: { ...fields, roastLevel } })),
    ...bean.SPECIES.filter(species => species !== 'arabica').map(species => ({ ...context, metadata: { ...fields, species } })),
    { ...context, metadata: null }, { ...context, metadata: {} }
  ];
  for (const input of variants) {
    const experiment = bean.exploreHypothesis(input);
    assert.equal(experiment.applicable, false);
    assert.ok(experiment.reasons.length);
    assert.equal(experiment.ratioDenominator, null);
    assert.equal(experiment.temperatureC, null);
    assert.equal(experiment.grindSuggestion, '');
  }
});

test('freshness reference is configurable context, not a fixed eligibility threshold or expiration', () => {
  const young = bean.exploreHypothesis({ ...context, brewDate: '2026-10-02' });
  const old = bean.exploreHypothesis(context);
  const adjusted = bean.exploreHypothesis({ ...context, freshnessReferenceDays: 40 });
  assert.equal(young.pastFreshnessReference, false);
  assert.equal(old.pastFreshnessReference, true);
  assert.equal(adjusted.pastFreshnessReference, false);
  assert.equal(young.applicable, true);
  assert.equal(young.ratioDenominator, old.ratioDenominator);
  assert.equal(adjusted.temperatureC, old.temperatureC);
  assert.equal(bean.exploreHypothesis({ ...context, metadata: { ...fields, roastDate: null } }).pastFreshnessReference, null);
  for (const freshnessReferenceDays of [0, -1, 1.5, Infinity, NaN, '21', null]) {
    assert.throws(() => bean.exploreHypothesis({ ...context, freshnessReferenceDays }), error => error.field === 'freshnessReferenceDays');
  }
});

test('invalid experimental baselines never generate zero, negative, infinite, or clamped suggestions', () => {
  for (const baselineRatioDenominator of [undefined, null, '16', 2, 1, 0, -1, NaN, Infinity, Number.MAX_VALUE]) {
    assert.equal(bean.exploreHypothesis({ ...context, baselineRatioDenominator }).ratioDenominator, null);
  }
  for (const baselineTemperatureC of [undefined, null, '92', 0, -1, 99, 100, 102, NaN, Infinity, Number.MAX_VALUE]) {
    assert.equal(bean.exploreHypothesis({ ...context, baselineTemperatureC }).temperatureC, null);
  }
  assert.equal(bean.exploreHypothesis({ ...context, baselineTemperatureC: 98 }).temperatureC, 100);
  assert.equal(bean.exploreHypothesis({ ...context, baselineTemperatureC: 90 }).temperatureC, 92);
  assert.equal(bean.exploreHypothesis({ ...context, baselineRatioDenominator: 10 }).ratioDenominator, 8);
});

test('recorded processing and storage change context only, not numeric experiment steps', () => {
  const first = bean.exploreHypothesis(context);
  const changed = bean.exploreHypothesis({ ...context, metadata: { ...fields, processingMethod: 'Washed', storageMethod: 'Wadah contoh lain', grinderSetting: '7', grinderIdentity: 'Grinder lain' } });
  assert.equal(changed.ratioDenominator, first.ratioDenominator);
  assert.equal(changed.temperatureC, first.temperatureC);
  assert.equal(changed.grindSuggestion, first.grindSuggestion);
});
