export function currency(value) {
  return `฿${new Intl.NumberFormat('th-TH').format(value)}`;
}
