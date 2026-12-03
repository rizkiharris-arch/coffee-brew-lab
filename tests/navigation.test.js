'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const core = require('../app.js');
const Bean = require('../bean-intelligence.js');
const Migration = require('../storage-migration.js');
function locksQueue() {
  let tail = Promise.resolve();
  const calls = [];
  return { calls, request(name, options, action) {
    calls.push({ name, mode: options.mode });
    const result = tail.then(() => action({ name }));
    tail = result.catch(() => {});
    return result;
  } };
}

// These tests execute the real route/render functions with small DOM/history stubs.
// They verify route recovery, comparison metadata, and unsaved editor transfer;
// they are not browser, layout or Android tests.
function harness(storage, options = {}) {
  const nodes = new Map();
  function node(id) {
    if (nodes.has(id)) return nodes.get(id);
    let html = '', fieldValue = '';
    const classes = new Set();
    const element = {
      id, type: 'text', textContent: '', hidden: false, disabled: false, validity: { badInput: false },
      get value() { return fieldValue; },
      set value(value) { fieldValue = options.sanitizeYearZero && this.type === 'date' && /^0000-/.test(String(value)) ? '' : String(value); },
      dataset: {}, attributes: {}, classList: {
        toggle(name, force) { if (force) classes.add(name); else classes.delete(name); },
        contains(name) { return classes.has(name); }, add(name) { classes.add(name); }
      },
      focus() {}, setAttribute(key, value) { this.attributes[key] = value; },
      getAttribute(key) { return this.attributes[key] ?? null; },
      removeAttribute(key) { delete this.attributes[key]; },
      querySelectorAll() { return []; }, querySelector() { return null; }, closest() { return null; }, scrollIntoView() {},
      reset() {
        for (const field of nodes.values()) if (field.id !== 'compare-left' && field.id !== 'compare-right') field.value = '';
      },
      showModal() { this.open = true; }, close() { this.open = false; },
      get innerHTML() { return html; },
      set innerHTML(value) {
        html = value;
        if (id === 'compare-left' || id === 'compare-right') {
          this.value = /<option value="([^"]*)"/.exec(value)?.[1] || '';
        }
      }
    };
    nodes.set(id, element);
    return element;
  }
  const views = ['home', 'editor', 'detail', 'compare', 'backup', 'tools'].map(view => node(view + '-view'));
  const navButtons = ['home', 'new', 'backup', 'tools'].map(value => {
    const button = node('nav-' + value);
    button.dataset.nav = value;
    button.classList.add('nav-button');
    return button;
  });
  const filters = ['all', 'different'].map(value => {
    const button = node('filter-' + value);
    button.dataset.compareFilter = value;
    return button;
  });
  const replacements = [], pushes = [];
  let storageAccesses = 0;
  const context = vm.createContext({
    module: { exports: {} },
    CoffeeBeanIntelligence: Bean,
    CoffeeStorageMigration: Migration,
    TextEncoder,
    isSecureContext: options.secure !== false,
    navigator: { locks: Object.hasOwn(options, 'locks') ? options.locks : locksQueue() },
    document: {
      body: { dataset: {} },
      getElementById: node,
      createElement() { return node('created-' + nodes.size); },
      querySelectorAll(selector) {
        if (selector === '.view') return views;
        if (selector === '[data-compare-filter]') return filters;
        if (selector === '[data-nav]') return navButtons;
        if (selector.startsWith('#recipe-form input,')) return [node('recipe-name'), node('coffee-grams'), ...navButtons, node('import-file'), node('restore-button'), node('activate-v2')];
        return [];
      }
    },
    scrollY: 0,
    scrollTo({ top }) { context.scrollY = top; },
    history: {
      replaceState(route) { replacements.push(JSON.parse(JSON.stringify(route))); },
      pushState(route) { pushes.push(route); }
    },
    localStorage: {
      getItem(key) {
        storageAccesses++;
        if (storage) return storage.getItem(key);
        throw new Error('Routes must not read journal storage');
      },
      setItem(key, value) {
        storageAccesses++;
        if (storage) return storage.setItem(key, value);
        throw new Error('Routes must not write journal storage');
      }
    }
  });
  const source = readFileSync(path.join(__dirname, '../app.js'), 'utf8');
  const startup = "  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();";
  assert.equal(source.split(startup).length, 2, 'test harness must replace only the startup call');
  vm.runInContext(source.replace(startup,
    '  root.testUI = { state, navigation, restoreRoute, prepareCompare, renderCompare, useCalculatedRecipe, editableDecimal, navigate, load, persist, activateV2, openEditor, readForm, saveForm, prepareStandardBackup, currentPrimaryRaw, renderBackup, onHistoryChange };'), context);
  const api = context.testUI;
  api.navigation.index = 7;
  return { api, node, replacements, pushes, storageAccesses: () => storageAccesses };
}

