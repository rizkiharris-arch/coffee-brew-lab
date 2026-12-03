'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../app.js');
const legacy = require('./fixtures/v1-core.cjs');
const bean = require('../bean-intelligence.js');

const now = '2026-12-03T12:00:00.000Z';
const metadata = {
  roastDate: '2024-02-28', roastLevel: 'medium', species: 'arabica',
  processingMethod: 'Natural · catatan gw', packageOpeningDate: '2024-02-29',
  storageMethod: 'Kemasan asli tertutup', grinderIdentity: 'Grinder uji', grinderSetting: '20 klik'
};
const fields = {
  name: 'V60 contoh sintetis', date: '2024-03-01', category: 'manual',
  tool: 'V60', beans: 'Biji contoh', coffeeGrams: 15, waterMl: 225,
  temperatureC: 92, grind: 'Medium', durationSeconds: 180,
  process: 'Blooming, lalu tuang bertahap.', ingredients: 'Es di luar rasio',
  tastingNotes: 'Manis, citrus.',
  scores: { sweetness: 4, acidity: 3, bitterness: 2, body: 3, overall: 5 }
};
const legacyFixture = {
  app: 'Coffee Brew Lab', schemaVersion: 1, exportedAt: now,
  recipes: [{ id: 'recipe-synthetic', versions: [
    { id: 'version-one', number: 1, ...fields },
    { id: 'version-two', number: 2, ...fields, date: '2024-03-03', coffeeGrams: 16, waterMl: 240 }
  ] }]
};
const withMetadata = () => core.updateVersion(core.normalizeData(legacyFixture), 'recipe-synthetic', 'version-one', { beanMetadata: metadata });
const projectLegacy = data => ({ schemaVersion: 1, recipes: data.recipes.map(recipe => ({ id: recipe.id, versions: recipe.versions.map(version => {
  const { beanMetadata, ...oldFields } = version;
  return oldFields;
}) })) });

test('both legacy backup envelopes migrate to schema 2 with exact legacy values and identities', () => {
  const fixture = structuredClone(legacyFixture);
  const source = JSON.stringify(fixture);
  for (const text of [source, legacy.serializeBackup(legacy.normalizeData(fixture), now)]) {
    const result = core.parseBackup(text);
    assert.equal(result.schemaVersion, 2);
    assert.deepEqual(projectLegacy(result), legacy.parseBackup(text));
    assert.deepEqual(result.recipes[0].versions.map(version => [version.id, version.number]), [['version-one', 1], ['version-two', 2]]);
    assert.ok(result.recipes[0].versions.every(version => version.beanMetadata === null));
  }
  assert.equal(JSON.stringify(fixture), source);
});

test('accepted legacy year-zero brew dates remain importable without invented metadata', () => {
  const fixture = structuredClone(legacyFixture);
  fixture.recipes[0].versions[0].date = '0000-01-01';
  assert.equal(legacy.parseBackup(JSON.stringify(fixture)).recipes[0].versions[0].date, '0000-01-01');
  const result = core.parseBackup(JSON.stringify(fixture));
  assert.equal(result.recipes[0].versions[0].date, '0000-01-01');
  assert.equal(result.recipes[0].versions[0].beanMetadata, null);
});

test('new recipes retain all eight metadata fields without mutating the supplied fields', () => {
  const input = { ...fields, beanMetadata: { ...metadata } };
  const before = structuredClone(input);
  const data = core.createRecipe(core.EMPTY(), input);
  const version = data.recipes[0].versions[0];
  assert.deepEqual(version.beanMetadata, metadata);
  assert.deepEqual(input, before);
  assert.notEqual(version.beanMetadata, input.beanMetadata);
  assert.equal(version.number, 1);
  assert.deepEqual(version.scores, fields.scores);
});

test('editing metadata or other recipe fields preserves IDs, old history, scores, and unedited metadata', () => {
  const initial = withMetadata();
  const before = structuredClone(initial);
  const edited = core.updateVersion(initial, 'recipe-synthetic', 'version-one', {
    beanMetadata: { ...metadata, grinderSetting: '19 klik' }
  });
  const version = edited.recipes[0].versions[0];
  assert.deepEqual(initial, before);
  assert.equal(edited.recipes[0].id, 'recipe-synthetic');
  assert.equal(version.id, 'version-one');
  assert.equal(version.number, 1);
  assert.deepEqual(version.scores, before.recipes[0].versions[0].scores);
  assert.deepEqual(edited.recipes[0].versions[1], before.recipes[0].versions[1]);
  assert.equal(version.beanMetadata.grinderSetting, '19 klik');
  const later = core.updateVersion(edited, 'recipe-synthetic', 'version-one', { tastingNotes: 'Sedikit lebih manis.' });
  assert.deepEqual(later.recipes[0].versions[0].beanMetadata, version.beanMetadata);
  const cleared = core.updateVersion(later, 'recipe-synthetic', 'version-one', { beanMetadata: null });
  assert.equal(cleared.recipes[0].versions[0].beanMetadata, null);
  assert.deepEqual(later.recipes[0].versions[0].beanMetadata, version.beanMetadata);
});

