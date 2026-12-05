import type { Character, Mood } from './design'

const ink = '#29243a'
const cream = '#fff0d6'

export function paintAvatar(canvas: HTMLCanvasElement, character: Character, mood: Mood = 'calm') {
  const size = 140
  canvas.width = canvas.height = size
  const target = canvas.getContext('2d')
  if (!target) return
  const pixel = character.style === 'pixel'
  const art = pixel ? canvas.ownerDocument.createElement('canvas') : canvas
  if (pixel) art.width = art.height = 36
  const ctx = art.getContext('2d')
  if (!ctx) return
  ctx.scale(art.width / 160, art.height / 160)
  ctx.lineCap = ctx.lineJoin = 'round'
  const outline = character.style === 'sketch' || character.style === 'sticker'
  const fill = (color: string, edge = outline) => {
    ctx.fillStyle = color
    ctx.fill()
    if (edge) {
      ctx.lineWidth = character.style === 'sticker' ? 3.2 : 1.65
      ctx.strokeStyle = ink
      ctx.stroke()
    }
  }
  const ellipse = (x: number, y: number, rx: number, ry: number, color: string, edge = false) => {
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    fill(color, edge)
  }
  const polygon = (points: number[], color: string, edge = outline) => {
    ctx.beginPath()
    ctx.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
    ctx.closePath()
    fill(color, edge)
  }
  const line = (points: number[], color = ink, width = 2.4) => {
    ctx.beginPath()
    ctx.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
  }
  const { fur, accent, backdrop, species, eyes, marks, outfit, accessory, style } = character
  ctx.fillStyle = backdrop
  ctx.fillRect(0, 0, 160, 160)
  const glow = ctx.createRadialGradient(57, 48, 10, 80, 80, 106)
  glow.addColorStop(0, '#fff7ddaf')
  glow.addColorStop(1, '#fff7dd00')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 160, 160)
  for (const [x, y, r] of [[17, 69, 3], [136, 88, 2], [124, 26, 4], [30, 30, 2]]) ellipse(x, y, r, r, '#fff9e0ac')
  ellipse(80, 155, 48, 31, outfit === 'plain' ? fur : accent, outline)
  if (outfit === 'sweater' || outfit === 'hoodie') {
    line([38, 148, 122, 148], '#fff0d686', 4)
    if (outfit === 'hoodie') {
      line([66, 131, 66, 153], cream)
      line([94, 131, 94, 153], cream)
    }
  }
  if (outfit === 'overalls') {
    line([61, 132, 60, 160], cream, 6)
    line([99, 132, 100, 160], cream, 6)
    ellipse(60, 148, 2, 2, ink)
    ellipse(100, 148, 2, 2, ink)
  }
  if (species === 'rabbit') {
    ellipse(59, 45, 13, 31, fur, outline); ellipse(99, 45, 13, 31, fur, outline)
    ellipse(59, 40, 6, 20, cream); ellipse(99, 40, 6, 20, cream)
  } else if (species === 'bear' || species === 'frog') {
    for (const x of [44, 115]) {
      ellipse(x, 58, 16, 16, fur, outline)
      if (species === 'bear') ellipse(x, 58, 8, 8, cream)
    }
  } else {
    polygon([36, 76, 35, 38, 67, 55], fur); polygon([124, 76, 125, 38, 93, 55], fur)
    if (species !== 'owl') {
      polygon([41, 61, 41, 47, 57, 57], cream, false)
      polygon([119, 61, 119, 47, 103, 57], cream, false)
    }
  }
  ellipse(80, 91, species === 'frog' ? 47 : 44, species === 'owl' ? 44 : 41, fur, outline)
  if (species === 'fox' || species === 'bear' || species === 'rabbit') {
    ellipse(80, 108, species === 'fox' ? 34 : 24, 19, cream)
  }
  if (species === 'owl' || marks === 'mask') {
    ellipse(63, 84, 18, 19, '#fff1cedf')
    ellipse(97, 84, 18, 19, '#fff1cedf')
  }
  if (style === 'storybook') {
    ellipse(80, 61, 19, 3, '#fff1ce58')
    ellipse(48, 101, 6, 12, '#251e2f17')
  }
  if (marks === 'blush' || mood === 'done') {
    ellipse(53, 102, 9, 4.5, '#d578849f'); ellipse(107, 102, 9, 4.5, '#d578849f')
  }
  if (marks === 'freckles') {
    for (const x of [54, 60, 66, 94, 100, 106]) ellipse(x, 99 + x % 4, 1.25, 1.25, '#8a513b')
  }
  for (const [index, x] of [63, 97].entries()) {
    if (mood === 'done' || eyes === 'sleepy' || (eyes === 'wink' && index === 1)) {
      line(mood === 'done' ? [x - 6, 88, x, 83, x + 6, 88] : [x - 6, 86, x, 89, x + 6, 86])
    } else {
      const r = eyes === 'bright' || mood === 'due' ? 5.2 : 4
      ellipse(x, 86, r, r + 1.4, ink)
      ellipse(x - 1.2, 84, r * .34, r * .34, '#fff')
    }
  }
  if (species === 'owl') polygon([74, 98, 86, 98, 80, 108], '#dfb957', false)
  else if (species !== 'frog') ellipse(80, 102, 4.2, 2.8, ink)
  if (mood === 'due') ellipse(80, 112, 3.3, 4.4, ink)
  else line([72, 110, 76, 113, 80, 111, 84, 113, 88, 110], ink, 1.7)
  if (outfit === 'scarf') {
    ellipse(80, 131, 30, 8, accent, outline)
    polygon([94, 133, 111, 130, 113, 155, 99, 153], accent)
    line([100, 152, 109, 151], cream)
  }
  if (accessory === 'glasses') {
    ellipse(63, 86, 13, 11, '#ffffff15', true); ellipse(97, 86, 13, 11, '#ffffff15', true)
    line([76, 86, 84, 86])
  }
  if (accessory === 'bow') {
    polygon([45, 55, 33, 48, 35, 63, 45, 57, 55, 64, 58, 49], accent)
    ellipse(45, 55, 4, 4, cream)
  }
  if (accessory === 'star') polygon([113, 36, 117, 44, 127, 44, 120, 51, 122, 60, 113, 55, 105, 60, 106, 51, 100, 44, 109, 44], accent)
  if (accessory === 'flower') {
    for (const [x, y] of [[115, 42], [122, 49], [114, 55], [107, 49]]) ellipse(x, y, 5, 5, accent, outline)
    ellipse(114, 49, 4, 4, cream)
  }
  if (accessory === 'headphones') {
    ctx.beginPath()
    ctx.arc(80, 85, 46, Math.PI, 2 * Math.PI)
    ctx.strokeStyle = accent
    ctx.lineWidth = 6
    ctx.stroke()
    ellipse(34, 88, 7, 12, accent, outline); ellipse(126, 88, 7, 12, accent, outline)
  }
  if (mood !== 'calm') {
    ellipse(132, 31, 12, 12, mood === 'done' ? '#e5f6db' : '#fff0c9')
    if (mood === 'done') line([126, 31, 131, 35, 138, 27], '#38664c', 2.2)
    else { line([132, 25, 132, 32], '#86511f', 2.2); ellipse(132, 36, 1.3, 1.3, '#86511f') }
  }
  if (pixel) {
    target.imageSmoothingEnabled = false
    target.drawImage(art, 0, 0, size, size)
  }
}

export function avatarPng(character: Character, mood: Mood = 'calm'): string {
  const canvas = document.createElement('canvas')
  paintAvatar(canvas, character, mood)
  return canvas.toDataURL('image/png')
}