function data(versionNumbers, dates = {}) {
  return core.normalizeData({ schemaVersion: 1, recipes: [{ id: 'recipe-a', versions: versionNumbers.map(number => ({
    id: 'version-' + number, number, name: 'V60 version ' + number,
    date: Object.hasOwn(dates, number) ? dates[number] : '2026-10-' + String(number).padStart(2, '0'),
    category: 'manual', coffeeGrams: 15, waterMl: 225 + number
  })) }] });
}
function route(overrides = {}) {
  return { view: 'compare', recipeId: 'recipe-a', versionId: 'version-1',
    compareLeft: 'version-1', compareRight: 'version-2', compareFilter: 'all', scrollY: 240, ...overrides };
}
function populateOldCompare(h) {
  h.api.state.data = data([1, 2]);
  h.api.restoreRoute(route());
  assert.equal(h.api.state.view, 'compare');
  assert.match(h.node('comparison-list').innerHTML, /data-compare-key=/);
}
function assertComparisonCleared(h) {
  assert.equal(h.node('compare-left').value, '');
  assert.equal(h.node('compare-right').value, '');
  assert.equal(h.node('compare-left').innerHTML, '');
  assert.equal(h.node('compare-right').innerHTML, '');
  assert.equal(h.node('compare-left-date').textContent, '');
  assert.equal(h.node('compare-right-date').textContent, '');
  assert.equal(h.node('comparison-list').innerHTML, '');
  assert.equal(h.node('comparison-summary').textContent, '');
  assert.equal(h.node('compare-subtitle').textContent, '');
}
function assertNoStorageOrHistoryPush(h, expectedView) {
  assert.equal(h.storageAccesses(), 0);
  assert.equal(h.pushes.length, 0, 'route recovery replaces the existing entry rather than adding one');
  assert.equal(h.api.navigation.index, 7);
  assert.equal(h.replacements.at(-1).index, 7);
  assert.equal(h.replacements.at(-1).view, expectedView);
}

test('old compare history becomes detail after restoring the same recipe with one version', () => {
  const h = harness(); populateOldCompare(h);
  h.api.state.data = data([1]);
  const before = JSON.stringify(h.api.state.data);
  h.api.restoreRoute(route());
  assert.equal(h.api.state.view, 'detail');
  assert.equal(h.api.state.versionId, 'version-1');
  assert.equal(h.node('compare-view').hidden, true);
  assert.equal(h.node('detail-view').hidden, false);
  assert.equal(h.node('compare-button').disabled, true);
  assert.equal(h.node('compare-help').hidden, false);
  assertComparisonCleared(h);
  assert.equal(JSON.stringify(h.api.state.data), before);
  assertNoStorageOrHistoryPush(h, 'detail');
});

test('a removed selected version recovers to the remaining version of the same recipe', () => {
  const h = harness(); populateOldCompare(h);
  h.api.state.data = data([1]);
  h.api.restoreRoute(route({ versionId: 'version-2' }));
  assert.equal(h.api.state.view, 'detail');
  assert.equal(h.api.state.versionId, 'version-1');
  assert.equal(h.node('detail-title').textContent, 'V60 version 1');
  assertComparisonCleared(h);
  assertNoStorageOrHistoryPush(h, 'detail');
});

test('a recipe absent from the restored backup returns home and clears stale comparison', () => {
  const h = harness(); populateOldCompare(h);
  h.api.state.data = core.EMPTY();
  h.api.restoreRoute(route());
  assert.equal(h.api.state.view, 'home');
  assert.equal(h.api.state.recipeId, null);
  assert.equal(h.api.state.versionId, null);
  assert.equal(h.node('home-view').hidden, false);
  assertComparisonCleared(h);
  assertNoStorageOrHistoryPush(h, 'home');
});

test('missing version selections in a valid comparison recover to the latest two versions', () => {
  const h = harness(); populateOldCompare(h);
  h.api.state.data = data([3, 5, 8]);
  h.api.restoreRoute(route({ versionId: 'version-2' }));
  assert.equal(h.api.state.view, 'compare');
  assert.equal(h.api.state.versionId, 'version-8');
  assert.equal(h.node('compare-left').value, 'version-5');
  assert.equal(h.node('compare-right').value, 'version-8');
  assert.equal(h.node('compare-left-date').textContent, '5 Okt 2026');
  assert.equal(h.node('compare-right-date').textContent, '8 Okt 2026');
  assert.equal((h.node('comparison-list').innerHTML.match(/data-compare-key=/g) || []).length, 28);
  assertNoStorageOrHistoryPush(h, 'compare');
});

test('valid historical pairs retain their chosen order and allow the same version', () => {
  const h = harness();
  h.api.state.data = data([1, 2, 3]);
  h.api.restoreRoute(route({ versionId: 'version-3', compareLeft: 'version-3', compareRight: 'version-1' }));
  assert.equal(h.api.state.view, 'compare');
  assert.equal(h.node('compare-left').value, 'version-3');
  assert.equal(h.node('compare-right').value, 'version-1');
  assert.equal(h.node('compare-left-date').textContent, '3 Okt 2026');
  assert.equal(h.node('compare-right-date').textContent, '1 Okt 2026');
  h.api.restoreRoute(route({ compareLeft: 'version-1', compareRight: 'version-1' }));
  assert.equal(h.node('compare-left-date').textContent, '1 Okt 2026');
  assert.equal(h.node('compare-right-date').textContent, '1 Okt 2026');
  assert.match(h.node('comparison-summary').textContent, /versi yang sama/);
  assert.equal((h.node('comparison-list').innerHTML.match(/data-compare-key=/g) || []).length, 28);
  assertNoStorageOrHistoryPush(h, 'compare');
});

