import fs from 'node:fs'
import zlib from 'node:zlib'

const root = new URL('../extension/icons/', import.meta.url)
const sizes = [16, 32, 48, 128]
const bg = [13, 27, 42, 255]
const mint = [124, 232, 185, 255]
const white = [238, 252, 246, 255]

function crc32(bytes) {
  let crc = 0xffffffff
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const name = Buffer.from(type)
  const body = Buffer.concat([name, data])
  const output = Buffer.alloc(12 + data.length)
  output.writeUInt32BE(data.length, 0)
  body.copy(output, 4)
  output.writeUInt32BE(crc32(body), 8 + data.length)
  return output
}

function pointInPolygon(x, y, points) {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i]
    const [xj, yj] = points[j]
    const intersects = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi
    if (intersects) inside = !inside
  }
  return inside
}

function paint(x, y) {
  const rounded = Math.min(x, 1 - x, y, 1 - y) >= 0.14 || ((x - 0.14) ** 2 + (y - 0.14) ** 2 <= 0.14 ** 2) || ((x - 0.86) ** 2 + (y - 0.14) ** 2 <= 0.14 ** 2) || ((x - 0.14) ** 2 + (y - 0.86) ** 2 <= 0.14 ** 2) || ((x - 0.86) ** 2 + (y - 0.86) ** 2 <= 0.14 ** 2)
  if (!rounded) return bg
  const distance = Math.hypot(x - 0.5, y - 0.5)
  if (distance > 0.395) return bg
  const needle = [[0.5, 0.24], [0.76, 0.50], [0.50, 0.76], [0.24, 0.50]]
  if (pointInPolygon(x, y, needle) && distance < 0.34) return mint
  if (pointInPolygon(x, y, [[0.5, 0.32], [0.56, 0.50], [0.5, 0.68], [0.44, 0.50]]) && distance < 0.34) return white
  if (Math.abs(distance - 0.365) <= 0.022) return mint
  if (distance <= 0.052) return bg
  if (Math.abs(distance - 0.052) <= 0.016) return mint
  return bg
}

function makePng(size) {
  const samples = 4
  const rgba = Buffer.alloc(size * size * 4)
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
    const totals = [0, 0, 0, 0]
    for (let sy = 0; sy < samples; sy += 1) for (let sx = 0; sx < samples; sx += 1) {
      const color = paint((x + (sx + 0.5) / samples) / size, (y + (sy + 0.5) / samples) / size)
      color.forEach((value, index) => { totals[index] += value })
    }
    const offset = (y * size + x) * 4
    totals.forEach((value, index) => { rgba[offset + index] = Math.round(value / (samples * samples)) })
  }
  const scanlines = Buffer.alloc(size * (size * 4 + 1))
  for (let y = 0; y < size; y += 1) {
    scanlines[y * (size * 4 + 1)] = 0
    rgba.copy(scanlines, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4)
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0); header.writeUInt32BE(size, 4)
  header[8] = 8; header[9] = 6
  return Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'binary'), chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(scanlines)), chunk('IEND', Buffer.alloc(0))])
}

for (const size of sizes) fs.writeFileSync(new URL(`repolens-${size}.png`, root), makePng(size))
