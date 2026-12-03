'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const legacy = require('./fixtures/v1-core.cjs');
const { migrateStorage, StorageMigrationError } = require('../storage-migration.js');

const KEY = 'coffee-brew-lab:data:v1';
const RECOVERY = KEY + ':pre-v2';
const full = {
  id: 'version-a', number: 1, name: 'Synthetic V60', date: '2026-10-23', category: 'manual',
  tool: 'V60', beans: 'Synthetic beans', coffeeGrams: 15.123456, waterMl: 234.56789,
  temperatureC: 92, grind: '20 clicks', durationSeconds: 165,
  process: 'Blooming\nSynthetic steps', ingredients: 'Synthetic ice', tastingNotes: '<&> Synthetic notes',
  scores: { sweetness: 4, acidity: 3, bitterness: 2, body: 3, overall: 5 }
};
const fixture = () => ({ schemaVersion: 1, recipes: [{ id: 'recipe-a', versions: [structuredClone(full)] }] });
// Stand-in for the supplied application validator: tests isolate migration's
// storage guarantees instead of duplicating bean-metadata validation rules.
function normalize(source) {
  if (source.schemaVersion === 1) {
    const result = legacy.normalizeData(source);
    result.schemaVersion = 2;
    for (const recipe of result.recipes) for (const version of recipe.versions) version.beanMetadata = null;
    return result;
  }
  if (source.schemaVersion !== 2) throw new Error('Unsupported schema');
  return structuredClone(source);
}
function store(raw, recovery = null) {
  const values = new Map([[KEY, raw]]);
  if (recovery !== null) values.set(RECOVERY, recovery);
  const writes = [], reads = [];
  return {
    values, writes, reads,
    getItem(key) { reads.push(key); return values.get(key) ?? null; },
    setItem(key, value) { writes.push([key, value]); values.set(key, value); }
  };
}
function migrate(storage, raw, customNormalize = normalize) {
  return migrateStorage(storage, { key: KEY, expectedRaw: raw, normalize: customNormalize });
}
function hasCode(code, primaryWritten = false) {
  return error => error instanceof StorageMigrationError && error.code === code && error.primaryWritten === primaryWritten;
}

test('migration module loads without reading browser storage and exposes its browser API', () => {
  const context = { localStorage: new Proxy({}, { get() { throw new Error('Unexpected global storage access'); } }) };
  vm.runInNewContext(readFileSync(path.join(__dirname, '../storage-migration.js'), 'utf8'), context);
  assert.equal(typeof context.CoffeeStorageMigration.migrateStorage, 'function');
});

test('schema 1 migration preserves exact raw recovery and all legacy values before writing schema 2', () => {
  const raw = JSON.stringify(fixture(), null, 2) + '\n';
  const storage = store(raw);
  const result = migrate(storage, raw);
  assert.equal(result.recoveryKey, RECOVERY);
  assert.equal(storage.values.get(RECOVERY), raw);
  assert.equal(storage.values.get(KEY), result.raw);
  assert.deepEqual(result.data, normalize(fixture()));
  assert.deepEqual(JSON.parse(result.raw), result.data);
  assert.deepEqual(storage.writes.map(([key]) => key), [RECOVERY, KEY]);
  assert.equal(result.data.recipes[0].versions[0].coffeeGrams, full.coffeeGrams);
});

test('migration works with the real V1.2 normalizer and its resulting backup is rejected safely by V1.0', () => {
  const core = require('../app.js');
  const source = fixture();
  const raw = JSON.stringify(source, null, 2);
  const storage = store(raw);
  const result = migrate(storage, raw, core.normalizeData);
  assert.deepEqual(result.data, core.normalizeData(source));
  assert.deepEqual(core.parseBackup(core.serializeBackup(result.data)), result.data);
  assert.throws(() => legacy.parseBackup(core.serializeBackup(result.data)));
  assert.equal(storage.values.get(RECOVERY), raw);
});

test('minimal legacy fields use old defaults and version sorting without changing IDs or history', () => {
  const source = { schemaVersion: 1, recipes: [{ id: 'recipe-min', versions: [
    { id: 'version-8', number: 8, name: '  Synthetic cold brew  ', category: 'cold' },
    { id: 'version-3', number: 3, name: 'Older version', category: 'manual' }
  ] }] };
  const raw = JSON.stringify(source);
  const storage = store(raw);
  const result = migrate(storage, raw);
  assert.deepEqual(result.data, normalize(source));
  assert.deepEqual(result.data.recipes[0].versions.map(version => [version.id, version.number]), [['version-3', 3], ['version-8', 8]]);
  assert.equal(storage.values.get(RECOVERY), raw);
});

test('identical existing recovery is reused without being overwritten', () => {
  const raw = JSON.stringify(fixture());
  const storage = store(raw, raw);
  migrate(storage, raw);
  assert.deepEqual(storage.writes.map(([key]) => key), [KEY]);
  assert.equal(storage.values.get(RECOVERY), raw);
});