test('preparing comparison for a single version reports failure and clears the old DOM', () => {
  const h = harness(); populateOldCompare(h);
  h.api.state.data = data([1]);
  assert.equal(h.api.prepareCompare('version-1', 'version-2'), false);
  assertComparisonCleared(h);
  assert.equal(h.storageAccesses(), 0);
});

test('comparison labels stay short while dates follow selection changes without modifying journal data', () => {
  const h = harness();
  h.api.state.data = data([1, 2, 12], { 2: null });
  const before = JSON.stringify(h.api.state.data);
  h.api.restoreRoute(route({ compareRight: 'version-12' }));
  for (const id of ['compare-left', 'compare-right']) {
    const options = [...h.node(id).innerHTML.matchAll(/<option value="([^"]*)">([^<]*)<\/option>/g)]
      .map(match => [match[1], match[2]]);
    assert.deepEqual(options, [['version-1', 'V1'], ['version-2', 'V2'], ['version-12', 'V12']]);
  }
  assert.equal(h.node('compare-left-date').textContent, '1 Okt 2026');
  assert.equal(h.node('compare-right-date').textContent, '12 Okt 2026');

  h.node('compare-left').value = 'version-12';
  h.node('compare-right').value = 'version-2';
  h.api.renderCompare();
  assert.equal(h.node('compare-left-date').textContent, '12 Okt 2026');
  assert.equal(h.node('compare-right-date').textContent, 'Belum dicatat');
  assert.match(h.node('comparison-summary').textContent, /antara V12 dan V2/);

  h.node('compare-left').value = 'version-1';
  h.node('compare-right').value = 'version-1';
  h.api.renderCompare();
  assert.equal(h.node('compare-left-date').textContent, '1 Okt 2026');
  assert.equal(h.node('compare-right-date').textContent, '1 Okt 2026');
  assert.match(h.node('comparison-summary').textContent, /versi yang sama/);

  h.node('compare-left').value = 'removed-version';
  h.api.renderCompare();
  assert.equal(h.node('compare-left-date').textContent, '');
  assert.equal(h.node('compare-right-date').textContent, '1 Okt 2026');
  assert.equal(JSON.stringify(h.api.state.data), before);
  assertNoStorageOrHistoryPush(h, 'compare');
});

test('Brew Tools history restores the view and active navigation without accessing journal storage', () => {
  const h = harness(); populateOldCompare(h);
  const before = JSON.stringify(h.api.state.data);
  h.api.restoreRoute(route({ view: 'tools', scrollY: 125 }));
  assert.equal(h.api.state.view, 'tools');
  assert.equal(h.node('tools-view').hidden, false);
  for (const view of ['home', 'editor', 'detail', 'compare', 'backup']) assert.equal(h.node(view + '-view').hidden, true);
  assert.equal(h.node('nav-tools').getAttribute('aria-current'), 'page');
  assert.equal(h.node('nav-home').getAttribute('aria-current'), null);
  assert.equal(h.replacements.at(-1).scrollY, 125);
  assert.equal(JSON.stringify(h.api.state.data), before);
  assertComparisonCleared(h);
  assertNoStorageOrHistoryPush(h, 'tools');
});

for (const source of ['target', 'actual']) {
  test('TC-11 ' + source + ' transfer opens an editable, unsaved new recipe at full calculation precision', async () => {
    const h = harness();
    h.api.state.data = data([1, 2]);
    h.api.restoreRoute(route({ view: 'tools' }));
    const before = JSON.stringify(h.api.state.data);
    const coffeeGrams = 250 / 15;
    const waterMl = source === 'actual' ? 200 : 250;
    const result = await h.api.useCalculatedRecipe({ coffeeGrams, waterMl, source });
    assert.equal(result, true);
    assert.equal(h.api.state.view, 'editor');
    assert.equal(h.api.state.editor.mode, 'new');
    assert.equal(h.api.state.dirty, true, 'prefill must participate in the real unsaved-form protection');
    assert.equal(Number(h.node('coffee-grams').value), coffeeGrams);
    assert.notEqual(Number(h.node('coffee-grams').value), 16.67, 'display rounding must not change the transferred amount');
    assert.equal(Number(h.node('water-ml').value), waterMl);
    assert.match(h.node('global-message').textContent, source === 'actual' ? /air aktual/ : /air target/);
    assert.match(h.node('global-message').textContent, /belum disimpan/);
    h.node('coffee-grams').value = '18,5';
    h.node('water-ml').value = '277,5';
    assert.equal(h.node('coffee-grams').value, '18,5');
    assert.equal(h.node('water-ml').value, '277,5');
    assert.equal(JSON.stringify(h.api.state.data), before, 'transfer and editing cannot create a persisted recipe');
    assert.equal(h.storageAccesses(), 0);
    assert.equal(h.pushes.length, 1);
  });
}

