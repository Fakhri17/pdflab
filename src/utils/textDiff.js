const MAX_LCS_LINES = 500

export function diffLines(linesA, linesB) {
  if (linesA.length > MAX_LCS_LINES || linesB.length > MAX_LCS_LINES) {
    const result = []
    const maxLen = Math.max(linesA.length, linesB.length)
    for (let i = 0; i < maxLen; i += 1) {
      if (linesA[i] === linesB[i]) {
        result.push({ type: 'same', line: linesA[i] })
      } else {
        if (i < linesA.length) result.push({ type: 'removed', line: linesA[i] })
        if (i < linesB.length) result.push({ type: 'added', line: linesB[i] })
      }
    }
    return result
  }

  const m = linesA.length
  const n = linesB.length
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1))

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (linesA[i] === linesB[j]) dp[i][j] = dp[i + 1][j + 1] + 1
      else dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1]
    }
  }

  const result = []
  let i = 0
  let j = 0
  while (i < m && j < n) {
    if (linesA[i] === linesB[j]) {
      result.push({ type: 'same', line: linesA[i] })
      i += 1
      j += 1
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ type: 'removed', line: linesA[i] })
      i += 1
    } else {
      result.push({ type: 'added', line: linesB[j] })
      j += 1
    }
  }
  while (i < m) {
    result.push({ type: 'removed', line: linesA[i] })
    i += 1
  }
  while (j < n) {
    result.push({ type: 'added', line: linesB[j] })
    j += 1
  }
  return result
}
