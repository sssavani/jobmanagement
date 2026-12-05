export function formatMoney(value: number | string | null | undefined) {
  const n = Number(value);
  if (Number.isNaN(n)) return '—';
  return n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatCategory(value: string | null | undefined) {
  if (!value) return '—';
  return value.replace(/_/g, ' ');
}