test('invalid transfer payloads leave existing form values and journal data untouched', async () => {
  const h = harness();
  h.api.state.data = data([1]);
  h.api.state.view = 'tools';
  h.node('recipe-name').value = 'Catatan lama';
  h.node('coffee-grams').value = '17';
  const before = JSON.stringify(h.api.state.data);
  const base = { coffeeGrams: 15, waterMl: 225, source: 'target' };
  for (const change of [{ coffeeGrams: 0 }, { coffeeGrams: Infinity }, { coffeeGrams: '15' }, { waterMl: -1 }, { waterMl: NaN }, { source: 'ambiguous' }]) {
    assert.equal(await h.api.useCalculatedRecipe({ ...base, ...change }), false);
    assert.equal(h.api.state.view, 'tools');
    assert.equal(h.node('recipe-name').value, 'Catatan lama');
    assert.equal(h.node('coffee-grams').value, '17');
  }
  assert.equal(JSON.stringify(h.api.state.data), before);
  assert.equal(h.storageAccesses(), 0);
  assert.equal(h.pushes.length, 0);
});

test('cancelling the real unsaved-form confirmation prevents a calculator transfer from clearing the editor', async () => {
  const h = harness();
  await h.api.useCalculatedRecipe({ coffeeGrams: 15, waterMl: 225, source: 'target' });
  h.node('recipe-name').value = 'Belum selesai ngulik';
  h.node('coffee-grams').value = '18';
  const before = JSON.stringify(h.api.state.data);
  const pushesBefore = h.pushes.length;
  const pending = h.api.useCalculatedRecipe({ coffeeGrams: 20, waterMl: 300, source: 'actual' });
  assert.equal(h.node('confirm-dialog').open, true);
  assert.match(h.node('dialog-title').textContent, /Keluar tanpa menyimpan/);
  h.node('dialog-cancel').onclick();
  assert.equal(await pending, false);
  assert.equal(h.node('confirm-dialog').open, false);
  assert.equal(h.api.state.confirm, null);
  assert.equal(h.api.state.view, 'editor');
  assert.equal(h.api.state.dirty, true);
  assert.equal(h.node('recipe-name').value, 'Belum selesai ngulik');
  assert.equal(h.node('coffee-grams').value, '18');
  assert.equal(JSON.stringify(h.api.state.data), before);
  assert.equal(h.pushes.length, pushesBefore);
  assert.equal(h.storageAccesses(), 0);
});

test('only an explicit discard confirmation lets navigation leave a prefilled dirty recipe', async () => {
  const h = harness();
  await h.api.useCalculatedRecipe({ coffeeGrams: 15, waterMl: 225, source: 'target' });
  h.node('recipe-name').value = 'Draft';
  const cancelled = h.api.navigate('tools');
  h.node('dialog-cancel').onclick();
  await cancelled;
  assert.equal(h.api.state.view, 'editor');
  assert.equal(h.api.state.dirty, true);
  assert.equal(h.node('recipe-name').value, 'Draft');
  const accepted = h.api.navigate('tools');
  h.node('dialog-confirm').onclick();
  await accepted;
  assert.equal(h.api.state.view, 'tools');
  assert.equal(h.api.state.dirty, false);
  assert.equal(h.node('nav-tools').getAttribute('aria-current'), 'page');
  assert.equal(h.storageAccesses(), 0);
});

test('editable decimal formatting preserves finite calculation values without exponent notation', () => {
  const h = harness();
  for (const value of [15, 250 / 15, 0.0000001, 1.25e-20, 1e21, 1.25e24, Number.MIN_VALUE, Number.MAX_VALUE]) {
    const text = h.api.editableDecimal(value);
    assert.match(text, /^\d+(?:\.\d+)?$/);
    assert.equal(Number(text), value);
  }
  assert.equal(h.storageAccesses(), 0);
});

function legacyJournal() {
  return JSON.stringify({ schemaVersion: 1, recipes: [{ id: 'r-migration', versions: [{
    id: 'v-migration', number: 1, name: 'Jurnal sintetis', category: 'manual',
    coffeeGrams: 15, waterMl: 225, scores: { overall: 5 }
  }] }] }, null, 2);
}
function migrationStorage(raw, { beforeWrite, afterWrite } = {}) {
  const values = new Map([[core.STORAGE_KEY, raw]]);
  const writes = [];
  return {
    values, writes,
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) {
      if (beforeWrite) beforeWrite(key, value, values);
      values.set(key, value);
      writes.push({ key, value });
      if (afterWrite) afterWrite(key, value, values);
    }
  };
}

test('legacy load prepares schema 2 in memory but blocks all saves and restores until explicit activation', async () => {
  const raw = legacyJournal(), storage = migrationStorage(raw), h = harness(storage);
  h.api.load();
  const before = JSON.stringify(h.api.state.data);
  assert.equal(h.api.state.data.schemaVersion, 2);
  assert.equal(h.api.state.migrationPending, true);
  assert.equal(h.api.state.raw, raw);
  assert.equal(h.node('migration-warning').hidden, false);
  assert.equal(storage.getItem(core.STORAGE_KEY), raw);
  for (const restoring of [false, true]) await assert.rejects(h.api.persist(h.api.state.data, restoring), /Aktifkan format V1.2/);
  assert.equal(storage.writes.length, 0);
  assert.equal(JSON.stringify(h.api.state.data), before);
  assert.equal(h.api.state.migrationPending, true);
});

