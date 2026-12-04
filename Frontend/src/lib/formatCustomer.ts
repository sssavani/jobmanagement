type CustomerLabel = {
  customerName?: string | null;
  companyName?: string | null;
  company_name?: string | null;
};

export function formatCustomerLabel(
  customer?: CustomerLabel | null,
  empty = '—',
): string {
  if (!customer) return empty;
  const name = String(customer.customerName ?? '').trim();
  if (!name) return empty;
  const company = String(
    customer.companyName ?? customer.company_name ?? '',
  ).trim();
  return company ? `${name} (${company})` : name;
}
