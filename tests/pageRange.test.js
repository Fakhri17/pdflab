import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { parsePageRange, selectedPageList } from '../src/utils/pageRange.js'

describe('pageRange utilities', () => {
  it('returns all pages when input is blank', () => {
    assert.deepEqual(selectedPageList('', 4), [1, 2, 3, 4])
    assert.deepEqual(selectedPageList('   ', 3), [1, 2, 3])
  })

  it('parses comma-separated pages and ranges in sorted unique order', () => {
    assert.deepEqual(selectedPageList('5, 1-3, 2, 7-8', 10), [1, 2, 3, 5, 7, 8])
  })

  it('clamps out-of-bound values safely inside pageCount', () => {
    assert.deepEqual(selectedPageList('0-2, 9-99', 10), [1, 2, 9, 10])
  })

  it('ignores trailing commas and non-numeric tokens without adding page 1', () => {
    assert.deepEqual(selectedPageList('3-4, ', 5), [3, 4])
    const result = parsePageRange('abc, --', 5)
    assert.equal(result.size, 0)
  })
})