test('cancelling the actual V1.2 activation dialog leaves legacy raw, recovery and pending state untouched', async () => {
  const raw = legacyJournal(), storage = migrationStorage(raw), h = harness(storage);
  h.api.load();
  const before = JSON.stringify(h.api.state.data);
  const pending = h.api.activateV2();
  assert.equal(h.node('confirm-dialog').open, true);
  h.node('dialog-cancel').onclick();
  await pending;
  assert.equal(h.node('confirm-dialog').open, false);
  assert.equal(h.api.state.migrationPending, true);
  assert.equal(h.api.state.raw, raw);
  assert.equal(JSON.stringify(h.api.state.data), before);
  assert.equal(storage.getItem(core.STORAGE_KEY), raw);
  assert.equal(storage.getItem(core.STORAGE_KEY + ':pre-v2'), null);
  assert.equal(storage.writes.length, 0);
});

test('confirmed activation preserves exact recovery bytes and enables schema 2 only after verified storage success', async () => {
  const raw = legacyJournal(), storage = migrationStorage(raw), h = harness(storage);
  h.api.load();
  const before = JSON.stringify(h.api.state.data);
  const pending = h.api.activateV2();
  h.node('dialog-confirm').onclick();
  await pending;
  assert.deepEqual(storage.writes.map(write => write.key), [core.STORAGE_KEY + ':pre-v2', core.STORAGE_KEY]);
  assert.equal(storage.getItem(core.STORAGE_KEY + ':pre-v2'), raw);
  const storedRaw = storage.getItem(core.STORAGE_KEY);
  const stored = JSON.parse(storedRaw);
  assert.equal(stored.schemaVersion, 2);
  assert.equal(stored.recipes[0].id, 'r-migration');
  assert.equal(stored.recipes[0].versions[0].id, 'v-migration');
  assert.equal(stored.recipes[0].versions[0].number, 1);
  assert.equal(stored.recipes[0].versions[0].scores.overall, 5);
  assert.equal(stored.recipes[0].versions[0].beanMetadata, null);
  assert.equal(h.api.state.raw, storedRaw);
  assert.equal(JSON.stringify(h.api.state.data), before);
  assert.equal(h.api.state.migrationPending, false);
  assert.equal(h.api.state.storageProblem, false);
  assert.equal(h.node('migration-warning').hidden, true);
  assert.equal(h.node('global-message').dataset.tone, 'success');
  const reopened = harness(storage);
  reopened.api.load();
  assert.equal(reopened.api.state.migrationPending, false);
  assert.equal(reopened.api.state.raw, storedRaw);
  assert.equal(storage.writes.length, 2, 'reopening format 2 must not repeat migration');
  assert.equal(storage.getItem(core.STORAGE_KEY + ':pre-v2'), raw);
});

for (const failAt of ['recovery', 'primary']) {
  test('activation ' + failAt + ' quota failure leaves primary raw and in-memory pending journal intact', async () => {
    const raw = legacyJournal();
    const storage = migrationStorage(raw, { beforeWrite(key) {
      if (key === (failAt === 'primary' ? core.STORAGE_KEY : core.STORAGE_KEY + ':pre-v2')) throw new Error('Synthetic quota failure');
    } });
    const h = harness(storage); h.api.load();
    const before = JSON.stringify(h.api.state.data);
    const pending = h.api.activateV2();
    h.node('dialog-confirm').onclick();
    await pending;
    assert.equal(storage.getItem(core.STORAGE_KEY), raw);
    assert.equal(h.api.state.raw, raw);
    assert.equal(JSON.stringify(h.api.state.data), before);
    assert.equal(h.api.state.migrationPending, true);
    assert.equal(h.api.state.storageProblem, false);
    assert.equal(h.node('migration-warning').hidden, false);
    assert.equal(h.node('global-message').dataset.tone, 'error');
    assert.equal(storage.writes.length, failAt === 'recovery' ? 0 : 1);
    assert.equal(storage.getItem(core.STORAGE_KEY + ':pre-v2'), failAt === 'recovery' ? null : raw);
  });
}

test('post-write activation conflict blocks further work and preserves the other tab value without rollback', async () => {
  const raw = legacyJournal();
  const otherTabRaw = JSON.stringify(core.createRecipe(core.EMPTY(), { name: 'Catatan tab lain', category: 'cold' }));
  const storage = migrationStorage(raw, { afterWrite(key, value, values) {
    if (key === core.STORAGE_KEY) values.set(key, otherTabRaw);
  } });
  const h = harness(storage); h.api.load();
  const before = JSON.stringify(h.api.state.data);
  const pending = h.api.activateV2();
  h.node('dialog-confirm').onclick();
  await pending;
  assert.equal(storage.getItem(core.STORAGE_KEY), otherTabRaw);
  assert.equal(storage.getItem(core.STORAGE_KEY + ':pre-v2'), raw);
  assert.equal(storage.writes.length, 2, 'an error after writing must not issue a rollback write');
  assert.equal(h.api.state.raw, raw);
  assert.equal(JSON.stringify(h.api.state.data), before);
  assert.equal(h.api.state.storageProblem, true);
  assert.equal(h.api.state.migrationPending, true);
  assert.equal(h.node('storage-warning').hidden, false);
  assert.equal(h.node('export-button').disabled, true, 'stale in-memory notes must not be offered for export');
  assert.equal(h.node('activate-v2').disabled, true, 'post-write conflicts require a reload instead of another activation');
  assert.equal(h.node('global-message').dataset.tone, 'error');
  await assert.rejects(h.api.persist(h.api.state.data));
  assert.equal(storage.getItem(core.STORAGE_KEY), otherTabRaw);
});

