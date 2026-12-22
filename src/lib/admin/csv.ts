type Cell = string | number | undefined | null;

/** Excel italiano: punto e virgola tra le colonne, virgola nei decimali e BOM per gli accenti. */
export function toCsv(rows: Cell[][]): string {
  const cell = (value: Cell) => {
    if (typeof value === 'number') return String(value).replace('.', ',');
    // Un nome scritto dal cliente che inizia con = o + verrebbe eseguito da Excel come formula.
    const text = String(value ?? '').replace(/^(?=[=+\-@\t\r])/, "'");
    return /[;"\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return `\uFEFF${rows.map((row) => row.map(cell).join(';')).join('\r\n')}`;
}

export function downloadCsv(name: string, rows: Cell[][]) {
  const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name}-${new Date().toLocaleDateString('sv-SE')}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