test('duplicating an older selected version copies its metadata, not the latest version metadata', () => {
  const first = withMetadata();
  const second = core.updateVersion(first, 'recipe-synthetic', 'version-two', {
    beanMetadata: { ...metadata, species: 'robusta', grinderSetting: '30 klik' }
  });
  const before = structuredClone(second);
  const result = core.duplicateVersion(second, 'recipe-synthetic', 'version-one', { waterMl: 210 });
  const versions = result.recipes[0].versions;
  assert.deepEqual(second, before);
  assert.equal(versions.length, 3);
  assert.equal(versions[2].number, 3);
  assert.ok(!['version-one', 'version-two'].includes(versions[2].id));
  assert.deepEqual(versions[2].beanMetadata, metadata);
  assert.equal(versions[2].waterMl, 210);
  assert.deepEqual(versions.slice(0, 2), before.recipes[0].versions);
  versions[2].beanMetadata.grinderSetting = '18 klik';
  assert.equal(versions[0].beanMetadata.grinderSetting, '20 klik');
});

test('schema 2 backup round-trip retains metadata and old apps explicitly reject it', () => {
  const data = withMetadata();
  const exported = core.serializeBackup(data, now);
  assert.equal(JSON.parse(exported).schemaVersion, 2);
  assert.deepEqual(core.parseBackup(exported), data);
  assert.equal(JSON.parse(exported).exportedAt, now);
  assert.throws(() => legacy.parseBackup(exported), /versi format 1/);
  const restored = core.parseBackup(exported);
  assert.deepEqual(restored.recipes[0].versions[0].beanMetadata, metadata);
  assert.deepEqual(restored.recipes[0].versions.map(version => version.id), ['version-one', 'version-two']);
});

test('all roast and species values, explicit unknown, and omitted metadata survive export and restore', () => {
  const choices = [
    ...bean.ROAST_LEVELS.map(roastLevel => ({ roastLevel })),
    ...bean.SPECIES.map(species => ({ species })),
    null
  ];
  for (const beanMetadata of choices) {
    const data = core.createRecipe(core.EMPTY(), { ...fields, beanMetadata });
    const restored = core.parseBackup(core.serializeBackup(data, now));
    assert.deepEqual(restored, data);
    if (beanMetadata === null) assert.equal(restored.recipes[0].versions[0].beanMetadata, null);
    else for (const [key, value] of Object.entries(beanMetadata)) assert.equal(restored.recipes[0].versions[0].beanMetadata[key], value);
  }
});

test('unknown fields are rejected at every backup level instead of silently discarding metadata', () => {
  const fixtures = [
    { ...withMetadata(), futureEnvelope: 'keep me' },
    withMetadata(), withMetadata(), withMetadata(), withMetadata()
  ];
  fixtures[1].recipes[0].futureRecipe = 'keep me';
  fixtures[2].recipes[0].versions[0].futureVersion = 'keep me';
  fixtures[3].recipes[0].versions[0].scores.futureScore = 3;
  fixtures[4].recipes[0].versions[0].beanMetadata.futureMetadata = 'keep me';
  for (const fixture of fixtures) {
    const before = JSON.stringify(fixture);
    assert.throws(() => core.parseBackup(before), /belum didukung/);
    assert.equal(JSON.stringify(fixture), before);
  }
  const disguised = structuredClone(legacyFixture);
  disguised.recipes[0].versions[0].beanMetadata = metadata;
  assert.throws(() => core.parseBackup(JSON.stringify(disguised)), /format cadangan 2/);
});

test('invalid date edits and metadata imports fail without changing the existing journal', () => {
  const data = withMetadata();
  const before = structuredClone(data);
  assert.throws(() => core.updateVersion(data, 'recipe-synthetic', 'version-one', { beanMetadata: { ...metadata, roastDate: '2024-03-02' } }), /setelah tanggal seduh/);
  assert.throws(() => core.updateVersion(data, 'recipe-synthetic', 'version-one', { date: '2024-02-27' }), /setelah tanggal seduh/);
  const invalid = structuredClone(data);
  invalid.recipes[0].versions[0].beanMetadata.packageOpeningDate = '2024-02-30';
  assert.throws(() => core.parseBackup(JSON.stringify(invalid)), /belum valid/);
  assert.deepEqual(data, before);
});

test('comparison adds all eight metadata attributes and uses each version historical brew date for roast age', () => {
  const data = core.updateVersion(withMetadata(), 'recipe-synthetic', 'version-two', {
    beanMetadata: { ...metadata }
  });
  const [left, right] = data.recipes[0].versions;
  const rows = core.compareVersions(left, right);
  for (const key of bean.METADATA_KEYS) {
    const row = rows.find(item => item.key === 'beanMetadata.' + key);
    assert.ok(row, 'missing metadata comparison: ' + key);
    assert.equal(row.different, false);
  }
  const age = rows.find(row => row.key === 'roastAgeDays');
  assert.ok(age);
  assert.match(age.left, /\b2\b/);
  assert.match(age.right, /\b4\b/);
  assert.equal(age.different, true);
  assert.equal(rows.length, 28);
  assert.equal(rows.find(row => row.key === 'coffeeGrams').different, true);
});

test('comparison distinguishes changed metadata from missing values without inventing freshness', () => {
  const data = withMetadata();
  const [left, right] = data.recipes[0].versions;
  const rows = core.compareVersions(left, right);
  for (const key of bean.METADATA_KEYS) assert.equal(rows.find(row => row.key === 'beanMetadata.' + key).different, true, key);
  const age = rows.find(row => row.key === 'roastAgeDays');
  assert.match(age.right, /^Belum (?:diketahui|dicatat)$/);
  assert.equal(age.different, true);
  const unchanged = core.compareVersions(left, left);
  assert.ok(unchanged.every(row => row.different === false));
});