test('stale-tab protection blocks both a normal save and an explicit restore from replacing newer storage', async () => {
  const original = core.createRecipe(core.EMPTY(), { name: 'Catatan awal', category: 'manual' });
  const raw = JSON.stringify(original), storage = migrationStorage(raw), h = harness(storage);
  h.api.load();
  h.node('recipe-name').value = 'Isian belum disimpan';
  const before = JSON.stringify(h.api.state.data);
  const otherTabRaw = JSON.stringify(core.createRecipe(original, { name: 'Tambahan dari tab lain', category: 'cold' }));
  storage.values.set(core.STORAGE_KEY, otherTabRaw);
  const next = core.createRecipe(original, { name: 'Data yang akan disimpan atau dipulihkan', category: 'other' });
  for (const restoring of [false, true]) {
    await assert.rejects(h.api.persist(next, restoring), /Catatan berubah di tab lain/);
    assert.equal(storage.getItem(core.STORAGE_KEY), otherTabRaw);
    assert.equal(h.api.state.raw, raw);
    assert.equal(JSON.stringify(h.api.state.data), before);
    assert.equal(h.node('recipe-name').value, 'Isian belum disimpan');
  }
  assert.equal(storage.writes.length, 0);
});

test('explicit restore can recover an unreadable journal only while the exact corrupt raw value still matches', async () => {
  const raw = '{synthetic corrupt journal', storage = migrationStorage(raw), h = harness(storage);
  h.api.load();
  assert.equal(h.api.state.storageProblem, true);
  assert.equal(h.api.state.corruptRaw, raw);
  assert.equal(h.api.state.raw, raw);
  assert.equal(h.node('storage-warning').hidden, false);
  const recovered = core.createRecipe(core.EMPTY(), { name: 'Pulih dari backup sintetis', category: 'manual', coffeeGrams: 15, waterMl: 225 });
  await assert.rejects(h.api.persist(recovered), /Penyimpanan belum bisa dibaca/);
  assert.equal(storage.writes.length, 0);
  const result = await h.api.persist(recovered, true);
  assert.equal(storage.writes.length, 1);
  assert.equal(storage.writes[0].key, core.STORAGE_KEY);
  assert.deepEqual(JSON.parse(storage.getItem(core.STORAGE_KEY)), recovered);
  assert.equal(JSON.stringify(result), JSON.stringify(recovered));
  assert.equal(h.api.state.raw, storage.getItem(core.STORAGE_KEY));
  assert.equal(h.api.state.storageProblem, false);
  assert.equal(h.api.state.corruptRaw, null);
  assert.equal(h.node('storage-warning').hidden, true);
});

test('two V1.2 tabs queue real writes on the same exclusive lock and stale queued data cannot replace the first write', async () => {
  const original = core.createRecipe(core.EMPTY(), { name: 'Original shared journal', category: 'manual' });
  const raw = JSON.stringify(original), storage = migrationStorage(raw), locks = locksQueue();
  let release;
  const occupied = locks.request(core.STORAGE_KEY, { mode: 'exclusive' }, () => new Promise(resolve => { release = resolve; }));
  await Promise.resolve();
  const first = harness(storage, { locks }), second = harness(storage, { locks });
  first.api.load(); second.api.load();
  second.api.state.dirty = true;
  second.node('recipe-name').value = 'Second tab unsaved draft';
  const nextFirst = core.createRecipe(first.api.state.data, { name: 'Saved by first tab', category: 'cold' });
  const nextSecond = core.createRecipe(second.api.state.data, { name: 'Stale second write', category: 'other' });
  const writingFirst = first.api.persist(nextFirst), writingSecond = second.api.persist(nextSecond);
  assert.equal(first.api.state.writing, true);
  assert.equal(second.api.state.writing, true);
  assert.equal(storage.writes.length, 0);
  release(); await occupied;
  await writingFirst;
  await assert.rejects(writingSecond, /Catatan berubah di tab lain/);
  assert.deepEqual(JSON.parse(storage.getItem(core.STORAGE_KEY)), JSON.parse(JSON.stringify(nextFirst)));
  assert.equal(storage.writes.length, 1);
  assert.equal(second.api.state.raw, raw);
  assert.equal(second.api.state.dirty, true);
  assert.equal(second.node('recipe-name').value, 'Second tab unsaved draft');
  assert.equal(first.api.state.writing, false);
  assert.equal(second.api.state.writing, false);
  assert.ok(locks.calls.every(call => call.name === core.STORAGE_KEY && call.mode === 'exclusive'));
});