test('different existing recovery is retained while the new raw source gets another immutable snapshot', () => {
  const raw = JSON.stringify(fixture());
  const storage = store(raw, 'older exact recovery');
  const result = migrate(storage, raw);
  assert.equal(storage.values.get(KEY), result.raw);
  assert.equal(storage.values.get(RECOVERY), 'older exact recovery');
  assert.equal(storage.values.get(RECOVERY + ':1'), raw);
  assert.equal(result.recoveryKey, RECOVERY + ':1');
});

test('invalid source, missing raw, unsupported schema or invalid normalization never writes storage', () => {
  for (const raw of [null, '{invalid', 'null', JSON.stringify({ schemaVersion: 3, recipes: [] })]) {
    const storage = store(raw);
    assert.throws(() => migrate(storage, raw), hasCode('invalid-data'));
    assert.deepEqual(storage.writes, []);
  }
  const raw = JSON.stringify(fixture());
  for (const normalizeInvalid of [() => ({ schemaVersion: 1, recipes: [] }), () => { throw new Error('Rejected metadata'); }]) {
    const storage = store(raw);
    assert.throws(() => migrate(storage, raw, normalizeInvalid), hasCode('invalid-data'));
    assert.deepEqual(storage.writes, []);
    assert.equal(storage.values.get(KEY), raw);
  }
});

test('losing or modifying legacy IDs, history, parameters or scores is rejected before a recovery write', () => {
  const raw = JSON.stringify(fixture());
  const changes = [
    data => { data.recipes[0].id = 'changed'; },
    data => { data.recipes[0].versions[0].id = 'changed'; },
    data => { data.recipes[0].versions[0].number = 9; },
    data => { data.recipes[0].versions[0].coffeeGrams = 15.1235; },
    data => { data.recipes[0].versions[0].tastingNotes = ''; },
    data => { data.recipes[0].versions[0].scores.overall = 1; },
    data => { data.recipes[0].versions = []; },
    data => { data.recipes = []; }
  ];
  for (const change of changes) {
    const storage = store(raw);
    const normalizer = source => { const data = normalize(source); change(data); return data; };
    assert.throws(() => migrate(storage, raw, normalizer), hasCode('invalid-data'));
    assert.deepEqual(storage.writes, []);
    assert.equal(storage.values.get(KEY), raw);
  }
});

test('round-trip metadata loss is rejected before any storage write', () => {
  const raw = JSON.stringify(fixture());
  const storage = store(raw);
  const normalizer = source => {
    const data = normalize(source);
    data.recipes[0].versions[0].beanMetadata = source.schemaVersion === 1 ? { roastLevel: 'medium' } : null;
    return data;
  };
  assert.throws(() => migrate(storage, raw, normalizer), hasCode('invalid-data'));
  assert.deepEqual(storage.writes, []);
});

test('a normalizer mutating its input cannot hide loss of original legacy fields', () => {
  const raw = JSON.stringify(fixture());
  const storage = store(raw);
  const normalizer = source => {
    source.recipes[0].versions[0].waterMl = 1;
    return normalize(source);
  };
  assert.throws(() => migrate(storage, raw, normalizer), hasCode('invalid-data'));
  assert.deepEqual(storage.writes, []);
});

test('a stale primary value stops before creating recovery', () => {
  const raw = JSON.stringify(fixture());
  const storage = store('new value from another tab');
  assert.throws(() => migrate(storage, raw), hasCode('conflict'));
  assert.deepEqual(storage.writes, []);
  assert.equal(storage.values.get(KEY), 'new value from another tab');
});

test('a primary change during recovery is detected without overwriting another tab', () => {
  const raw = JSON.stringify(fixture());
  const storage = store(raw);
  const set = storage.setItem.bind(storage);
  storage.setItem = (key, value) => { set(key, value); if (key === RECOVERY) storage.values.set(KEY, 'concurrent journal'); };
  assert.throws(() => migrate(storage, raw), hasCode('conflict'));
  assert.equal(storage.values.get(KEY), 'concurrent journal');
  assert.equal(storage.values.get(RECOVERY), raw);
  assert.deepEqual(storage.writes.map(([key]) => key), [RECOVERY]);
});

test('quota or blocked writes for recovery and primary leave the primary raw unchanged', () => {
  const raw = JSON.stringify(fixture());
  for (const failKey of [RECOVERY, KEY]) {
    const storage = store(raw);
    const set = storage.setItem.bind(storage);
    storage.setItem = (key, value) => { if (key === failKey) throw new Error('Quota exceeded or blocked'); set(key, value); };
    assert.throws(() => migrate(storage, raw), hasCode('storage-write'));
    assert.equal(storage.values.get(KEY), raw);
    assert.equal(storage.values.get(RECOVERY) ?? null, failKey === KEY ? raw : null);
  }
});

