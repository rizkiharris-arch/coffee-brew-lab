'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const calculator = require('../brew-calculator.js');

const base = overrides => ({ ...calculator.DEFAULTS, ...overrides });
const failsFor = (input, field) => assert.throws(() => calculator.calculate(input), error => {
  assert.equal(error.name, 'CalculatorError');
  assert.equal(error.field, field);
  assert.ok(error.message.length > 10);
  return true;
});

test('TC-01 calculates water from dose and target ratio', () => {
  assert.deepEqual(calculator.calculate(base()), {
    coffeeGrams: 15, targetWaterMl: 225, ratioDenominator: 15,
    actualWaterMl: null, actualRatioDenominator: null, waterDeviationMl: null
  });
});

test('TC-02 calculates coffee while retaining precision beyond two display decimals', () => {
  const result = calculator.calculate(base({ mode: 'coffee', waterMl: 250 }));
  assert.equal(result.coffeeGrams, 250 / 15);
  assert.notEqual(result.coffeeGrams, 16.67);
  assert.equal(result.targetWaterMl, 250);
  assert.equal(result.ratioDenominator, 15);
});

test('TC-03 calculates the ratio from coffee and water only', () => {
  const result = calculator.calculate(base({ mode: 'ratio', coffeeGrams: 20, waterMl: 300, ratioDenominator: 'ignored', ingredients: 'Es 100 g, susu 50 ml' }));
  assert.equal(result.ratioDenominator, 15);
  assert.equal(result.targetWaterMl, 300);
  assert.equal(result.coffeeGrams, 20);
});

test('TC-04 actual comparison keeps dose fixed and reports signed water deviation', () => {
  const result = calculator.calculate(base({ actualWaterMl: 150 }));
  assert.equal(result.coffeeGrams, 15);
  assert.equal(result.targetWaterMl, 225);
  assert.equal(result.ratioDenominator, 15);
  assert.equal(result.actualWaterMl, 150);
  assert.equal(result.actualRatioDenominator, 10);
  assert.equal(result.waterDeviationMl, -75);
  assert.equal(calculator.calculate(base({ actualWaterMl: 255 })).waterDeviationMl, 30);
  assert.equal(calculator.calculate(base({ actualWaterMl: 225 })).waterDeviationMl, 0);
});

test('actual comparison uses the calculated coffee dose in Calculate Coffee mode', () => {
  const result = calculator.calculate(base({ mode: 'coffee', waterMl: 250, actualWaterMl: 200 }));
  assert.equal(result.actualRatioDenominator, 200 / (250 / 15));
  assert.equal(result.waterDeviationMl, -50);
  assert.equal(result.coffeeGrams, 250 / 15);
});

test('TC-05 comma and period decimal inputs produce identical values', () => {
  assert.deepEqual(calculator.calculate(base({ coffeeGrams: '11,8', ratioDenominator: '15,5', actualWaterMl: '180,5' })),
    calculator.calculate(base({ coffeeGrams: '11.8', ratioDenominator: '15.5', actualWaterMl: '180.5' })));
  assert.equal(calculator.calculate(base({ coffeeGrams: ' .5 ' })).targetWaterMl, 7.5);
});

test('TC-06 rejects zero and negative values in each used input', () => {
  for (const value of [0, -0, -1, '0', '-15', '0,0']) {
    failsFor(base({ coffeeGrams: value }), 'coffeeGrams');
    failsFor(base({ ratioDenominator: value }), 'ratioDenominator');
    failsFor(base({ mode: 'coffee', waterMl: value }), 'waterMl');
    failsFor(base({ actualWaterMl: value }), 'actualWaterMl');
  }
});

test('TC-07 rejects nonnumeric, nonfinite, ambiguous and unsupported string values', () => {
  for (const value of [NaN, Infinity, -Infinity, {}, [], true, false, 'abc', 'NaN', 'Infinity', '1e3', '0x10', '1,2.3', '1 000', '+15', '15.', '1/15']) {
    failsFor(base({ coffeeGrams: value }), 'coffeeGrams');
    failsFor(base({ ratioDenominator: value }), 'ratioDenominator');
    failsFor(base({ mode: 'coffee', waterMl: value }), 'waterMl');
    failsFor(base({ actualWaterMl: value }), 'actualWaterMl');
  }
});