test('migration and a second tab write use the same queued lock and preserve the migrated primary', async () => {
  const raw = legacyJournal(), storage = migrationStorage(raw), locks = locksQueue();
  const migrationTab = harness(storage, { locks }), staleTab = harness(storage, { locks });
  migrationTab.api.load(); staleTab.api.load();
  const activation = migrationTab.api.activateV2(); migrationTab.node('dialog-confirm').onclick();
  await activation;
  // This tab has the original schema-1 raw; even a restore cannot bypass the lock's freshness check.
  staleTab.api.state.migrationPending = false;
  await assert.rejects(staleTab.api.persist(core.EMPTY(), true), /Catatan berubah di tab lain/);
  assert.equal(JSON.parse(storage.getItem(core.STORAGE_KEY)).schemaVersion, 2);
  assert.equal(storage.getItem(core.STORAGE_KEY + ':pre-v2'), raw);
  assert.equal(storage.writes.length, 2);
  assert.ok(locks.calls.every(call => call.name === core.STORAGE_KEY && call.mode === 'exclusive'));
});

for (const options of [{ locks: undefined }, { secure: false }]) {
  test('missing secure Web Locks fails closed without discarding the draft or writing primary data: ' + JSON.stringify(options), async () => {
    const raw = JSON.stringify(core.EMPTY()), storage = migrationStorage(raw), h = harness(storage, options);
    h.api.load(); h.api.state.dirty = true; h.node('recipe-name').value = 'Keep this draft';
    await assert.rejects(h.api.persist(core.createRecipe(h.api.state.data, { name: 'New', category: 'manual' })), /HTTPS.*Web Locks/);
    assert.equal(storage.getItem(core.STORAGE_KEY), raw);
    assert.equal(storage.writes.length, 0);
    assert.equal(h.api.state.writing, false);
    assert.equal(h.api.state.dirty, true);
    assert.equal(h.node('recipe-name').value, 'Keep this draft');
    assert.equal(h.api.prepareStandardBackup().includes('"schemaVersion": 2'), true, 'read/export remains available without Web Locks');
  });
}

test('a rejected Web Lock and a queued write keep the editor intact and block competing navigation or transfer', async () => {
  const raw = JSON.stringify(core.EMPTY()), storage = migrationStorage(raw);
  const rejected = harness(storage, { locks: { request() { return Promise.reject(new Error('Synthetic lock rejection')); } } });
  rejected.api.load(); rejected.api.state.dirty = true;
  await assert.rejects(rejected.api.persist(core.EMPTY()), /Kunci penyimpanan/);
  assert.equal(rejected.api.state.writing, false);
  assert.equal(rejected.api.state.dirty, true);
  assert.equal(storage.writes.length, 0);
  const locks = locksQueue(); let release;
  const occupied = locks.request(core.STORAGE_KEY, { mode: 'exclusive' }, () => new Promise(resolve => { release = resolve; }));
  await Promise.resolve();
  const h = harness(storage, { locks }); h.api.load();
  await h.api.useCalculatedRecipe({ coffeeGrams: 15, waterMl: 225, source: 'target' });
  h.node('recipe-name').value = 'Preserved while awaiting lock';
  const writing = h.api.persist(h.api.state.data);
  await h.api.navigate('tools');
  assert.equal(await h.api.useCalculatedRecipe({ coffeeGrams: 20, waterMl: 300, source: 'actual' }), false);
  await h.api.saveForm({ preventDefault() {} });
  assert.equal(h.api.state.view, 'editor');
  assert.equal(h.node('recipe-name').value, 'Preserved while awaiting lock');
  assert.equal(h.node('coffee-grams').value, '15');
  assert.throws(() => h.api.prepareStandardBackup(), /masih diproses/);
  assert.equal(storage.writes.length, 0);
  assert.equal(h.node('recipe-name').disabled, true);
  assert.equal(h.node('nav-tools').disabled, true);
  release(); await occupied; await writing;
  assert.equal(h.node('recipe-name').disabled, false);
  assert.equal(h.node('nav-tools').disabled, false);
  assert.equal(h.api.state.writing, false);
  assert.equal(h.api.state.dirty, true);
});

test('a normal save detects post-write interference without rollback or clearing its unsaved editor', async () => {
  const original = core.createRecipe(core.EMPTY(), { name: 'Original', category: 'manual' }), raw = JSON.stringify(original);
  const otherRaw = JSON.stringify(core.createRecipe(original, { name: 'Other tab', category: 'cold' }));
  const storage = migrationStorage(raw, { afterWrite(key, value, values) { if (key === core.STORAGE_KEY) values.set(key, otherRaw); } });
  const h = harness(storage); h.api.load(); h.api.state.dirty = true; h.node('recipe-name').value = 'Unsaved';
  await assert.rejects(h.api.persist(core.createRecipe(original, { name: 'Attempt', category: 'other' })), /Hasil penulisan belum bisa dipastikan/);
  assert.equal(storage.getItem(core.STORAGE_KEY), otherRaw);
  assert.equal(storage.writes.length, 1);
  assert.equal(h.api.state.raw, raw);
  assert.equal(h.api.state.storageProblem, true);
  assert.equal(h.api.state.dirty, true);
  assert.equal(h.node('recipe-name').value, 'Unsaved');
  assert.equal(h.node('export-button').disabled, true);
});

