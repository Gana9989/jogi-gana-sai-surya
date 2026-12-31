import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { heart } from './heart'

const tau = Math.PI * 2

// Profile rings in the XY plane, ordered counterclockwise from the right edge.
// Varying dimensions, radii and depth create a real recessed CRT surround.
function profile(rings, material, steps = 12) {
  const verts = [],
    indices = [],
    count = 4 * (steps + 1)
  rings.forEach(([w, h, r, z, cy = 0], j) => {
    for (let side = 0; side < 4; side++) {
      const cx = (side === 0 || side === 3 ? 1 : -1) * (w / 2 - r)
      const y = cy + (side < 2 ? 1 : -1) * (h / 2 - r)
      for (let i = 0; i <= steps; i++) {
        const angle = ((side + i / steps) * Math.PI) / 2
        verts.push(cx + r * Math.cos(angle), y + r * Math.sin(angle), z)
        if (j > 0) {
          const a = (j - 1) * count + side * (steps + 1) + i
          const b = (j - 1) * count + ((a + 1) % count)
          indices.push(a, b, a + count, b, b + count, a + count)
        }
      }
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  g.setAttribute(
    'uv',
    new T.Float32BufferAttribute(
      Array.from({ length: verts.length / 3 }, (_, i) => [
        verts[i * 3] / rings[0][0] + 0.5,
        verts[i * 3 + 1] / rings[0][1] + 0.5,
      ]).flat(),
      2,
    ),
  )
  return new T.Mesh(g, material)
}

function paint(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  draw?.(ctx)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function place(parent, obj, x, y, z) {
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}

function box(parent, m, w, h, d, x, y, z, r = 0.02, seg = 2) {
  const geo = r ? new RoundedBoxGeometry(w, h, d, seg, r) : new T.BoxGeometry(w, h, d)
  return place(parent, new T.Mesh(geo, m), x, y, z)
}

function print(parent, w, h, x, y, z, draw, pixels = 512) {
  const texture = paint(pixels, Math.round((pixels * h) / w), draw)
  const mat = new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  return place(parent, new T.Mesh(new T.PlaneGeometry(w, h), mat), x, y, z)
}

function cable(parent, m, pts, radius) {
  const path = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)))
  const tube = new T.TubeGeometry(path, 96, radius, 10)
  return place(parent, new T.Mesh(tube, m), 0, 0, 0)
}

// Merging rigid parts keeps the keycaps, fins and recessed slots inexpensive to rotate.
function batch(group) {
  const bins = new Map()
  group.updateMatrixWorld(true)
  const inverse = group.matrixWorld.clone().invert()
  group.traverse((mesh) => {
    if (!mesh.isMesh || mesh.material.transparent) return
    const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
    geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld))
    const list = bins.get(mesh.material) || []
    list.push({ mesh, geometry })
    bins.set(mesh.material, list)
  })
  for (const [m, list] of bins) {
    if (list.length < 2) continue
    group.add(new T.Mesh(mergeGeometries(list.map((o) => o.geometry)), m))
    for (const item of list) {
      item.mesh.removeFromParent()
      item.geometry.dispose()
    }
  }
}

