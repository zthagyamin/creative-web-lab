import test from 'node:test';
import assert from 'node:assert/strict';
import { products } from '../src/catalog.mjs';
import { addItem, setQuantity, removeItem, getSummary, itemKey } from '../src/cart.mjs';

const selection = { productId: 'fruit', size: 250, grind: 'whole', quantity: 1 };

test('catalog labels original concept products and keeps integer CNY prices', () => {
  assert.equal(products.length, 3);
  assert.deepEqual(products.map(product => product.name), ['晴天果汁', '榛好日常', '深夜电台']);
  assert.equal(new Set(products.map(product => product.id)).size, products.length);
  for (const product of products) {
    assert.match(product.description, /概念/);
    assert.match(product.image, /^\.\/assets\/(fruit|nut|dark)\.png$/);
    assert.ok(Array.isArray(product.notes) && product.notes.length > 0);
    for (const size of [250, 500]) {
      assert.ok(Number.isInteger(product.prices[size]) && product.prices[size] > 0);
    }
  }
});

test('same selection merges while size and grind create separate lines without mutation', () => {
  const initial = Object.freeze([]);
  const first = addItem(initial, selection);
  Object.freeze(first[0]);
  Object.freeze(first);
  const second = addItem(first, { ...selection, quantity: 2 });
  const third = addItem(second, { ...selection, size: 500 });
  const fourth = addItem(third, { ...selection, grind: 'filter' });
  assert.equal(initial.length, 0);
  assert.equal(first[0].quantity, 1);
  assert.equal(second[0].quantity, 3);
  assert.equal(fourth.length, 3);
  assert.equal(fourth[0].key, itemKey(selection));
  assert.deepEqual(fourth.map(item => item.quantity), [3, 1, 1]);
});

test('quantity changes and removal return new carts and preserve the source cart', () => {
  const original = addItem([], selection);
  const changed = setQuantity(original, itemKey(selection), 20);
  const removed = removeItem(changed, itemKey(selection));
  assert.equal(original[0].quantity, 1);
  assert.equal(changed[0].quantity, 20);
  assert.deepEqual(removed, []);
});

test('empty and paid shipping totals are computed in cents', () => {
  assert.deepEqual(getSummary([]), { itemsCount: 0, subtotal: 0, shipping: 0, total: 0 });
  const cart = addItem([], { ...selection, quantity: 2 });
  assert.deepEqual(getSummary(cart), { itemsCount: 2, subtotal: 15600, shipping: 1200, total: 16800 });
});

test('shipping becomes free at exactly CNY 200 and stays free above it', () => {
  let cart = addItem([], { ...selection, size: 500 });
  cart = addItem(cart, { ...selection, productId: 'dark' });
  assert.deepEqual(getSummary(cart), { itemsCount: 2, subtotal: 20000, shipping: 0, total: 20000 });
  const above = addItem(cart, { ...selection, grind: 'espresso' });
  assert.equal(getSummary(above).shipping, 0);
  assert.equal(getSummary(above).total, 27800);
});

test('unknown choices, invalid quantities and merged overflow are explicitly rejected', () => {
  for (const invalid of [0, -1, 21, 1.5, '2', NaN, Infinity]) {
    assert.throws(() => addItem([], { ...selection, quantity: invalid }), /数量/);
    assert.throws(() => setQuantity(addItem([], selection), itemKey(selection), invalid), /数量/);
  }
  assert.throws(() => addItem([], { ...selection, productId: 'unknown' }), /商品/);
  assert.throws(() => addItem([], { ...selection, size: 1000 }), /规格/);
  assert.throws(() => addItem([], { ...selection, size: '250' }), /规格/);
  assert.throws(() => addItem([], { ...selection, grind: 'other' }), /研磨/);
  assert.throws(() => addItem(addItem([], { ...selection, quantity: 20 }), selection), /数量/);
});

test('invalid cart state and missing line keys fail rather than producing misleading totals', () => {
  const cart = addItem([], selection);
  assert.throws(() => getSummary(null), /购物袋/);
  assert.throws(() => getSummary([{ ...cart[0], key: 'tampered' }]), /标识/);
  assert.throws(() => getSummary([cart[0], cart[0]]), /重复/);
  assert.throws(() => setQuantity(cart, 'missing', 2), /购物袋商品/);
  assert.throws(() => removeItem(cart, 'missing'), /购物袋商品/);
});