test('native date sanitization cannot erase accepted legacy year-zero dates during edit and save', async () => {
  const original = core.createRecipe(core.EMPTY(), { name: 'Year zero recipe', category: 'manual', date: '0000-03-01', coffeeGrams: 15, waterMl: 225,
    beanMetadata: { roastDate: '0000-02-28', packageOpeningDate: '0000-02-29', roastLevel: 'medium', species: 'arabica' } });
  const raw = JSON.stringify(original), storage = migrationStorage(raw), h = harness(storage, { sanitizeYearZero: true });
  h.api.load();
  const recipe = h.api.state.data.recipes[0], source = recipe.versions[0];
  h.api.state.recipeId = recipe.id; h.api.state.versionId = source.id;
  h.api.openEditor('edit', source);
  for (const [id, value] of [['brew-date', source.date], ['bean-roast-date', source.beanMetadata.roastDate], ['bean-open-date', source.beanMetadata.packageOpeningDate]]) {
    assert.equal(h.node(id).type, 'text'); assert.equal(h.node(id).value, value);
    assert.equal(h.node(id).getAttribute('placeholder'), 'YYYY-MM-DD');
  }
  h.api.state.dirty = true;
  await h.api.saveForm({ preventDefault() {} });
  const saved = JSON.parse(storage.getItem(core.STORAGE_KEY)).recipes[0].versions[0];
  assert.equal(saved.date, source.date);
  assert.equal(saved.beanMetadata.roastDate, source.beanMetadata.roastDate);
  assert.equal(saved.beanMetadata.packageOpeningDate, source.beanMetadata.packageOpeningDate);
  assert.equal(saved.id, source.id);
  assert.equal(h.api.state.dirty, false);
  h.api.openEditor('new');
  for (const id of ['brew-date', 'bean-roast-date', 'bean-open-date']) {
    assert.equal(h.node(id).type, 'date'); assert.equal(h.node(id).getAttribute('placeholder'), null);
  }
});

test('stale normal backups are blocked while raw recovery reads the current primary instead of stale memory', () => {
  const original = core.createRecipe(core.EMPTY(), { name: 'Original', category: 'manual' }), raw = JSON.stringify(original);
  const storage = migrationStorage(raw), h = harness(storage); h.api.load();
  const otherRaw = JSON.stringify(core.createRecipe(original, { name: 'New data in other tab', category: 'cold' }));
  storage.values.set(core.STORAGE_KEY, otherRaw);
  assert.throws(() => h.api.prepareStandardBackup(), /memori lama tidak diunduh/);
  assert.equal(h.api.currentPrimaryRaw(), otherRaw);
  assert.equal(h.api.state.raw, raw);
  assert.equal(storage.writes.length, 0, 'neither a download timestamp nor the primary may be changed by a rejected backup');
});

test('normal backup size is checked in UTF-8 bytes and raw rescue remains available for oversized valid journals', () => {
  const limit = core.BACKUP_MAX_BYTES;
  const ascii = 'a'.repeat(limit), unicode = 'é'.repeat(limit / 2);
  assert.equal(core.importableBackupText(ascii), ascii);
  assert.equal(core.importableBackupText(unicode), unicode);
  assert.throws(() => core.importableBackupText(unicode + 'a'), /lebih dari 5 MiB/);
  const notes = 'é'.repeat(10000);
  const journal = core.normalizeData({ schemaVersion: 2, recipes: Array.from({ length: 100 }, (_, i) => ({ id: 'large-r' + i, versions: [{ id: 'large-v' + i, number: 1, name: 'Large synthetic ' + i, category: 'manual', process: notes, ingredients: notes, tastingNotes: notes }] })) });
  const raw = JSON.stringify(journal), storage = migrationStorage(raw), h = harness(storage); h.api.load();
  assert.throws(() => h.api.prepareStandardBackup(), /Unduh raw data/);
  assert.equal(h.api.currentPrimaryRaw(), raw);
  assert.equal(storage.writes.length, 0);
});

test('all immutable recovery snapshots remain individually downloadable after re-migration of different legacy data', async () => {
  const raw = legacyJournal(), firstRaw = legacyJournal() + '\n', storage = migrationStorage(raw);
  storage.values.set(core.STORAGE_KEY + ':pre-v2', firstRaw);
  const h = harness(storage); h.api.load();
  const activation = h.api.activateV2(); h.node('dialog-confirm').onclick(); await activation;
  const snapshots = Migration.listRecoverySnapshots(storage, core.STORAGE_KEY);
  assert.deepEqual(snapshots.map(snapshot => [snapshot.key, snapshot.raw]), [[core.STORAGE_KEY + ':pre-v2', firstRaw], [core.STORAGE_KEY + ':pre-v2:1', raw]]);
  for (const snapshot of snapshots) {
    assert.equal(core.parseBackup(snapshot.raw).recipes.length, 1);
    assert.ok(h.node('recovery-list').innerHTML.includes('data-recovery-key="' + snapshot.key + '"'));
  }
  assert.equal(h.api.state.migrationPending, false);
  await h.api.persist(core.EMPTY(), true);
  assert.deepEqual(JSON.parse(storage.getItem(core.STORAGE_KEY)), core.EMPTY());
  assert.equal(storage.getItem(core.STORAGE_KEY + ':pre-v2'), firstRaw);
  assert.equal(storage.getItem(core.STORAGE_KEY + ':pre-v2:1'), raw);
});
