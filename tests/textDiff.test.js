import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { diffLines } from '../src/utils/textDiff.js'
import { formatFileSize, pluralize } from '../src/utils/format.js'

describe('diffLines', () => {
  it('returns only same rows for identical inputs', () => {
    const rows = diffLines(['Alpha', 'Beta'], ['Alpha', 'Beta'])
    assert.deepEqual(rows, [
      { type: 'same', line: 'Alpha' },
      { type: 'same', line: 'Beta' },
    ])
  })

  it('detects added, removed, and unchanged lines cleanly', () => {
    const rows = diffLines(['Line 1', 'Old line', 'Line 3'], ['Line 1', 'New line', 'Line 3', 'Line 4'])
    assert.deepEqual(rows, [
      { type: 'same', line: 'Line 1' },
      { type: 'removed', line: 'Old line' },
      { type: 'added', line: 'New line' },
      { type: 'same', line: 'Line 3' },
      { type: 'added', line: 'Line 4' },
    ])
  })
})

describe('format helpers', () => {
  it('pluralizes singular and plural counts', () => {
    assert.equal(pluralize(1, 'page'), '1 page')
    assert.equal(pluralize(0, 'page'), '0 pages')
    assert.equal(pluralize(3, 'file'), '3 files')
  })

  it('formats byte sizes cleanly', () => {
    assert.equal(formatFileSize(0), '0 KB')
    assert.equal(formatFileSize(512), '512 B')
    assert.equal(formatFileSize(2048), '2.0 KB')
  })
})
