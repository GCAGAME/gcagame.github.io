import * as THREE from 'three'

const cast = new THREE.Raycaster()
const seatRay = new THREE.Ray(), inverse = new THREE.Matrix4(), box = new THREE.Box3()
const point = new THREE.Vector3(), center = new THREE.Vector3()

// Test the original detailed body and door geometry even when a distant car
// is rendered with its simplified mesh. Only the nearest result consumes a shot.
export function vehicleShot(car, origin, direction, range, occupant) {
  const model = car.model
  model.group.updateWorldMatrix(true, true)
  cast.set(origin, direction)
  cast.far = range
  const parts = model.shotParts || model.detail.children
  const surface = cast.intersectObjects(parts, !model.shotParts).find(hit =>
    !model.windows?.broken.has(hit.object.userData.paneAt?.(hit.faceIndex)))
  let result = surface && {
    distance: surface.distance, point: surface.point,
    pane: surface.object.userData.paneAt?.(surface.faceIndex),
  }
  if (occupant) {
    const cabin = model.cabin
    // The seated driver's head and shoulders occupy the front seat only.
    seatRay.copy(cast.ray).applyMatrix4(inverse.copy(model.group.matrixWorld).invert())
    center.set(cabin.x, model.eye.y, cabin.z + .05)
    if (occupant.head && occupant.group.visible) {
      occupant.head.getWorldPosition(center).applyMatrix4(inverse)
    }
    box.min.copy(center).addScalar(-.16)
    box.min.y -= .17
    box.max.copy(center).addScalar(.16)
    if (seatRay.intersectBox(box, point)) {
      point.applyMatrix4(model.group.matrixWorld)
      const distance = origin.distanceTo(point)
      if (distance < range && (!result || distance < result.distance))
        result = { distance, point: point.clone(), driver: true }
    }
  }
  return result
}