test('blocked reads before the primary write abort without changing primary data', () => {
  const raw = JSON.stringify(fixture());
  for (const failKey of [KEY, RECOVERY]) {
    const storage = store(raw);
    const get = storage.getItem.bind(storage);
    storage.getItem = key => { if (key === failKey) throw new Error('Blocked'); return get(key); };
    assert.throws(() => migrate(storage, raw), hasCode('storage-read'));
    assert.equal(storage.values.get(KEY), raw);
    assert.deepEqual(storage.writes, []);
  }
});

test('recovery must read back exactly before the primary can be written', () => {
  const raw = JSON.stringify(fixture());
  const storage = store(raw);
  const set = storage.setItem.bind(storage);
  storage.setItem = (key, value) => set(key, key === RECOVERY ? 'different recovery' : value);
  assert.throws(() => migrate(storage, raw), hasCode('recovery-conflict'));
  assert.equal(storage.values.get(KEY), raw);
  assert.deepEqual(storage.writes.map(([key]) => key), [RECOVERY]);
});

test('post-write conflict reports possible primary changes and never rolls back another tab', () => {
  const raw = JSON.stringify(fixture());
  const storage = store(raw);
  const set = storage.setItem.bind(storage);
  storage.setItem = (key, value) => { set(key, value); if (key === KEY) storage.values.set(KEY, 'new journal after migration'); };
  assert.throws(() => migrate(storage, raw), hasCode('post-write-conflict', true));
  assert.equal(storage.values.get(KEY), 'new journal after migration');
  assert.equal(storage.values.get(RECOVERY), raw);
  assert.deepEqual(storage.writes.map(([key]) => key), [RECOVERY, KEY]);
});

test('post-write read failure is distinguished from a failure before the primary write', () => {
  const raw = JSON.stringify(fixture());
  const storage = store(raw);
  const get = storage.getItem.bind(storage);
  storage.getItem = key => {
    if (key === KEY && storage.writes.some(([written]) => written === KEY)) throw new Error('Blocked after write');
    return get(key);
  };
  assert.throws(() => migrate(storage, raw), hasCode('storage-read', true));
  assert.equal(JSON.parse(storage.values.get(KEY)).schemaVersion, 2);
  assert.equal(storage.values.get(RECOVERY), raw);
});

test('opening an existing schema 2 journal is idempotent and never rewrites primary or recovery', () => {
  const data = normalize(fixture());
  data.recipes[0].versions[0].beanMetadata = { roastDate: '2026-10-01', roastLevel: 'medium' };
  const raw = JSON.stringify(data, null, 2) + '\n';
  const storage = store(raw, 'original old recovery');
  const first = migrate(storage, raw);
  const second = migrate(storage, raw);
  assert.deepEqual(first, { data, raw, recoveryKey: null });
  assert.deepEqual(second, first);
  assert.deepEqual(storage.writes, []);
  assert.equal(storage.values.get(RECOVERY), 'original old recovery');
});

test('numbered recovery snapshots reuse identical raw and remain individual importable JSON without overwriting originals', () => {
  const raw = JSON.stringify(fixture()), storage = store(raw, 'older raw retained');
  storage.values.set(RECOVERY + ':1', raw);
  const result = migrate(storage, raw);
  assert.equal(result.recoveryKey, RECOVERY + ':1');
  assert.deepEqual(storage.writes.map(([key]) => key), [KEY]);
  assert.equal(storage.values.get(RECOVERY), 'older raw retained');
  assert.equal(storage.values.get(RECOVERY + ':1'), raw);
  const entries = require('../storage-migration.js').listRecoverySnapshots(storage, KEY);
  assert.deepEqual(entries.map(entry => entry.key), [RECOVERY, RECOVERY + ':1']);
  assert.equal(legacy.parseBackup(entries[1].raw).recipes[0].id, 'recipe-a');
});

test('the bounded snapshot limit fails closed without overwriting primary or any existing recovery', () => {
  const raw = JSON.stringify(fixture()), storage = store(raw);
  const { RECOVERY_LIMIT } = require('../storage-migration.js');
  for (let index = 0; index < RECOVERY_LIMIT; index++) storage.values.set(RECOVERY + (index ? ':' + index : ''), 'existing recovery ' + index);
  assert.throws(() => migrate(storage, raw), hasCode('recovery-conflict'));
  assert.equal(storage.values.get(KEY), raw);
  assert.equal(storage.values.get(RECOVERY), 'existing recovery 0');
  assert.equal(storage.values.get(RECOVERY + ':' + (RECOVERY_LIMIT - 1)), 'existing recovery ' + (RECOVERY_LIMIT - 1));
  assert.deepEqual(storage.writes, []);
});
