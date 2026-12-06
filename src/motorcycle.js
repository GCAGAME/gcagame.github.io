import * as THREE from 'three'
import { motorcycleMeshes } from './motorcycle-meshes.js'

// Every bike shares its geometry. Finishes and lamp states belong to the individual vehicle.
const geometries = new Map()
function geometry(name) {
  if (geometries.has(name)) return geometries.get(name)
  const [vertices, indices, groups] = motorcycleMeshes[name]
  const unpack = value => Uint8Array.from(atob(value), letter => letter.charCodeAt(0))
  const data = unpack(vertices), view = new DataView(data.buffer)
  const count = data.length / 12
  const positions = new Float32Array(count * 3), normals = new Int8Array(count * 3)
  const colors = new Float32Array(count * 3), sample = new THREE.Color()
  for (let i = 0; i < count; i++) {
    const base = i * 12
    for (let j = 0; j < 3; j++) {
      positions[i * 3 + j] = view.getInt16(base + j * 2, true) / 8192
      normals[i * 3 + j] = view.getInt8(base + 6 + j)
    }
    sample.setRGB(data[base + 9] / 255, data[base + 10] / 255, data[base + 11] / 255, THREE.SRGBColorSpace)
    sample.toArray(colors, i * 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(normals, 3, true))
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(unpack(indices).buffer), 1))
  for (const [start, size, material] of groups) g.addGroup(start, size, material)
  geometries.set(name, g)
  return g
}

let instrumentFace
function dialTexture() {
  if (instrumentFace || typeof document === 'undefined') return instrumentFace || null
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#182023'
  ctx.fillRect(0, 0, 256, 256)
  ctx.translate(128, 128)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 20px sans-serif'
  for (let i = 0; i <= 40; i++) {
    const angle = -2.25 + i * .1125
    ctx.save()
    ctx.rotate(angle)
    ctx.fillStyle = i >= 34 ? '#e18b62' : '#eee8d3'
    ctx.fillRect(-1.5, -117, 3, i % 5 ? 6 : 13)
    ctx.restore()
    if (i % 5 === 0) ctx.fillText(String(5 * i), Math.sin(angle) * 85, -Math.cos(angle) * 85)
  }
  ctx.fillStyle = '#bac7c5'
  ctx.font = '14px sans-serif'
  ctx.fillText('km/h', 0, 46)
  instrumentFace = new THREE.CanvasTexture(canvas)
  instrumentFace.colorSpace = THREE.SRGBColorSpace
  return instrumentFace
}

