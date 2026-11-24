export const MM_TO_PT = 72 / 25.4

export function getPageView(page) {
  const box = page.getCropBox()
  const rotation = (((page.getRotation().angle || 0) % 360) + 360) % 360
  const sideways = rotation === 90 || rotation === 270
  return {
    box,
    rotation,
    width: sideways ? box.height : box.width,
    height: sideways ? box.width : box.height,
  }
}

// Maps a point measured on the page as the reader sees it (origin bottom-left)
// back into unrotated PDF user space. Content drawn at that point with
// `rotate: degrees(view.rotation)` then appears upright to the reader.
export function toUserSpace(view, vx, vy) {
  const { box, rotation } = view
  const mapped = {
    0: { x: vx, y: vy },
    90: { x: box.width - vy, y: vx },
    180: { x: box.width - vx, y: box.height - vy },
    270: { x: vy, y: box.height - vx },
  }[rotation] || { x: vx, y: vy }
  return { x: box.x + mapped.x, y: box.y + mapped.y }
}

// Converts margins given on the visible sides into margins on the unrotated box.
export function toUserMargins(rotation, { top, right, bottom, left }) {
  if (rotation === 90) return { top: right, right: bottom, bottom: left, left: top }
  if (rotation === 180) return { top: bottom, right: left, bottom: top, left: right }
  if (rotation === 270) return { top: left, right: top, bottom: right, left: bottom }
  return { top, right, bottom, left }
}
