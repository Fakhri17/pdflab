export function parsePageRange(value, pageCount) {
  if (!value?.trim()) return new Set(Array.from({ length: pageCount }, (_, index) => index + 1))
  const selected = new Set()
  for (const rawPart of value.split(',')) {
    const part = rawPart.trim()
    if (!part) continue
    const match = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/)
    if (!match) continue
    const start = Math.max(1, Math.min(pageCount, Number(match[1])))
    const end = match[2] ? Math.max(start, Math.min(pageCount, Number(match[2]))) : start
    for (let page = start; page <= end; page += 1) selected.add(page)
  }
  return selected
}

export function selectedPageList(value, pageCount) {
  return [...parsePageRange(value, pageCount)].sort((a, b) => a - b)
}
