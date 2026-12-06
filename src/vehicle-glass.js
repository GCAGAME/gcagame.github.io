import * as THREE from 'three'

// Exported glass is indexed by shading vertex. Weld coincident positions to
// identify each connected pane, including vertices split at normal seams.
const partitions = new WeakMap()
function panes(geometry) {
  if (partitions.has(geometry)) return partitions.get(geometry)
  const points = geometry.getAttribute('position'), indices = geometry.index.array
  const parent = Array.from({ length: points.count }, (_, i) => i)
  function root(i) {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]]
    return i
  }
  const positions = new Map()
  for (let i = 0; i < points.count; i++) {
    const key = [points.getX(i), points.getY(i), points.getZ(i)].join(',')
    if (positions.has(key)) parent[i] = positions.get(key)
    else positions.set(key, i)
  }
  for (let i = 0; i < indices.length; i += 3) {
    const first = root(indices[i])
    parent[root(indices[i + 1])] = first
    parent[root(indices[i + 2])] = first
  }
  const ids = [], groups = new Map()
  for (let i = 0; i < indices.length; i += 3) {
    const id = root(indices[i])
    ids.push(id)
    if (!groups.has(id)) groups.set(id, [])
    groups.get(id).push(i)
  }
  const partition = { ids, groups }
  partitions.set(geometry, partition)
  return partition
}

// Only the struck pane gets an overlay. Its UVs follow the glass when the door swings.
function crackOverlay(mesh, triangles) {
  const source = mesh.geometry.attributes.position
  const points = triangles.flatMap(i => [0, 1, 2].map(j =>
    new THREE.Vector3().fromBufferAttribute(source, mesh.geometry.index.getX(i + j))))
  const bounds = new THREE.Box3().setFromPoints(points)
  const size = bounds.getSize(new THREE.Vector3())
  const axis = size.x > size.z ? 'x' : 'z'
  const uv = p => [(p[axis] - bounds.min[axis]) / Math.max(.001, size[axis]),
                   (p.y - bounds.min.y) / Math.max(.001, size.y)]
  const geometry = new THREE.BufferGeometry().setFromPoints(points)
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(points.flatMap(uv), 2))
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = Math.round(512 * THREE.MathUtils.clamp(size.y / size[axis], .28, 1))
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true,
    side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  const overlay = new THREE.Mesh(geometry, material)
  overlay.renderOrder = 2
  mesh.add(overlay)
  return { overlay, texture, uv, canvas }
}

function drawFractures(canvas, impacts) {
  const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height
  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = ['rgba(170,200,207,.025)', 'rgba(170,200,207,.065)', 'rgba(170,200,207,.15)'][impacts.length - 1]
  ctx.fillRect(0, 0, w, h)
  impacts.forEach(([u, v], index) => {
    let seed = 781 + index * 263 + Math.round(u * 127 + v * 211)
    const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296)
    const x = u * w, y = (1 - v) * h
    const spokes = 9 + index, rings = []
    ctx.beginPath()
    for (let i = 0; i < spokes; i++) {
      const angle = (i + random() * .65) * Math.PI * 2 / spokes
      const path = []
      ctx.moveTo(x, y)
      for (let j = 0; j < 9; j++) {
        const r = (5 + j * j * 2.4) * (.8 + random() * .4)
        const a = angle + (random() - .5) * .17
        const pt = [x + Math.cos(a) * r, y + Math.sin(a) * r]
        path.push(pt)
        if (j < 4 + 2 * impacts.length) ctx.lineTo(...pt)
      }
      rings.push(path)
    }
    for (let i = 0; i < spokes; i++) {
      for (let j = 0; j < 2 + impacts.length; j++) {
        if (random() < .28) continue
        const a = rings[i][j], b = rings[(i + 1) % spokes][j]
        ctx.moveTo(...a)
        ctx.lineTo((a[0] + b[0]) * .5 + 2, (a[1] + b[1]) * .5 - 2)
        ctx.lineTo(...b)
      }
    }
    ctx.strokeStyle = 'rgba(26,42,48,.82)'
    ctx.lineWidth = 2.9
    ctx.stroke()
    ctx.strokeStyle = 'rgba(227,244,248,.94)'
    ctx.lineWidth = 1.35
    ctx.stroke()
  })
}

export function vehicleGlass() {
  const panels = new Map(), damage = new Map(), broken = new Set()
  const cockpit = new THREE.Group()
  cockpit.visible = false
  function register(part, mesh) {
    panels.set(part, mesh)
    mesh.userData.paneAt = face => part + '/' + panes(mesh.geometry).ids[face]
  }
  function strike(key, point, savedUV) {
    if (typeof key !== 'string' || broken.has(key)) return false
    const [part, id] = key.split('/'), mesh = panels.get(part)
    if (!mesh || key !== part + '/' + Number(id)) return false
    const triangles = panes(mesh.geometry).groups.get(Number(id))
    if (!triangles) return false
    let state = damage.get(key)
    if (!state) {
      state = crackOverlay(mesh, triangles)
      state.inside = state.overlay.clone()
      state.inside.position.copy(mesh.position).add(mesh.parent.position)
      cockpit.add(state.inside)
      state.impacts = []
      damage.set(key, state)
    }
    const uv = savedUV || state.uv(mesh.worldToLocal(point.clone()))
    state.impacts.push(uv.map(n => THREE.MathUtils.clamp(n, 0, 1)))
    drawFractures(state.canvas, state.impacts)
    state.texture.needsUpdate = true
    if (state.impacts.length === 3) broken.add(key)
    return true
  }
  function restore(keys) {
    for (const { overlay, inside, texture } of damage.values()) {
      overlay.removeFromParent()
      inside.removeFromParent()
      overlay.geometry.dispose()
      overlay.material.dispose()
      texture.dispose()
    }
    damage.clear()
    broken.clear()
    if (!Array.isArray(keys)) return
    for (const item of keys.slice(0, 32)) {
      // Old saves listed only panes that had already broken.
      const [key, impacts] = typeof item === 'string'
        ? [item, [[.48,.52],[.53,.46],[.51,.54]]] : Array.isArray(item) ? item : []
      if (Array.isArray(impacts)) for (const uv of impacts.slice(0, 3))
        if (Array.isArray(uv) && uv.length === 2 && uv.every(Number.isFinite)) strike(key, null, uv)
    }
  }
  return { cockpit, broken, get damaged() { return damage.size > 0 }, register, strike, restore,
    serialize: () => Array.from(damage, ([key, state]) => [key, state.impacts.slice()]) }
}
