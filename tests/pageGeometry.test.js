import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { PDFDocument, degrees } from 'pdf-lib'
import { getPageView, toUserMargins, toUserSpace } from '../src/utils/pageGeometry.js'

describe('pageGeometry utilities', () => {
  it('swaps visible width and height on 90 and 270 degree rotated pages', async () => {
    const pdf = await PDFDocument.create()
    const page = pdf.addPage([400, 600])

    assert.equal(getPageView(page).width, 400)
    assert.equal(getPageView(page).height, 600)

    page.setRotation(degrees(90))
    const view90 = getPageView(page)
    assert.equal(view90.rotation, 90)
    assert.equal(view90.width, 600)
    assert.equal(view90.height, 400)

    page.setRotation(degrees(270))
    const view270 = getPageView(page)
    assert.equal(view270.rotation, 270)
    assert.equal(view270.width, 600)
    assert.equal(view270.height, 400)
  })

  it('maps visible points back into PDF user space including crop box offsets', () => {
    const view0 = { box: { x: 10, y: 20, width: 100, height: 200 }, rotation: 0 }
    assert.deepEqual(toUserSpace(view0, 5, 15), { x: 15, y: 35 })

    const view90 = { box: { x: 0, y: 0, width: 100, height: 200 }, rotation: 90 }
    assert.deepEqual(toUserSpace(view90, 10, 20), { x: 80, y: 10 })

    const view180 = { box: { x: 0, y: 0, width: 100, height: 200 }, rotation: 180 }
    assert.deepEqual(toUserSpace(view180, 10, 20), { x: 90, y: 180 })

    const view270 = { box: { x: 0, y: 0, width: 100, height: 200 }, rotation: 270 }
    assert.deepEqual(toUserSpace(view270, 10, 20), { x: 20, y: 190 })
  })

  it('rotates visible crop margins accurately for all 4 orientations', () => {
    const input = { top: 10, right: 20, bottom: 30, left: 40 }
    assert.deepEqual(toUserMargins(0, input), input)
    assert.deepEqual(toUserMargins(90, input), { top: 20, right: 30, bottom: 40, left: 10 })
    assert.deepEqual(toUserMargins(180, input), { top: 30, right: 40, bottom: 10, left: 20 })
    assert.deepEqual(toUserMargins(270, input), { top: 40, right: 10, bottom: 20, left: 30 })
  })
})
