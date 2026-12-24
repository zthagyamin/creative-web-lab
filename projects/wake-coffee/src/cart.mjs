import { products } from './catalog.mjs';

const catalog = new Map(products.map(product => [product.id, product]));
const sizes = new Set([250, 500]);
const grinds = new Set(['whole', 'filter', 'espresso']);
const maximumQuantity = 20;
const freeShippingThreshold = 20000;
const shippingFee = 1200;

function assertSelection(selection) {
  if (!selection || typeof selection !== 'object' || Array.isArray(selection)) {
    throw new TypeError('商品选项必须是一个对象。');
  }
  if (!catalog.has(selection.productId)) {
    throw new RangeError('商品不存在，请重新选择。');
  }
  if (!sizes.has(selection.size)) {
    throw new RangeError('规格仅支持数字 250 或 500 克。');
  }
  if (!grinds.has(selection.grind)) {
    throw new RangeError('研磨选项仅支持 whole、filter 或 espresso。');
  }
}

function assertQuantity(quantity) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > maximumQuantity) {
    throw new RangeError('每种规格的数量须为 1 至 20 的整数；移除商品请使用移除操作。');
  }
}

/** A stable line identity: product, bag size, and grind each distinguish a line. */
export function itemKey(selection) {
  assertSelection(selection);
  return `${selection.productId}:${selection.size}:${selection.grind}`;
}

function assertCart(cart) {
  if (!Array.isArray(cart)) {
    throw new TypeError('购物袋必须是数组。');
  }
  const seenKeys = new Set();
  for (const item of cart) {
    const expectedKey = itemKey(item);
    assertQuantity(item.quantity);
    if (item.key !== expectedKey) {
      throw new RangeError('购物袋商品标识与选项不匹配。');
    }
    if (seenKeys.has(item.key)) {
      throw new RangeError('购物袋存在重复规格，请重新添加商品。');
    }
    seenKeys.add(item.key);
  }
}

/** Returns a new cart; adding an existing selection merges its quantity. */
export function addItem(cart, selection) {
  assertCart(cart);
  const key = itemKey(selection);
  assertQuantity(selection.quantity);
  const current = cart.find(item => item.key === key);
  if (current) {
    const quantity = current.quantity + selection.quantity;
    assertQuantity(quantity);
    return cart.map(item => item.key === key ? { ...item, quantity } : item);
  }
  return [...cart, {
    key,
    productId: selection.productId,
    size: selection.size,
    grind: selection.grind,
    quantity: selection.quantity,
  }];
}

/** Quantity zero is invalid: removal is an explicit, separate action. */
export function setQuantity(cart, key, quantity) {
  assertCart(cart);
  assertQuantity(quantity);
  if (!cart.some(item => item.key === key)) {
    throw new RangeError('找不到这项购物袋商品。');
  }
  return cart.map(item => item.key === key ? { ...item, quantity } : item);
}

export function removeItem(cart, key) {
  assertCart(cart);
  if (!cart.some(item => item.key === key)) {
    throw new RangeError('找不到这项购物袋商品。');
  }
  return cart.filter(item => item.key !== key);
}

/** Money is always integer CNY cents; itemsCount counts bags, not lines. */
export function getSummary(cart) {
  assertCart(cart);
  const itemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => (
    sum + catalog.get(item.productId).prices[item.size] * item.quantity
  ), 0);
  const shipping = itemsCount === 0 || subtotal >= freeShippingThreshold ? 0 : shippingFee;
  return { itemsCount, subtotal, shipping, total: subtotal + shipping };
}
