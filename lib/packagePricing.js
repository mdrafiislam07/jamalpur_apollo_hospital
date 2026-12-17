// Shared price helpers. finalPrice() must match finalPrice() in backend/src/routes/packages.js
export const finalPrice = (price, pct) => Math.round(Number(price || 0) * (100 - (Number(pct) || 0)) / 100);
export const money = (n) => `৳${Number(n || 0).toLocaleString('en-US')}`;
export const KIND_LABEL = { package: 'Package', test: 'Test' };

// Makes every item safe to render (old data / fallback data may miss the new fields)
export const normItem = (p) => ({
  _id: p._id,
  name: p.name || '',
  kind: p.kind === 'test' ? 'test' : 'package',
  department: p.department || '',
  price: Number(p.price) || 0,
  discountPercent: Number(p.discountPercent) || 0,
  badge: p.badge || '',
  reportTime: p.reportTime || '',
  preparation: p.preparation || '',
  description: p.description || '',
  tests: Array.isArray(p.tests) ? p.tests : []
});

export function cartTotals(items) {
  const subtotal = items.reduce((s, i) => s + i.price, 0);
  const total = items.reduce((s, i) => s + finalPrice(i.price, i.discountPercent), 0);
  return { subtotal, discount: subtotal - total, total };
}