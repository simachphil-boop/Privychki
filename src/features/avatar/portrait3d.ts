import {
  ACESFilmicToneMapping, AmbientLight, CatmullRomCurve3, Color, DirectionalLight, Group, HemisphereLight,
  Mesh, MeshPhysicalMaterial, OrthographicCamera, PCFShadowMap, Scene, SphereGeometry, TorusGeometry,
  TubeGeometry, Vector3, WebGLRenderer, type BufferGeometry, type Material,
} from 'three'

import type { Character, Mood } from './design'

const sphere = new SphereGeometry(1, 44, 32)
const outputSize = 280
let renderer: WebGLRenderer | null | undefined

function getRenderer() {
  if (renderer !== undefined) return renderer
  try {
    renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
    renderer.setSize(outputSize, outputSize, false)
    renderer.toneMapping = ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = PCFShadowMap
  } catch {
    renderer = null
  }
  return renderer
}

const finishes = {
  storybook: { roughness: .8, sheen: .5, clearcoat: .05 },
  sticker: { roughness: .34, sheen: .13, clearcoat: .35 },
  pixel: { roughness: .53, sheen: .25, clearcoat: .24 },
  sketch: { roughness: .96, sheen: .78, clearcoat: .01 },
} as const

export function renderPortrait(output: HTMLCanvasElement, character: Character, mood: Mood): boolean {
  const view = getRenderer()
  const ctx = output.getContext('2d')
  if (!view || !ctx || view.getContext().isContextLost()) return false
  const scene = new Scene()
  const sculpt = new Group()
  scene.add(sculpt)
  const camera = new OrthographicCamera(-1.72, 1.72, 1.72, -1.72, .1, 25)
  camera.position.set(1.14, 1.08, 7)
  camera.lookAt(0, .54, 0)
  const materials: Material[] = []
  const geometry: BufferGeometry[] = []
  const material = (color: string | Color, overrides: Partial<MeshPhysicalMaterial> = {}) => {
    const m = new MeshPhysicalMaterial({ color, ...finishes[character.style], ...overrides })
    materials.push(m)
    return m
  }
  const ellipsoid = (m: Material, x: number, y: number, z: number, sx: number, sy: number, sz: number, tilt = 0, parent = sculpt) => {
    const mesh = new Mesh(sphere, m)
    mesh.position.set(x, y, z)
    mesh.scale.set(sx, sy, sz)
    mesh.rotation.z = tilt
    mesh.castShadow = true
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const cord = (m: Material, points: number[][], thickness = .025, parent = sculpt) => {
    const path = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)))
    const tube = new TubeGeometry(path, 24, thickness, 9)
    geometry.push(tube)
    const mesh = new Mesh(tube, m)
    mesh.castShadow = true
    parent.add(mesh)
    return mesh
  }
  const ring = (m: Material, x: number, y: number, z: number, r: number, thickness: number, parent = sculpt) => {
    const torus = new TorusGeometry(r, thickness, 12, 48)
    geometry.push(torus)
    const mesh = new Mesh(torus, m)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }

  const fur = material(character.fur)
  const furShade = material(new Color(character.fur).lerp(new Color('#482b3d'), .24))
  const ivory = material('#fff0d4')
  const inside = material('#ca776c')
  const spot = material('#90534a', { roughness: .95 })
  const rose = material('#d78383')
  const skinDark = material('#291f32', { roughness: .27, clearcoat: .36 })
  const enamel = material('#1d182d', { roughness: .14, clearcoat: .8 })
  const glint = material('#ffffff', { emissive: new Color('#ffffff'), emissiveIntensity: .7 })
  const cloth = material(character.accent, { roughness: .88, sheen: .85, sheenColor: new Color(character.accent).lerp(new Color('white'), .25) })
  const trim = material(new Color(character.accent).lerp(new Color('white'), .32), { roughness: .84 })
  const metal = material('#d7a860', { metalness: .38, roughness: .34 })
  const head = new Group()
  sculpt.add(head)
  const { species, outfit, accessory, marks, eyes } = character

  const torso = outfit === 'plain' ? fur : cloth
  ellipsoid(torso, 0, -.62, 0, .68, .68, .51)
  for (const side of [-1, 1]) {
    const tilt = side * .24
    ellipsoid(torso, side * .51, -.59, .08, .24, .45, .30, tilt)
    ellipsoid(fur, side * .60, -.86, .20, .195, .23, .25, tilt)
    if (outfit !== 'plain') ellipsoid(trim, side * .59, -.75, .18, .198, .09, .235, tilt)
  }
  if (outfit === 'overalls') {
    ellipsoid(ivory, 0, -.53, .41, .32, .36, .12)
    for (const side of [-1, 1]) {
      cord(cloth, [[side * .26, -.21, .26], [side * .22, -.36, .48], [side * .20, -.56, .53]], .045)
      ellipsoid(metal, side * .20, -.55, .578, .043, .043, .02)
    }
  }
  if (outfit === 'hoodie') {
    ellipsoid(trim, 0, -.30, -.15, .55, .24, .39)
    for (const side of [-1, 1]) cord(ivory, [[side * .17, -.32, .39], [side * .19, -.58, .48], [side * .18, -.65, .49]], .018)
  }
  if (outfit === 'sweater') {
    for (const y of [-.49, -.62, -.75]) {
      cord(trim, [[-.39, y, .36], [-.21, y, .49], [0, y, .52], [.20, y, .49], [.39, y, .36]], .014)
    }
  }

  const frog = species === 'frog'
  const owl = species === 'owl'
  const fox = species === 'fox'
  const rabbit = species === 'rabbit'
  const tall = rabbit ? .06 : .22
  head.position.y = tall
  ellipsoid(fur, 0, .50, .04, frog ? 1.01 : .94, owl ? .77 : .75, .69, 0, head)
  if (fox) {
    for (const side of [-1, 1]) {
      ellipsoid(fur, side * .67, .28, .10, .33, .32, .47, side * .35, head)
      ellipsoid(ivory, side * .44, .29, .52, .39, .219, .216, side * .31, head)
    }
  }
  if (species === 'bear' || frog || rabbit) {
    for (const side of [-1, 1]) {
      const x = side * (rabbit ? .42 : .67)
      const y = rabbit ? 1.34 : frog ? .94 : 1.02
      const length = rabbit ? .58 : .32
      ellipsoid(fur, x, y, 0, rabbit ? .225 : .30, length, .22, -side * .26, head)
      if (!frog) ellipsoid(inside, x - side * .025, y + .05, .135, .13, length * .73, .092, -side * .26, head)
    }
  } else {
    for (const side of [-1, 1]) {
      const x = side * .60
      ellipsoid(furShade, x, 1.08, -.04, fox ? .29 : .25, fox ? .50 : .35, .29, -side * .37, head)
      ellipsoid(fur, x + side * .04, 1.12, .02, fox ? .26 : .23, fox ? .46 : .34, .27, -side * .36, head)
      if (!owl) ellipsoid(inside, x + side * .075, 1.16, .19, .145, fox ? .30 : .21, .090, -side * .36, head)
    }
  }

  if (owl || marks === 'mask') {
    for (const side of [-1, 1]) ellipsoid(ivory, side * .31, .56, .55, .34, .39, .19, side * .13, head)
  }
  if (!frog && !owl) {
    const muzzle = species === 'cat' ? fur : ivory
    ellipsoid(muzzle, 0, .27, .61, .39, .225, .22, 0, head)
    ellipsoid(skinDark, 0, .346, .82, .105, .064, .058, 0, head)
    ellipsoid(ivory, -.028, .372, .867, .026, .012, .008, -.2, head)
  }
  if (owl) ellipsoid(metal, 0, .39, .78, .106, .134, .10, 0, head)
  if (marks === 'blush' || mood === 'done') {
    for (const side of [-1, 1]) ellipsoid(rose, side * .61, .34, .627, .105, .059, .037, side * .13, head)
  }
  if (marks === 'freckles') {
    for (const side of [-1, 1]) {
      for (const [x, y, z] of [[.45, .34, .731], [.54, .38, .718], [.55, .30, .71], [.64, .34, .68]]) {
        ellipsoid(spot, side * x, y, z, .022, .019, .011, 0, head)
      }
    }
  }
  for (const side of [-1, 1]) {
    const x = side * (frog ? .50 : .355)
    const y = frog ? .90 : .615
    const z = frog ? .316 : .648
    const closed = mood === 'done' || eyes === 'sleepy' || (eyes === 'wink' && side === 1)
    if (closed) {
      const bend = mood === 'done' ? .067 : -.055
      cord(skinDark, [[x - .101, y, z], [x, y + bend, z + .032], [x + .099, y, z]], .027, head)
    } else {
      const large = eyes === 'bright' || mood === 'due'
      ellipsoid(enamel, x, y, z, large ? .119 : .100, large ? .16 : .133, .072, side * .055, head)
      ellipsoid(glint, x - .027, y + .055, z + .071, .032, .046, .010, -.33, head)
      ellipsoid(glint, x + .036, y - .033, z + .066, .012, .018, .008, 0, head)
    }
    if (mood === 'due') cord(furShade, [[x - .13, y + .222, z - .02], [x, y + .259, z + .026], [x + .13, y + .227, z - .02]], .018, head)
  }
  if (!owl) {
    const z = frog ? .674 : .82
    if (mood === 'due') ellipsoid(skinDark, 0, .225, z, .067, .055, .029, 0, head)
    else cord(skinDark, [[-.123, .24, z - .03], [-.07, .19, z], [0, .181, z + .01], [.07, .19, z], [.123, .24, z - .03]], .018, head)
  }
  if (outfit === 'scarf') {
    const scarf = ring(cloth, 0, .03, -.01, .53, .104)
    scarf.rotation.x = Math.PI / 2
    scarf.scale.set(1, .84, .83)
    ellipsoid(cloth, .40, -.008, .425, .18, .14, .14, -.18)
    ellipsoid(cloth, .41, -.27, .405, .13, .32, .088, .20)
    for (let i = 0; i < 3; i++) cord(trim, [[.30 + i * .05, -.45, .46], [.28 + i * .05, -.53, .46]], .016)
    cord(trim, [[-.37, .04, .30], [-.21, -.005, .465], [0, -.016, .535], [.20, .003, .465]], .016)
  }
  if (accessory === 'glasses') {
    for (const side of [-1, 1]) ring(metal, side * .35, .61, .80, .227, .025, head)
    cord(metal, [[-.12, .65, .81], [0, .71, .86], [.12, .65, .81]], .025, head)
  }
  if (accessory === 'bow') {
    ellipsoid(cloth, -.74, .91, .40, .17, .11, .073, .41, head)
    ellipsoid(cloth, -.54, .91, .40, .17, .11, .073, -.41, head)
    ellipsoid(metal, -.64, .91, .47, .067, .066, .043, 0, head)
  }
  if (accessory === 'flower') {
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 2 / 5
      ellipsoid(ivory, .67 + Math.cos(angle) * .112, 1.00 + Math.sin(angle) * .112, .45, .086, .086, .04, 0, head)
    }
    ellipsoid(metal, .67, 1.00, .50, .075, .075, .038, 0, head)
  }
  if (accessory === 'star') {
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5 + Math.PI / 2
      ellipsoid(metal, .68 + Math.cos(a) * .081, 1.015 + Math.sin(a) * .081, .41, .046, .097, .041, a - Math.PI / 2, head)
    }
  }
  if (accessory === 'headphones') {
    cord(cloth, [[-.93, .46, .10], [-.75, 1.15, -.06], [0, 1.46, -.09], [.75, 1.15, -.06], [.93, .46, .1]], .07, head)
    for (const side of [-1, 1]) {
      ellipsoid(skinDark, side * .92, .47, .11, .131, .27, .25, 0, head)
      ellipsoid(cloth, side * .98, .47, .11, .11, .22, .21, 0, head)
    }
  }
  if (mood === 'done') sculpt.rotation.z = -.055
  if (mood === 'due') sculpt.rotation.z = .045

  const key = new DirectionalLight('#fff0d9', 3.05)
  key.position.set(-3.5, 5, 5)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: .5, far: 13 })
  key.shadow.normalBias = .045
  key.shadow.bias = -.0004
  const rim = new DirectionalLight('#e0d9ff', 2.25)
  rim.position.set(3.1, 3.8, -4.5)
  const bounce = new DirectionalLight('#d5eaff', .55)
  bounce.position.set(3, .15, 5.2)
  scene.add(key, rim, bounce, new HemisphereLight('#fff4e5', '#81698a', .9), new AmbientLight('#ffffff', .24))

  try {
    const w = output.width
    const gradient = ctx.createRadialGradient(w * .40, w * .27, w * .04, w * .49, w * .53, w * .75)
    const background = new Color(character.backdrop)
    gradient.addColorStop(0, background.clone().lerp(new Color('#fff5e3'), .57).getStyle())
    gradient.addColorStop(.64, background.getStyle())
    gradient.addColorStop(1, background.clone().lerp(new Color('#323446'), .27).getStyle())
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, w, w)
    const shadow = ctx.createRadialGradient(w * .50, w * .90, w * .05, w * .50, w * .90, w * .42)
    shadow.addColorStop(0, '#30243943')
    shadow.addColorStop(1, '#30243900')
    ctx.fillStyle = shadow
    ctx.fillRect(0, w * .60, w, w * .40)
    view.render(scene, camera)
    ctx.drawImage(view.domElement, 0, 0, w, w)
    if (mood !== 'calm') paintStatus(ctx, w, mood)
    return true
  } finally {
    key.shadow.dispose()
    geometry.forEach(g => g.dispose())
    materials.forEach(m => m.dispose())
  }
}

function paintStatus(ctx: CanvasRenderingContext2D, w: number, mood: Exclude<Mood, 'calm'>) {
  const x = w * .83
  const y = w * .19
  const r = w * .092
  ctx.save()
  ctx.shadowColor = '#35223c4f'
  ctx.shadowBlur = w * .035
  ctx.shadowOffsetY = w * .02
  ctx.fillStyle = mood === 'done' ? '#e5f6db' : '#ffebbd'
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  ctx.strokeStyle = ctx.fillStyle = mood === 'done' ? '#2b5742' : '#6e411e'
  ctx.lineWidth = w * .019
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.beginPath()
  if (mood === 'done') {
    ctx.moveTo(x - r * .49, y)
    ctx.lineTo(x - r * .12, y + r * .36)
    ctx.lineTo(x + r * .49, y - r * .42)
  } else {
    ctx.moveTo(x, y - r * .49)
    ctx.lineTo(x, y + r * .06)
  }
  ctx.stroke()
  if (mood === 'due') {
    ctx.beginPath()
    ctx.arc(x, y + r * .45, w * .010, 0, Math.PI * 2)
    ctx.fill()
  }
}
