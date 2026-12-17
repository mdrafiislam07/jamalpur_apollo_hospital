'use client';
import Icon from './Icons';

// 1 … 4 5 6 … 20
const pageList = (cur, last) => {
  const set = new Set([1, last, cur - 2, cur - 1, cur, cur + 1, cur + 2].filter((n) => n >= 1 && n <= last));
  const arr = [...set].sort((a, b) => a - b);
  const out = [];
  arr.forEach((n, i) => {
    if (i && n - arr[i - 1] > 1) out.push(`gap${n}`);
    out.push(n);
  });
  return out;
};

export default function PkgPager({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null;
  return (
    <nav className="pk-pager" aria-label="Pagination">
      <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><Icon name="left" size={16} /></button>
      {pageList(page, pages).map((n) => (typeof n === 'string'
        ? <span key={n} className="gap">…</span>
        : <button type="button" key={n} className={n === page ? 'on' : ''} onClick={() => onChange(n)} aria-current={n === page ? 'page' : undefined}>{n}</button>))}
      <button type="button" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page"><Icon name="right" size={16} /></button>
    </nav>
  );
}