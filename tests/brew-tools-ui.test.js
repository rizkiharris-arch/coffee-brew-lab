'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Calculator = require('../brew-calculator.js');
const Bean = require('../bean-intelligence.js');

// Executes the production mount and event handlers with a small DOM simulation.
// These tests do not validate browser rendering, native controls, or Android.
function harness() {
  const ids = new Map(), transfers = [];
  const document = { createElement: tag => new Element(tag), activeElement: null };
  class Element {
    constructor(tag) {
      this.tagName = tag.toUpperCase(); this.ownerDocument = document;
      this.children = []; this.attributes = {}; this.listeners = {};
      this.value = ''; this.textContent = ''; this.hidden = false;
      this.disabled = false; this.open = false; this.dataset = {}; this.validity = { badInput: false };
    }
    append(...children) {
      for (const child of children) {
        if (child.parentElement) child.parentElement.children = child.parentElement.children.filter(item => item !== child);
        if (this.tagName === 'SELECT' && child.tagName === 'OPTION' && !this.children.some(item => item.tagName === 'OPTION')) this.value = child.value;
        child.parentElement = this; this.children.push(child);
      }
    }
    prepend(...children) {
      for (const child of [...children].reverse()) {
        if (child.parentElement) child.parentElement.children = child.parentElement.children.filter(item => item !== child);
        child.parentElement = this; this.children.unshift(child);
      }
    }
    replaceChildren(...children) { this.children = []; this.append(...children); }
    setAttribute(key, value) { this.attributes[key] = String(value); }
    getAttribute(key) { return this.attributes[key] ?? null; }
    removeAttribute(key) { delete this.attributes[key]; }
    focus() { document.activeElement = this; }
    scrollIntoView() {}
    addEventListener(type, listener) { (this.listeners[type] ||= []).push(listener); }
    async dispatch(type) {
      const event = { type, target: this, preventDefault() {} };
      for (let current = this; current; current = current.parentElement) {
        for (const listener of current.listeners[type] || []) await listener(event);
      }
    }
    querySelector(selector) { return ids.get(selector.slice(1)) || null; }
    querySelectorAll(selector) {
      const descendants = this.children.flatMap(child => [child, ...child.querySelectorAll('*')]);
      return selector === '*' ? descendants : selector === '[aria-invalid]' ? descendants.filter(child => child.getAttribute('aria-invalid') !== null) : [];
    }
    set innerHTML(html) {
      this.children = [];
      const stack = [this], voidTags = new Set(['INPUT', 'BR', 'HR', 'IMG']);
      for (const match of html.matchAll(/<(\/)?([a-z][\w-]*)([^>]*)>/gi)) {
        const closing = Boolean(match[1]), tag = match[2].toUpperCase();
        if (closing) { stack.pop(); continue; }
        const child = new Element(tag);
        for (const attr of match[3].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) {
          child.setAttribute(attr[1], attr[2] ?? '');
        }
        child.id = child.getAttribute('id') || '';
        child.value = child.getAttribute('value') || '';
        child.hidden = child.getAttribute('hidden') !== null;
        child.disabled = child.getAttribute('disabled') !== null;
        if (child.id) ids.set(child.id, child);
        stack.at(-1).append(child);
        if (!voidTags.has(tag)) stack.push(child);
      }
    }
  }
  const element = new Element('section');
  const context = vm.createContext({
    module: { exports: {} }, document, URL,
    CoffeeBrewCalculator: Calculator, CoffeeBeanIntelligence: Bean,
    CoffeeKnowledgeBase: { entries: [] }
  });
  vm.runInContext(readFileSync(path.join(__dirname, '../brew-tools-ui.js'), 'utf8'), context);
  const controller = context.module.exports.mount({ element, onUseRecipe(values) { transfers.push(values); } });
  const node = id => ids.get(id);
  async function input(id, value) { node(id).value = value; await node(id).dispatch('input'); }
  async function mode(value) {
    node('tools-mode').value = value;
    // Native select order matters: input bubbles before change.
    await node('tools-mode').dispatch('input');
    await node('tools-mode').dispatch('change');
  }
  return { node, input, mode, controller, transfers };
}

test('mode changes retain the current valid plan through native input then change events', async () => {
  const h = harness();
  await h.input('tools-ratio', '17');
  await h.input('tools-actual-water', '150');
  assert.equal(h.node('tools-target-water').textContent, '255 ml');
  await h.mode('coffee');
  assert.equal(h.node('tools-water').value, '255');
  assert.equal(h.node('tools-target-coffee').textContent, '15 g');
  assert.equal(h.node('tools-coffee').disabled, true);
  assert.equal(h.node('tools-water').disabled, false);
  await h.mode('ratio');
  assert.equal(h.node('tools-coffee').value, '15');
  assert.equal(h.node('tools-water').value, '255');
  assert.equal(h.node('tools-target-ratio').textContent, '1:17');
  assert.equal(h.node('tools-presets').hidden, true);
  await h.mode('water');
  assert.equal(h.node('tools-ratio').value, '17');
  assert.equal(h.node('tools-target-water').textContent, '255 ml');
  assert.equal(h.node('tools-water').hidden, false); // Wrapper, not the input, is hidden.
  assert.equal(h.node('tools-water-field').hidden, true);
  assert.equal(h.node('tools-actual-water').value, '150');
  assert.equal(h.node('tools-water-deviation').textContent, '-105 ml');
});

