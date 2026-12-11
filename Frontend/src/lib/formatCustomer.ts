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
  const company = String(
    customer.companyName ?? customer.company_name ?? '',
  ).trim();
  if (company) return company;
  const name = String(customer.customerName ?? '').trim();
  return name || empty;
}
