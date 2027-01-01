export function cn(...classes: (string | undefined | null | false)[]) {
  return classes.filter(Boolean).join(' ');
}

export function formatViews(v: string | number) {
  if (!v) return '—';
  const num = typeof v === 'string' ? parseInt(v.replace(/[^0-9]/g, ''), 10) : v;
  if (isNaN(num)) return String(v);
  if (num >= 10000000) return `${(num / 10000000).toFixed(1)}Cr views`;
  if (num >= 100000) return `${(num / 100000).toFixed(1)}L views`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K views`;
  return `${num} views`;
}

export function formatDuration(d: string) {
  return d || '—';
}