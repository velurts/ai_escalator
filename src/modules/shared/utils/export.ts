export function exportToCsv<T extends Record<string, unknown>>(
  rows: T[],
  filename: string,
  headers?: Array<{ key: keyof T; label: string }>
): void {
  if (!rows.length) return;

  const cols =
    headers ??
    Object.keys(rows[0]).map((key) => ({
      key: key as keyof T,
      label: String(key),
    }));

  const escapeCell = (val: unknown): string => {
    const str = val === null || val === undefined ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvLines = [
    cols.map((c) => escapeCell(c.label)).join(','),
    ...rows.map((row) => cols.map((c) => escapeCell(row[c.key])).join(',')),
  ];

  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printReport(): void {
  window.print();
}
