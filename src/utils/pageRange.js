export function parsePageRange(value, pageCount) {
  if (!value?.trim()) return new Set(Array.from({ length: pageCount }, (_, index) => index + 1))
  const selected = new Set()
  for (const part of value.split(',')) {
    const [startText, endText] = part.trim().split('-').map(Number)
    if (!Number.isFinite(startText)) continue
    const start = Math.max(1, Math.min(pageCount, startText))
    const end = Number.isFinite(endText) ? Math.max(start, Math.min(pageCount, endText)) : start
    for (let page = start; page <= end; page += 1) selected.add(page)
  }
  return selected
}

export function selectedPageList(value, pageCount) {
  return [...parsePageRange(value, pageCount)].sort((a, b) => a - b)
}
