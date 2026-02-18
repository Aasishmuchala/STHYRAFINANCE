/**
 * Converts an array of objects to a CSV string and triggers a browser download.
 * @param rows - Array of plain objects (all values will be stringified)
 * @param filename - Downloaded filename (without extension)
 */
export function downloadCSV(rows: Record<string, unknown>[], filename: string): void {
  if (!rows.length) return

  const headers = Object.keys(rows[0])

  const escape = (val: unknown): string => {
    const str = val === null || val === undefined ? '' : String(val)
    // Wrap in quotes if the value contains a comma, quote, or newline
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  const lines = [
    headers.join(','),
    ...rows.map((row) => headers.map((h) => escape(row[h])).join(','))
  ]

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${filename}.csv`
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