test('TC-08 empty required fields fail clearly while empty actual remains unknown', () => {
  for (const value of ['', ' ', null, undefined]) {
    failsFor(base({ coffeeGrams: value }), 'coffeeGrams');
    failsFor(base({ ratioDenominator: value }), 'ratioDenominator');
    failsFor(base({ mode: 'coffee', waterMl: value }), 'waterMl');
    const result = calculator.calculate(base({ actualWaterMl: value }));
    assert.equal(result.actualWaterMl, null);
    assert.equal(result.actualRatioDenominator, null);
    assert.equal(result.waterDeviationMl, null);
  }
});

test('TC-09 presets include 1:17 producing 255 ml with 15 g, and allow custom ratios', () => {
  assert.deepEqual(calculator.PRESETS, [8, 10, 12, 15, 16, 17, 18]);
  assert.equal(calculator.calculate(base({ ratioDenominator: 17 })).targetWaterMl, 255);
  assert.equal(calculator.calculate(base({ ratioDenominator: '16,25' })).targetWaterMl, 243.75);
});

test('TC-10 immutable defaults define the reset state and calculation does not mutate input', () => {
  assert.deepEqual(calculator.DEFAULTS, { mode: 'water', coffeeGrams: 15, waterMl: 225, ratioDenominator: 15, actualWaterMl: null });
  assert.ok(Object.isFrozen(calculator.DEFAULTS));
  assert.ok(Object.isFrozen(calculator.PRESETS));
  const input = Object.freeze(base({ actualWaterMl: 150 }));
  const before = JSON.stringify(input);
  calculator.calculate(input);
  assert.equal(JSON.stringify(input), before);
  assert.equal(calculator.DEFAULTS.actualWaterMl, null);
});

test('overflow and underflow never return zero, NaN or Infinity as a valid result', () => {
  failsFor(base({ coffeeGrams: Number.MAX_VALUE, ratioDenominator: 2 }), 'ratioDenominator');
  failsFor(base({ coffeeGrams: Number.MIN_VALUE, ratioDenominator: 0.1 }), 'ratioDenominator');
  failsFor(base({ mode: 'coffee', waterMl: Number.MIN_VALUE, ratioDenominator: 2 }), 'ratioDenominator');
  failsFor(base({ mode: 'coffee', waterMl: Number.MAX_VALUE, ratioDenominator: 0.1 }), 'ratioDenominator');
  failsFor(base({ mode: 'ratio', coffeeGrams: Number.MIN_VALUE, waterMl: 1 }), 'coffeeGrams');
  failsFor(base({ mode: 'ratio', coffeeGrams: Number.MAX_VALUE, waterMl: Number.MIN_VALUE }), 'coffeeGrams');
  failsFor(base({ coffeeGrams: Number.MIN_VALUE, ratioDenominator: 1, actualWaterMl: 1 }), 'actualWaterMl');
  failsFor(base({ coffeeGrams: Number.MAX_VALUE, ratioDenominator: 1, actualWaterMl: Number.MIN_VALUE }), 'actualWaterMl');
});

test('invalid modes cannot accidentally run another calculation', () => {
  for (const input of [null, [], {}, base({ mode: undefined }), base({ mode: 'espresso' })]) failsFor(input, 'mode');
});

test('TC-16 browser global loads and calculates without metadata, storage, DOM or network', () => {
  const context = vm.createContext({});
  vm.runInContext(readFileSync(path.join(__dirname, '../brew-calculator.js'), 'utf8'), context);
  assert.equal(context.CoffeeBrewCalculator.calculate({ mode: 'water', coffeeGrams: 15, ratioDenominator: 15 }).targetWaterMl, 225);
  assert.equal(Object.hasOwn(context, 'document'), false);
  assert.equal(Object.hasOwn(context, 'localStorage'), false);
  assert.equal(Object.hasOwn(context, 'fetch'), false);
});