function phosphor() {
  const w = 768,
    h = 576
  const map = paint(w, h)
  const ctx = map.image.getContext('2d')
  let last = ''
  function draw(face, blink, x, y) {
    x = Math.round(x * 14)
    y = Math.round(y * 10)
    const id = [face, blink, x, y].join()
    if (last === id) return
    last = id
    const g = ctx.createRadialGradient(350, 260, 16, 400, 280, 470)
    g.addColorStop(0, '#231d18')
    g.addColorStop(0.72, '#181818')
    g.addColorStop(1, '#080a0d')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.save()
    ctx.translate(w / 2 + x, h / 2 + y)
    ctx.scale(17, 17)
    ctx.beginPath()
    const pixel = (px, py, a = 1, b = 1) => ctx.rect(px, py, a, b)
    if (face === 1) {
      for (const [x, y] of heart) pixel((x - 5.5) * 2, (y - 4.5) * 2, 2, 2)
    } else if (face === 2) {
      for (let i = 0; i < 6; i++) {
        pixel(-12 + i, i - 6, 2, 2)
        pixel(-12 + i, 5 - i, 2, 2)
      }
      if (!blink) pixel(-2, 5, 13, 2)
    } else {
      for (const eye of [-7, 7]) {
        if (blink) pixel(eye - 2, -4, 4, 1.2)
        else pixel(eye - 1.5, -9, 3, 7)
      }
      pixel(-5, 7, 10, 2)
      for (const s of [-1, 1]) {
        pixel(s * 6 - 1, 5, 2, 2)
        pixel(s * 8 - 1, 2, 2, 3)
      }
    }
    ctx.fillStyle = '#ff6416'
    for (const size of [55, 23, 8]) {
      ctx.shadowColor = 'rgba(255,75,0,.85)'
      ctx.shadowBlur = size
      ctx.fill()
    }
    ctx.shadowBlur = 0
    ctx.fillStyle = '#ff7422'
    ctx.fill()
    ctx.restore()
    ctx.fillStyle = '#0003'
    for (let i = 0; i < h; i += 5) ctx.fillRect(0, i, w, 1.5)
    const top = ctx.createLinearGradient(100, 0, 270, 480)
    top.addColorStop(0, 'rgba(215,225,241,.13)')
    top.addColorStop(0.5, 'rgba(215,225,241,.01)')
    top.addColorStop(1, 'rgba(255,240,220,.03)')
    ctx.fillStyle = top
    ctx.fillRect(0, 0, w, h)
    map.needsUpdate = true
  }
  draw(0, false, 0, 0)
  return { map, draw }
}