let sideGraphic
function fairingFinish(color) {
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: .40, roughness: .29,
    clearcoat: .95, clearcoatRoughness: .17 })
  if (typeof document === 'undefined') return paint
  if (!sideGraphic) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#dde0d9'
    ctx.font = 'italic bold 53px sans-serif'
    ctx.fillText('KESTREL', 22, 72)
    ctx.fillStyle = '#cfb38b'
    ctx.fillRect(25, 84, 248, 4)
    ctx.font = 'italic bold 47px sans-serif'
    ctx.fillText('650', 297, 78)
    sideGraphic = new THREE.CanvasTexture(canvas)
    sideGraphic.colorSpace = THREE.SRGBColorSpace
  }
  paint.onBeforeCompile = shader => {
    shader.uniforms.sideGraphic = { value: sideGraphic }
    shader.vertexShader = 'varying vec3 bikePosition; varying float flank;\n' +
      shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nbikePosition = position; flank = abs(normal.x);')
    shader.fragmentShader = 'varying vec3 bikePosition; varying float flank; uniform sampler2D sideGraphic;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        // Satin lower fairing with a narrow coachline under the clear lacquer.
        float edge = bikePosition.y - .46 + .18 * bikePosition.z;
        float side = smoothstep(.4, .77, flank);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.033,.043,.049), side * (1. - smoothstep(-.006,.006,edge)));
        float stripe = 1. - smoothstep(.002,.006,abs(edge - .018));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.48,.44,.35), side * stripe);
        vec2 uv = vec2(.5 - sign(bikePosition.x)*(bikePosition.z+.37)/.36,
                       .5 + (bikePosition.y-.665)/.105);
        if (all(greaterThan(uv,vec2(0.))) && all(lessThan(uv,vec2(1.)))) {
          vec4 ink = texture2D(sideGraphic,uv);
          diffuseColor.rgb = mix(diffuseColor.rgb,ink.rgb,ink.a * side);
        }`)
  }
  return paint
}

// Grooves follow the circumference as each wheel spins. Fade fine detail at distance.
function tyreFinish() {
  const tyre = new THREE.MeshStandardMaterial({color: 0x272829, roughness: .86})
  tyre.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 tyrePoint;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\ntyrePoint = position;')
    shader.fragmentShader = 'varying vec3 tyrePoint;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', `
        #include <color_fragment>
        float phase = atan(tyrePoint.y,tyrePoint.z) * (36. / 6.2831853) + abs(tyrePoint.x) * 9.;
        float width = max(.02, fwidth(phase));
        float tread = (1.-smoothstep(.025,.045+width,abs(fract(phase)-.5)))
          * smoothstep(.012,.032,abs(tyrePoint.x)) * smoothstep(.245,.29,length(tyrePoint.yz));
        diffuseColor.rgb *= 1. - .62 * tread * (1.-smoothstep(.15,.55,width));`)
  }
  return tyre
}

export function makeMotorcycle(color = 0x177b7b) {
  const paint = fairingFinish(color)
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .36, metalness: .61 })
  const rubber = new THREE.MeshStandardMaterial({color: 0x2d3031, roughness: .83})
  const screen = new THREE.MeshPhysicalMaterial({color: 0x799197, roughness: .12, clearcoat: .85,
    transparent: true, opacity: .37, side: THREE.DoubleSide, depthWrite: false})
  const lamp = (color, emissive) => new THREE.MeshStandardMaterial({color, emissive, roughness: .2, metalness: .16})
  const head = lamp(0xbfcdd1, 0xffe7bc), tail = lamp(0xac241a, 0xff2416)
  const mirror = new THREE.MeshPhysicalMaterial({color: 0xa1b2ba, roughness: .10,
    metalness: .83, clearcoat: 1})
  const materials = [paint, metal, rubber, screen, tail, head, mirror]
  const wheelMaterials = [...materials]
  wheelMaterials[2] = tyreFinish()
  const mesh = name => {
    const part = new THREE.Mesh(geometry(name), name.endsWith('Wheel') ? wheelMaterials : materials)
    part.name = name
    part.receiveShadow = true
    return part
  }
  const group = new THREE.Group(), detail = new THREE.Group()
  group.name = 'Kestrel 650'
  const frame = mesh('frame'), fork = mesh('fork'), coarse = mesh('distant')
  coarse.visible = false
  group.add(detail, coarse)
  detail.add(frame)
  const wheels = ['frontWheel', 'rearWheel'].map((name, index) => {
    const turn = new THREE.Group(), roll = mesh(name)
    if (index === 0) {
      turn.name = 'Steering yoke'
      turn.position.set(0, 1.01, -.51)
      turn.add(fork)
      roll.position.set(0, -.70, -.205)
    } else turn.position.set(0, .31, .715)
    turn.add(roll)
    detail.add(turn)
    return { turn, roll }
  })

  const gauge = new THREE.Group()
  gauge.position.set(0, 1.055, -.65)
  gauge.rotation.x = -.8
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(.077, .073, .03, 40), rubber)
  bezel.rotation.x = Math.PI / 2
  const face = new THREE.Mesh(new THREE.CircleGeometry(.068, 48),
    new THREE.MeshBasicMaterial({map: dialTexture(), color: 0xf2eee2}))
  face.position.z = .016
  const needle = new THREE.Group()
  const pointer = new THREE.Mesh(new THREE.BoxGeometry(.0028, .051, .0015),
    new THREE.MeshBasicMaterial({color: 0xe58759}))
  pointer.position.set(0, .022, .018)
  needle.add(pointer)
  gauge.add(bezel, face, needle)
  detail.add(gauge)
  const blinkers = [-1, 1].map(side => {
    const lens = lamp(0xbf711f, 0xff8819)
    for (const [x,y,z] of [[.244,.691,-.497],[.147,.845,.876]]) {
      const signal = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), lens)
      signal.scale.set(.026,.013,.022)
      signal.position.set(side*x,y,z)
      detail.add(signal)
    }
    return lens
  })
  return {
    group, detail, coarse, wheels, shadowParts: [frame, fork, ...wheels.map(w => w.roll)],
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
