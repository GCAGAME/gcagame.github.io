import * as THREE from 'three'

export function makeMotorcycle(color = 0x177b7b) {
  const group = new THREE.Group(), detail = new THREE.Group(), coarse = new THREE.Group()
  group.name = 'Kestrel 650'
  group.add(detail, coarse)
  const paint = new THREE.MeshStandardMaterial({ color, roughness: .28, metalness: .48 })
  const steel = new THREE.MeshStandardMaterial({ color: 0x899298, metalness: .78, roughness: .34 })
  const alloy = new THREE.MeshStandardMaterial({ color: 0x364045, metalness: .65, roughness: .48 })
  const rubber = new THREE.MeshStandardMaterial({ color: 0x181b1c, roughness: .91 })
  const lamp = tint => new THREE.MeshStandardMaterial({ color: tint, emissive: tint, emissiveIntensity: .12 })
  const head = lamp(0xffe3b4), tail = lamp(0xec4638)
  const blinkers = [lamp(0xffa636), lamp(0xffa636)]
  const box = new THREE.BoxGeometry(), round = new THREE.SphereGeometry(1, 12, 8)
  const tube = new THREE.CylinderGeometry(1, 1, 1, 8)
  function shape(parent, geometry, material, position, scale) {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(...position)
    mesh.scale.set(...scale)
    parent.add(mesh)
    return mesh
  }
  function strut(parent, material, a, b, radius) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b)
    const delta = end.clone().sub(start)
    const part = shape(parent, tube, material, start.lerp(end, .5).toArray(), [radius, delta.length(), radius])
    part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize())
    return part
  }
  const tire = new THREE.TorusGeometry(.232, .078, 8, 20)
  tire.rotateY(Math.PI / 2)
  const disc = new THREE.CylinderGeometry(.19, .19, .045, 16)
  disc.rotateZ(Math.PI / 2)
  const wheels = [-.715, .715].map(z => {
    const turn = new THREE.Group(), roll = new THREE.Group()
    turn.position.set(0, .31, z)
    turn.add(roll)
    detail.add(turn)
    shape(roll, tire, rubber, [0, 0, 0], [1, 1, 1])
    shape(roll, disc, alloy, [0, 0, 0], [1, 1, 1])
    for (let i = 0; i < 3; i++) {
      const spoke = shape(roll, box, steel, [0, 0, 0], [.06, .42, .023])
      spoke.rotation.x = i * Math.PI / 3
    }
    return { turn, roll }
  })
  const engine = shape(detail, box, alloy, [0, .47, -.04], [.38, .33, .49])
  for (const side of [-1, 1]) {
    const x = side * .14
    strut(detail, steel, [x, .31, -.715], [x, 1.04, -.48], .031)
    strut(detail, alloy, [x, .31, .715], [x, .46, -.13], .044)
    strut(detail, paint, [x, .46, -.13], [x, .89, -.43], .035)
    strut(detail, paint, [x, .46, -.13], [x, .77, .4], .034)
    strut(detail, steel, [0, 1.02, -.48], [side * .32, 1.08, -.36], .021)
    strut(detail, rubber, [side * .28, 1.08, -.36], [side * .38, 1.08, -.34], .029)
    shape(detail, round, blinkers[side < 0 ? 0 : 1], [side * .21, .85, .72], [.042,.035,.045])
  }
  strut(detail, steel, [.22, .39, .03], [.22, .49, .88], .056)
  const tank = shape(detail, round, paint, [0, .84, -.19], [.235, .19, .38])
  const seat = shape(detail, round, rubber, [0, .78, .29], [.185, .072, .32])
  shape(detail, round, paint, [0, .75, .6], [.17, .104, .26])
  shape(detail, round, tail, [0, .79, .82], [.115, .04, .034])
  shape(detail, round, alloy, [0, .99, -.56], [.14,.13,.14])
  shape(detail, round, head, [0, .99, -.665], [.115,.105,.035])
  for (const part of [engine, tank, seat]) coarse.add(part.clone())
  for (const { turn } of wheels) shape(coarse, tire, rubber, turn.position.toArray(), [1, 1, 1])
  coarse.visible = false
  return {
    group, detail, coarse, wheels, shadowParts: [tank, engine, seat],
    cabin: { x: 0, y: .82, z: .21 }, eye: { x: 0, y: 1.62, z: .11 },
    showCockpit() {},
    setLamps(front, rear, left, right) {
      head.emissiveIntensity = front
      tail.emissiveIntensity = rear
      blinkers[0].emissiveIntensity = left
      blinkers[1].emissiveIntensity = right
    },
  }
}