export function makeComputer(roughnessMap) {
  const root = new T.Group()
  const chassis = place(root, new T.Group(), 0, 0, 0)
  const plastic = (color, roughness = 0.67, extra = {}) =>
    new T.MeshStandardMaterial({ color, roughness, ...extra })
  const warm = plastic(0xe6dfcd, 0.83, { roughnessMap })
  const shadedWarm = warm.clone()
  shadedWarm.vertexColors = true
  function occlude(geo, fn) {
    const p = geo.attributes.position,
      colors = []
    for (let i = 0; i < p.count; i++) {
      const lum = fn(p.getX(i), p.getY(i), p.getZ(i), i)
      colors.push(lum, lum, lum)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    return geo
  }
  const cream = plastic(0xf8f5e9, 0.76, { roughnessMap })
  const stone = plastic(0xaaa498, 0.8, { roughnessMap })
  const shade = plastic(0x999388)
  const graphite = plastic(0x434343, 0.56)
  const socket = plastic(0x191918)
  const orange = plastic(0xff5208, 0.49, { emissive: 0x661800, emissiveIntensity: 0.38 })
  const gray = plastic(0x928e83, 0.8)
  const steel = plastic(0x9b968a, 0.74, { metalness: 0.52, roughnessMap })
  const led = new T.MeshBasicMaterial({ color: 0xb6ff84, toneMapped: false })
  // Raised foot and the long seam between the faceplate and rear shell.
  box(chassis, graphite, 2.87, 0.12, 2.15, 0, 0.075, -0.13, 0.048)
  box(chassis, stone, 3.01, 0.32, 2.32, 0, 0.223, -0.12, 0.085, 4)
  box(chassis, shade, 3.08, 0.09, 2.38, 0, 0.372, -0.1, 0.035)
  const back = box(chassis, shadedWarm, 3.18, 3.16, 2.11, 0, 1.98, -0.4, 0.147, 6)
  occlude(back.geometry, (x, y, z) => (0.83 + y * 0.1) * (z > 0.99 ? 0.67 : 1))
  box(chassis, shade, 3.146, 3.115, 0.14, 0, 1.98, 0.624, 0.06)
  box(chassis, socket, 3.14, 3.09, 0.06, 0, 1.98, 0.702, 0.03)
  const cy = 2.265
  const bezel = profile(
    [
      [3.148, 3.14, 0.14, 0.703, 1.98],
      [3.208, 3.18, 0.16, 0.733, 1.98],
      [3.22, 3.19, 0.17, 0.755, 1.98],
      [3.22, 3.19, 0.17, 1.042, 1.98],
      [3.208, 3.178, 0.17, 1.087, 1.98],
      [3.172, 3.142, 0.162, 1.124, 1.98],
      [3.116, 3.086, 0.146, 1.147, 1.98],
      [3.064, 3.034, 0.125, 1.153, 1.98],
      [2.983, 2.37, 0.235, 1.153, cy],
      [2.9, 2.293, 0.267, 1.153, cy],
      [2.863, 2.256, 0.274, 1.146, cy],
      [2.82, 2.213, 0.28, 1.124, cy],
      [2.65, 2.043, 0.301, 0.994, cy],
      [2.62, 2.013, 0.297, 0.963, cy],
    ],
    shadedWarm,
  )
  occlude(bezel.geometry, (x, y, z, i) => {
    const ring = Math.floor(i / 52)
    return [0.5, 0.82, 1, 1, 1, 1, 1, 1, 1, 1, 0.951, 0.8, 0.57, 0.34][ring] * (0.865 + y * 0.04)
  })
  chassis.add(bezel)
  chassis.add(
    profile(
      [
        [2.624, 2.017, 0.297, 0.966, cy],
        [2.58, 1.973, 0.29, 0.938, cy],
        [2.53, 1.932, 0.29, 0.921, cy],
        [2.47, 1.872, 0.29, 0.93, cy],
      ],
      shade,
    ),
  )
  chassis.add(
    profile(
      [
        [2.53, 1.932, 0.29, 0.927, cy],
        [2.5, 1.9, 0.29, 0.94, cy],
        [2.448, 1.862, 0.3, 0.944, cy],
        [2.376, 1.782, 0.3, 0.93, cy],
      ],
      socket,
    ),
  )
  box(chassis, graphite, 2.98, 2.35, 0.18, 0, cy, 0.822, 0.07)
  const screen = phosphor()
  const glass = new T.MeshStandardMaterial({
    color: 0x101114,
    emissive: 0xffffff,
    emissiveMap: screen.map,
    roughness: 0.24,
    metalness: 0.12,
    envMapIntensity: 0.12,
    toneMapped: false,
  })
  // A convex tube face with rounded corners and continuous texture coordinates.
  const g = new T.PlaneGeometry(2.46, 1.866, 84, 66)
  const v = g.getAttribute('position')
  for (let i = 0; i < v.count; i++) {
    let x = v.getX(i),
      y = v.getY(i)
    const dx = Math.max(0, Math.abs(x) - 0.905)
    const dy = Math.max(0, Math.abs(y) - 0.608)
    const k = Math.max(Math.hypot(dx, dy) / 0.325, 1)
    x -= Math.sign(x) * dx * (1 - 1 / k)
    y -= Math.sign(y) * dy * (1 - 1 / k)
    v.setXYZ(i, x, y, 0.069 * (1 - (x * x) / 1.513) + 0.041 * (1 - (y * y) / 0.871))
  }
  g.computeVertexNormals()
  place(chassis, new T.Mesh(g, glass), 0, cy, 0.935)
  // Floppy drive, eject switch and status light.
  box(chassis, shade, 1.44, 0.162, 0.027, 0.618, 0.829, 1.155, 0.013)
  box(chassis, socket, 1.402, 0.12, 0.03, 0.618, 0.83, 1.157, 0.015)
  box(chassis, graphite, 1.34, 0.016, 0.018, 0.616, 0.804, 1.17, 0.004)
  box(chassis, shade, 0.285, 0.129, 0.031, 1.16, 0.63, 1.16, 0.014)
  box(chassis, orange, 0.246, 0.095, 0.068, 1.16, 0.636, 1.191, 0.018)
  box(chassis, graphite, 0.118, 0.062, 0.017, -0.034, 0.64, 1.161, 0.008)
  box(chassis, led, 0.083, 0.033, 0.016, -0.034, 0.64, 1.17, 0.007)
  const badge = print(chassis, 0.97, 0.265, -0.89, 0.778, 1.156, (c) => {
    c.fillStyle = '#f55214'
    for (let i = 0; i < 3; i++) {
      c.beginPath()
      const x = 8 + 51 * i
      c.moveTo(x, 117)
      c.lineTo(x + 44, 22)
      c.lineTo(x + 82, 22)
      c.lineTo(x + 38, 117)
      c.fill()
    }
    c.fillStyle = '#41403d'
    c.font = 'bold 97px monospace'
    c.fillText('JG-01', 218, 103)
  })
  badge.renderOrder = 2
  for (const sign of [1, -1]) {
    // Paired ventilation slots wrap from the canopy down each flank.
    for (let i = 0; i < 14; i++) {
      const z = -1.225 + i * 0.102
      box(chassis, stone, 0.032, 0.61, 0.068, sign * 1.584, 3.018, z, 0.014, 1)
      box(chassis, graphite, 0.027, 0.57, 0.044, sign * 1.589, 3.026, z, 0.012, 1)
      box(chassis, shade, 0.42, 0.014, 0.057, sign * 1.18, 3.557, z, 0.007, 1)
      box(chassis, graphite, 0.387, 0.014, 0.039, sign * 1.187, 3.56, z, 0.006, 1)
    }
    for (let i = 0; i < 6; i++) {
      box(chassis, shade, 0.012, 0.046, 1.28, sign * 1.59, 0.683 + i * 0.091, -0.544, 0.006, 1)
      box(chassis, graphite, 0.012, 0.026, 1.25, sign * 1.592, 0.689 + i * 0.091, -0.544, 0.005, 1)
    }
    for (const y of [2.488, 0.659]) {
      const bolt = place(
        chassis,
        new T.Mesh(new T.CylinderGeometry(0.041, 0.041, 0.011, 20), shade),
        1.59 * sign,
        y,
        0.363,
      )
      bolt.rotation.z = Math.PI / 2
      box(chassis, graphite, 0.008, 0.009, 0.049, 1.599 * sign, y, 0.363, 0.002, 1).rotation.x = 0.55
    }
  }
  // Back ports and fan grille are visible when rotating the machine.
  box(chassis, shade, 2.6, 0.68, 0.06, 0, 0.949, -1.456, 0.024)
  box(chassis, stone, 2.54, 0.623, 0.056, 0, 0.95, -1.469, 0.024)
  for (let i = 0; i < 5; i++) {
    box(chassis, graphite, 0.32, 0.206, 0.083, -0.99 + i * 0.49, 0.979, -1.502, 0.028)
    box(chassis, steel, 0.255, 0.15, 0.082, -0.99 + i * 0.49, 0.979, -1.516, 0.018)
    box(chassis, socket, 0.191, 0.103, 0.082, -0.99 + i * 0.49, 0.979, -1.523, 0.017)
  }
  for (let i = 0; i < 21; i++)
    box(chassis, graphite, 0.061, 0.652, 0.014, -1.11 + i * 0.111, 2.904, -1.455, 0.007, 1)
  const stamp = print(chassis, 1.53, 0.54, 0, 1.91, -1.458, (c) => {
    c.fillStyle = '#d4cdbf'
    c.fillRect(0, 0, 512, 181)
    c.fillStyle = '#4e4b46'
    c.font = 'bold 40px monospace'
    c.fillText('JG-01  /  SURYA', 27, 56)
    c.font = '22px monospace'
    c.fillText('HYDERABAD    INDIA    2026', 29, 90)
    for (let i = 0; i < 93; i++) c.fillRect(30 + i * 4.87, 106, 1 + ((i * 7) % 4), 44)
  })
  stamp.rotation.y = Math.PI
  batch(chassis)
  const { keycaps, keyboard } = makeKeyboard(root, {
    stone,
    graphite,
    cream,
    warm,
    socket,
    gray,
    orange,
    shade,
  })
  const mouse = makeMouse(root, { warm, stone, graphite, orange, shade })
  const wire = plastic(0x635f57, 0.82)
  const wires = [
    [
      [2.19, 0.133, 1.76],
      [2.19, 0.052, 1.53],
      [2.36, 0.043, 1.23],
      [2.66, 0.043, 0.92],
      [2.79, 0.043, 0.46],
      [2.63, 0.043, 0.12],
      [2.02, 0.04, -0.26],
      [1.85, 0.04, -1.25],
      [1.51, 0.139, -1.76],
      [0.97, 0.98, -1.56],
    ],
    [
      [-1.11, 0.139, 1.68],
      [-1.23, 0.063, 1.44],
      [-1.667, 0.046, 1.41],
      [-1.97, 0.04, 1.1],
      [-1.91, 0.043, 0.67],
      [-1.79, 0.043, -0.58],
      [-1.57, 0.118, -1.6],
      [-0.99, 0.98, -1.55],
    ],
  ]
  wires.forEach((pts) => cable(root, wire, pts, 0.035))
  makeShadows(root, keyboard, mouse, wires)
  return { root, screen, keycaps }
}

function makeKeyboard(root, { stone, graphite, cream, warm, socket, gray, orange, shade }) {
  const keyboard = place(root, new T.Group(), -0.106, 0.126, 2.328)
  keyboard.rotation.x = 0.068
  box(keyboard, shade, 3.36, 0.099, 1.278, 0, -0.027, 0, 0.041)
  box(keyboard, warm, 3.425, 0.14, 1.33, 0, 0.051, 0, 0.052, 4)
  box(keyboard, gray, 3.242, 0.038, 1.159, 0, 0.119, 0.015, 0.016)
  box(keyboard, graphite, 3.209, 0.031, 1.134, 0, 0.127, 0.016, 0.015)
  const layout = [
    ['esc', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'del:1.5'],
    ['tab:1.5', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
    ['caps:1.75', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'enter:1.75'],
    ['shift:2', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', '↑', 'fn:1.5'],
    ['ctrl:1.25', 'alt:1.25', '◆:1.25', 'space:6.25', 'alt:1.5', '←', '↓', '→'],
  ]
  const keycaps = []
  // Use instancing for repeating keycaps. Each instance can be depressed independently.
  const geometry = new RoundedBoxGeometry(0.198, 0.118, 0.203, 2, 0.024)
  const p = geometry.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const k = 1 - 0.18 * (p.getY(i) / 0.118 + 0.5)
    p.setX(i, p.getX(i) * k)
    p.setZ(i, p.getZ(i) * k)
  }
  geometry.computeVertexNormals()
  const ao = []
  for (let i = 0; i < p.count; i++) {
    const l = 0.36 + 0.64 * Math.pow((p.getY(i) + 0.059) / 0.118, 1.7)
    ao.push(l, l, l)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(ao, 3))
  const caps = new T.InstancedMesh(
    geometry,
    new T.MeshStandardMaterial({ roughness: 0.58, vertexColors: true }),
    layout.flat().length,
  )
  keyboard.add(caps)
  const keysTexture = paint(1536, 540, (c) => {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    layout.forEach((row, j) => {
      let offset = 0
      row.forEach((item) => {
        const [name, size = '1'] = item.split(':')
        const w = Number(size)
        const m = ['esc', 'enter'].includes(name)
          ? orange
          : name === 'space'
            ? cream
            : w > 1 || j === 4 || name === '↑'
              ? stone
              : cream
        const x = (offset + w * 0.5 - 7.25) * 0.218
        const z = (j - 2) * 0.221 + 0.016
        const i = keycaps.length
        const matrix = new T.Matrix4().makeScale(w * 1.085 - 0.085, 1, 1).setPosition(x, 0.205, z)
        keycaps.push({ name: name.toLowerCase(), x, z, matrix, caps })
        caps.setMatrixAt(i, matrix)
        caps.setColorAt(i, m.color)
        if (name !== 'space') {
          c.font = name.length > 1 ? 'bold 22px monospace' : 'bold 33px monospace'
          c.fillStyle = m === orange ? '#fff8de' : '#47413d'
          c.fillText(name, 768 + (x / 3.2) * 1536, 270 + (z / 1.125) * 540)
        }
        offset += w
      })
    })
  })
  const legends = new T.MeshBasicMaterial({
    map: keysTexture,
    transparent: true,
    toneMapped: false,
    depthWrite: false,
  })
  place(keyboard, new T.Mesh(new T.PlaneGeometry(3.2, 1.125), legends), 0, 0.265, 0).rotation.x =
    -Math.PI / 2
  return { keyboard, keycaps }
}

function makeMouse(root, { warm, stone, graphite, orange, shade }) {
  const mouse = place(root, new T.Group(), 2.24, 0, 2.206)
  mouse.rotation.y = 0.098
  box(mouse, shade, 0.583, 0.139, 0.879, 0, 0.088, 0, 0.069, 4)
  box(mouse, graphite, 0.597, 0.105, 0.881, 0, 0.128, 0, 0.052, 4)
  box(mouse, warm, 0.618, 0.25, 0.9, 0, 0.226, 0, 0.119, 6)
  box(mouse, shade, 0.535, 0.016, 0.02, 0, 0.349, -0.021, 0.008)
  for (const side of [-1, 1]) {
    box(mouse, stone, 0.265, 0.087, 0.366, side * 0.138, 0.325, -0.221, 0.042, 4)
  }
  box(mouse, graphite, 0.016, 0.016, 0.287, 0, 0.354, -0.224, 0.006)
  box(mouse, graphite, 0.086, 0.044, 0.165, 0, 0.353, -0.202, 0.021)
  box(mouse, orange, 0.063, 0.057, 0.127, 0, 0.372, -0.201, 0.026, 4)
  return mouse
}

function makeShadows(root, keyboard, mouse, wires) {
  // Locally painted contact shadows share the desk plane. They rotate with
  // the machine and need no shadow map or frame-by-frame blur passes.
  const s = 160
  const texture = paint(s * 10, s * 10, (c) => {
    c.translate(5 * s, 5 * s)
    c.fillStyle = c.strokeStyle = '#2a2015'
    const shadow = (x, z, w, d, blur, opacity, r = 0.095, rot = 0) => {
      c.save()
      c.filter = 'blur(' + Math.round(s * blur) + 'px)'
      c.globalAlpha = opacity
      c.translate(s * x, s * z)
      c.rotate(-rot)
      c.beginPath()
      c.roundRect((-w * s) / 2, (-d * s) / 2, w * s, d * s, r * s)
      c.fill()
      c.restore()
    }
    shadow(0.32, 0.055, 3.65, 3.16, 0.54, 0.26)
    shadow(0.14, -0.062, 3.28, 2.67, 0.26, 0.33)
    shadow(0.02, -0.08, 3, 2.4, 0.089, 0.57)
    shadow(0, -0.113, 2.91, 2.33, 0.032, 0.71)
    for (const [obj, w, d] of [
      [keyboard, 3.38, 1.26],
      [mouse, 0.58, 0.867],
    ]) {
      const { x, z } = obj.position
      const a = obj.rotation.y
      shadow(x + 0.11, z + 0.039, w + 0.14, d + 0.1, 0.153, 0.3, 0.16, a)
      shadow(x + 0.055, z + 0.019, w, d, 0.058, 0.37, 0.11, a)
      shadow(x, z, w - 0.01, d, 0.024, 0.47, 0.071, a)
    }
    wires.forEach((pts) => {
      const path = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)))
      c.beginPath()
      for (const p of path.getPoints(120)) c.lineTo((p.x + 0.019) * s, (p.z + 0.004) * s)
      c.lineWidth = s * 0.073
      c.globalAlpha = 0.48
      c.filter = 'blur(3px)'
      c.stroke()
    })
  })
  const shadowMaterial = new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  const plane = place(root, new T.Mesh(new T.PlaneGeometry(10, 10), shadowMaterial), 0, 0, 0)
  plane.rotation.x = -Math.PI / 2
  plane.renderOrder = -1
}
