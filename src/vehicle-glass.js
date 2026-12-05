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

export function vehicleGlass() {
  const panels = new Map(), broken = new Set()
  function register(part, mesh) {
    const shared = mesh.geometry
    panels.set(part, { mesh, shared })
    mesh.userData.paneAt = face => part + '/' + panes(shared).ids[face]
  }
  function shatter(key) {
    if (typeof key !== 'string' || broken.has(key)) return false
    const [part, id] = key.split('/')
    const panel = panels.get(part)
    if (!panel) return false
    const triangles = panes(panel.shared).groups.get(Number(id))
    if (!triangles || key !== part + '/' + Number(id)) return false
    const mesh = panel.mesh
    if (mesh.geometry === panel.shared) mesh.geometry = panel.shared.clone()
    const index = mesh.geometry.index
    for (const i of triangles) {
      index.array[i + 1] = index.array[i + 2] = index.array[i]
    }
    index.needsUpdate = true
    broken.add(key)
    return true
  }
  function restore(keys) {
    if (broken.size) {
      for (const { mesh, shared } of panels.values()) {
        if (mesh.geometry === shared) continue
        mesh.geometry.dispose()
        mesh.geometry = shared
      }
      broken.clear()
    }
    if (Array.isArray(keys)) keys.slice(0, 32).forEach(shatter)
  }
  return { broken, register, shatter, restore }
}
