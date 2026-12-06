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
  const tire = new THREE.TorusGeometry(.242, .068, 10, 28)
  tire.rotateY(Math.PI / 2)
  const rim = new THREE.TorusGeometry(.197, .018, 6, 24)
  rim.rotateY(Math.PI / 2)
  const disc = new THREE.CylinderGeometry(1, 1, 1, 24)
  disc.rotateZ(Math.PI / 2)
  // The upper yoke carries the entire front assembly. Wheel spin stays local to the axle.
  const wheels = [-.715, .715].map((z, index) => {
    const turn = new THREE.Group(), roll = new THREE.Group()
    turn.position.set(0, index === 0 ? 1.01 : .31, index === 0 ? -.51 : z)
    roll.position.set(0, .31 - turn.position.y, z - turn.position.z)
    turn.add(roll)
    detail.add(turn)
    shape(roll, tire, rubber, [0, 0, 0], [1, 1, 1])
    shape(roll, rim, steel, [0, 0, 0], [1, 1, 1])
    shape(roll, disc, steel, [0, 0, 0], [.09, .045, .045])
    shape(roll, disc, alloy, [.062, 0, 0], [.012, .12, .12])
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5
      strut(roll, alloy, [0, .03 * Math.cos(a), .03 * Math.sin(a)],
        [0, .195 * Math.cos(a + .22), .195 * Math.sin(a + .22)], .014)
    }
    return { turn, roll }
  })
  const front = wheels[0].turn
  front.name = 'Steering yoke'
  const gauge = new THREE.Group()
  gauge.position.set(0, .122, -.067)
  gauge.rotation.x = -.6
  front.add(gauge)
  const instrument = new THREE.MeshStandardMaterial({ color: 0xd4decf, emissive: 0x30372c })
  shape(gauge, round, alloy, [0, 0, 0], [.104, .093, .034])
  shape(gauge, round, instrument, [0, 0, .018], [.088, .078, .02])
  for (let tick = 0; tick <= 8; tick++) {
    const angle = -2.25 + tick * .5625
    const mark = shape(gauge, box, rubber, [.072 * Math.sin(angle), .061 * Math.cos(angle), .036],
      [.006, tick % 2 ? .009 : .014, .003])
    mark.rotation.z = -angle
  }
  const needle = new THREE.Group()
  gauge.add(needle)
  strut(needle, tail, [0, 0, .041], [0, .058, .041], .0035)
  const engine = shape(detail, box, alloy, [0, .47, -.04], [.38, .33, .49])
  for (const side of [-1, 1]) {
    const x = side * .14
    strut(front, alloy, [x, -.70, -.205], [x, -.37, -.109], .037)
    strut(front, steel, [x, -.37, -.109], [x, .018, .005], .027)
    strut(front, steel, [0, .02, .012], [side * .28, .097, .046], .024)
    strut(front, rubber, [side * .28, .097, .046], [side * .395, .102, .065], .029)
    strut(front, steel, [side * .28, .092, .04], [side * .38, .079, -.02], .009)
    strut(front, alloy, [side * .25, .09, .036], [side * .345, .248, -.065], .011)
    shape(front, round, alloy, [side * .36, .254, -.067], [.069, .045, .023])
    shape(front, round, steel, [side * .36, .254, -.051], [.058, .034, .012])
    strut(detail, alloy, [x, .31, .715], [x, .46, -.13], .044)
    strut(detail, paint, [x, .46, -.13], [x, .89, -.43], .035)
    strut(detail, paint, [x, .46, -.13], [x, .77, .4], .034)
    shape(detail, round, blinkers[side < 0 ? 0 : 1], [side * .21, .85, .72], [.042,.035,.045])
  }
  strut(detail, steel, [.22, .39, .03], [.22, .49, .88], .056)
  for (let i = 0; i < 4; i++)
    shape(detail, box, steel, [0, .44 + .045 * i, -.1], [.408, .014, .23])
  strut(detail, alloy, [.22, .49, .55], [.22, .54, .88], .078)
  shape(front, round, paint, [0, -.38, -.209], [.096, .025, .226])
  const tank = shape(detail, round, paint, [0, .84, -.19], [.235, .19, .38])
  shape(detail, round, steel, [0, 1.027, -.23], [.045, .009, .045])
  const seat = shape(detail, round, rubber, [0, .78, .29], [.185, .072, .32])
  shape(detail, round, paint, [0, .75, .6], [.17, .104, .26])
  shape(detail, round, tail, [0, .79, .82], [.115, .04, .034])
  shape(front, round, alloy, [0, -.02, -.05], [.14,.13,.14])
  shape(front, round, head, [0, -.02, -.155], [.115,.105,.035])
  for (const part of [engine, tank, seat]) coarse.add(part.clone())
  for (const z of [-.715, .715]) shape(coarse, tire, rubber, [0, .31, z], [1, 1, 1])
  coarse.visible = false
  return {
    group, detail, coarse, wheels, shadowParts: [tank, engine, seat],
    cabin: { x: 0, y: .82, z: .21 }, eye: { x: 0, y: 1.58, z: .32 },
    showCockpit(visible, vehicle) {
      if (visible) needle.rotation.z = 2.25 - 4.5 * Math.min(1, Math.abs(vehicle.speed) * 3.6 / 200)
    },
    setLamps(front, rear, left, right) {
      head.emissiveIntensity = front
      tail.emissiveIntensity = rear
      blinkers[0].emissiveIntensity = left
      blinkers[1].emissiveIntensity = right
    },
  }
}
