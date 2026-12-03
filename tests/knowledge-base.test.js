'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const knowledge = require('../knowledge-base.js');

const sources = [
  ['KB-001', 2026, 'https://sca.coffee/sca-news/coffee-decoded-9-fresh-coffee'],
  ['KB-002', 2012, 'https://sca.coffee/sca-news/2012/02/15/what-is-the-shelf-life-of-roasted-coffee-a-literature-review-on-coffee-staling-bjcx7'],
  ['KB-003', 2020, 'https://doi.org/10.3390/foods9070902'],
  ['KB-004', 2021, 'https://doi.org/10.1038/s41598-021-85787-1'],
  ['KB-005', 2016, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4834475/'],
  ['KB-006', 2022, 'https://www.sciencedirect.com/science/article/pii/S2214289422000850'],
  ['KB-007', 2020, 'https://doi.org/10.1038/s41598-020-73341-4']
];

test('all seven reviewed references have unique IDs and complete evidence records', () => {
  assert.deepEqual(knowledge.entries.map(entry => [entry.id, entry.publicationYear, entry.sourceUrl]), sources);
  assert.equal(new Set(knowledge.entries.map(entry => entry.id)).size, 7);
  for (const entry of knowledge.entries) {
    for (const key of ['id', 'claim', 'explanation', 'limitations', 'sourceTitle', 'sourceType']) {
      assert.equal(typeof entry[key], 'string');
      assert.ok(entry[key].trim().length > 0, entry.id + ' requires ' + key);
    }
    assert.equal(entry.evidenceCategory, 'scientific-evidence');
    assert.equal(entry.reviewDate, '2026-12-03');
    assert.ok(Array.isArray(entry.applicableMethods) && entry.applicableMethods.length > 0);
    assert.ok(entry.applicableMethods.every(method => typeof method === 'string' && method.length > 0));
    for (const key of ['sourceUrl', 'verificationUrl', 'correctionUrl']) {
      if (entry[key]) assert.equal(new URL(entry[key]).protocol, 'https:');
    }
    assert.ok(['full-text', 'abstract-only'].includes(entry.sourceAccess));
    assert.equal(Object.hasOwn(entry, 'confidenceScore'), false);
    assert.equal(Object.hasOwn(entry, 'recommendedParameters'), false);
  }
});

test('evidence distinguishes study scope, verification limits, and the published temperature-study correction', () => {
  const byId = Object.fromEntries(knowledge.entries.map(entry => [entry.id, entry]));
  assert.equal(byId['KB-001'].sourceType, 'science-communication');
  assert.equal(byId['KB-002'].sourceType, 'narrative-review');
  assert.deepEqual(byId['KB-003'].applicableMethods, ['hot-immersion', 'cold-immersion']);
  assert.deepEqual(byId['KB-004'].applicableMethods, ['full-immersion']);
  assert.deepEqual(byId['KB-005'].applicableMethods, ['grinding']);
  assert.deepEqual(byId['KB-007'].applicableMethods, ['drip-filter']);
  for (const id of ['KB-004', 'KB-005', 'KB-006']) {
    assert.equal(byId[id].sourceAccess, 'abstract-only');
    assert.ok(byId[id].verificationUrl);
    assert.match(byId[id].limitations, /abstrak/i);
  }
  assert.equal(byId['KB-007'].correctionUrl, 'https://doi.org/10.1038/s41598-021-82505-9');
  assert.match(byId['KB-007'].correctionNote, /100 liter/);
  assert.match(byId['KB-007'].correctionNote, /2021/);
});

test('the local knowledge base loads in browser and CommonJS contexts without network, storage, or dependencies', () => {
  const source = readFileSync(path.join(__dirname, '../knowledge-base.js'), 'utf8');
  function context(withModule) {
    const sandbox = {
      fetch() { assert.fail('knowledge records must not fetch sources at runtime'); },
      XMLHttpRequest() { assert.fail('knowledge records must not use runtime APIs'); },
      require() { assert.fail('knowledge records must not require external dependencies'); }
    };
    Object.defineProperty(sandbox, 'localStorage', {
      get() { assert.fail('knowledge records must not read recipe storage'); }
    });
    if (withModule) sandbox.module = { exports: {} };
    return vm.createContext(sandbox);
  }
  for (const withModule of [false, true]) {
    const sandbox = context(withModule);
    vm.runInContext(source, sandbox);
    const exported = withModule ? sandbox.module.exports : sandbox.CoffeeKnowledgeBase;
    assert.deepEqual(JSON.parse(JSON.stringify(exported)), knowledge);
  }
});

test('a consumer cannot replace verified records or their method scopes in place', () => {
  assert.throws(() => { knowledge.entries.push({ id: 'H001' }); }, TypeError);
  assert.throws(() => { knowledge.entries[0].claim = 'changed'; }, TypeError);
  assert.throws(() => { knowledge.entries[0].applicableMethods.push('automatic-adjustment'); }, TypeError);
});