test('switching modes and transferring a recipe retain full precision rather than display rounding', async () => {
  const h = harness();
  await h.mode('coffee');
  await h.input('tools-water', '250');
  const expected = 250 / 15;
  assert.equal(h.node('tools-target-coffee').textContent, '16,67 g');
  await h.mode('ratio');
  assert.equal(Number(h.node('tools-coffee').value), expected);
  assert.notEqual(Number(h.node('tools-coffee').value), 16.67);
  await h.node('tools-use-target').dispatch('click');
  assert.equal(h.transfers[0].coffeeGrams, expected);
  assert.equal(h.transfers[0].waterMl, 250);
  assert.equal(h.transfers[0].source, 'target');
});

test('invalid current inputs are not replaced with a stale previous plan during mode switching', async () => {
  const h = harness();
  await h.input('tools-coffee', 'abc');
  assert.equal(h.node('tools-results').hidden, true);
  await h.mode('ratio');
  assert.equal(h.node('tools-coffee').value, 'abc');
  assert.equal(h.node('tools-results').hidden, true);
  assert.equal(h.node('tools-use-target').disabled, true);
});

test('positive sub-precision quantities and ratio denominators never display as zero', async () => {
  const h = harness();
  await h.input('tools-coffee', '0.001');
  await h.input('tools-ratio', '0.001');
  assert.equal(h.node('tools-target-coffee').textContent, '<0,01 g');
  assert.equal(h.node('tools-target-water').textContent, '<0,01 ml');
  assert.equal(h.node('tools-target-ratio').textContent, '1:(<0,01)');
  await h.input('tools-actual-water', '0.000001');
  assert.equal(h.node('tools-result-actual-water').textContent, '<0,01 ml');
  assert.equal(h.node('tools-actual-ratio').textContent, '1:(<0,01)');
  await h.mode('coffee');
  assert.equal(h.node('tools-water').value, '0.000001');
  assert.doesNotMatch(h.node('tools-water').value, /e/i);
  await h.node('tools-use-target').dispatch('click');
  assert.equal(h.transfers[0].waterMl, 0.000001);
  assert.equal(h.transfers[0].coffeeGrams, 0.001);
});

test('tiny signed water deviations have an explicit magnitude and never show negative zero', async () => {
  const h = harness();
  await h.input('tools-actual-water', '224.999');
  assert.equal(h.node('tools-water-deviation').textContent, '-<0,01 ml');
  await h.input('tools-actual-water', '225.001');
  assert.equal(h.node('tools-water-deviation').textContent, '+<0,01 ml');
  await h.input('tools-actual-water', '225');
  assert.equal(h.node('tools-water-deviation').textContent, '0 ml');
  await h.input('tools-actual-water', '150');
  assert.equal(h.node('tools-water-deviation').textContent, '-75 ml');
});

test('reset returns actual mounted controls and results to their defined defaults', async () => {
  const h = harness();
  await h.mode('ratio');
  await h.input('tools-coffee', '20');
  await h.input('tools-water', '300');
  await h.input('tools-actual-water', '280');
  await h.node('tools-reset').dispatch('click');
  assert.equal(h.node('tools-mode').value, 'water');
  assert.equal(h.node('tools-coffee').value, '15');
  assert.equal(h.node('tools-water').value, '225');
  assert.equal(h.node('tools-ratio').value, '15');
  assert.equal(h.node('tools-actual-water').value, '');
  assert.equal(h.node('tools-target-water').textContent, '225 ml');
  assert.equal(h.node('tools-use-actual').disabled, true);
});

test('the selected calculation result leads the reading order without losing supporting or actual values', async () => {
  const h = harness();
  await h.input('tools-ratio', '17');
  await h.input('tools-actual-water', '150');
  const cells = ['coffee', 'water', 'ratio'].map(key => h.node('tools-target-' + key + '-cell'));
  for (const [mode, primary] of [['water', 'water'], ['coffee', 'coffee'], ['ratio', 'ratio'], ['water', 'water']]) {
    await h.mode(mode);
    assert.equal(h.node('tools-target-values').children[0], h.node('tools-target-' + primary + '-cell'));
    assert.equal(h.node('tools-target-values').children.length, 3, 'moving a result must not duplicate or remove it');
    assert.equal(cells.filter(cell => cell.getAttribute('data-primary') === 'true').length, 1);
    assert.equal(h.node('tools-target-' + primary + '-cell').getAttribute('data-primary'), 'true');
    assert.equal(h.node('tools-target-coffee').textContent, '15 g');
    assert.equal(h.node('tools-target-water').textContent, '255 ml');
    assert.equal(h.node('tools-target-ratio').textContent, '1:17');
    assert.equal(h.node('tools-result-actual-water').textContent, '150 ml');
    assert.equal(h.node('tools-actual-ratio').textContent, '1:10');
    assert.equal(h.node('tools-water-deviation').textContent, '-105 ml');
  }
  await h.node('tools-reset').dispatch('click');
  assert.equal(h.node('tools-target-values').children[0], h.node('tools-target-water-cell'));
  assert.equal(h.node('tools-target-water').textContent, '225 ml');
});
