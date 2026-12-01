import * as THREE from 'three'

let glowTexture: THREE.Texture | undefined
let shadowTexture: THREE.Texture | undefined

function radialTexture(stops: [number, string][], size = 256) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  for (const [o, col] of stops) grad.addColorStop(o, col)
  g.fillStyle = grad
  g.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Weicher, additiver Lichthof – ersetzt Bloom ohne Post-Processing */
export function glowMap() {
  glowTexture ??= radialTexture([
    [0, 'rgba(255,255,255,1)'],
    [0.12, 'rgba(255,255,255,0.85)'],
    [0.3, 'rgba(255,255,255,0.28)'],
    [0.6, 'rgba(255,255,255,0.06)'],
    [1, 'rgba(255,255,255,0)'],
  ])
  return glowTexture
}

export function shadowMap() {
  shadowTexture ??= radialTexture([
    [0, 'rgba(0,0,0,0.9)'],
    [0.45, 'rgba(0,0,0,0.55)'],
    [1, 'rgba(0,0,0,0)'],
  ])
  return shadowTexture
}

export function makeGlow(color: THREE.ColorRepresentation, size: number, opacity = 1) {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowMap(),
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  sprite.scale.setScalar(size)
  return sprite
}

/** Flache Lichtpfütze / Schatten auf dem (unsichtbaren) Boden */
export function makeFloorDecal(kind: 'shadow' | 'light', width: number, depth: number, color: THREE.ColorRepresentation = '#ffffff') {
  const mat = new THREE.MeshBasicMaterial({
    map: kind === 'shadow' ? shadowMap() : glowMap(),
    color: kind === 'shadow' ? '#000000' : color,
    transparent: true,
    depthWrite: false,
    blending: kind === 'shadow' ? THREE.NormalBlending : THREE.AdditiveBlending,
    toneMapped: false,
    opacity: kind === 'shadow' ? 0.75 : 0.5,
  })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat)
  mesh.rotation.x = -Math.PI / 2
  mesh.renderOrder = kind === 'shadow' ? -1 : 2
  return mesh
}

export type BeamMaterial = THREE.ShaderMaterial & {
  uniforms: {
    uColor: THREE.IUniform<THREE.Color>
    uIntensity: THREE.IUniform<number>
    uLength: THREE.IUniform<number>
  }
}
export type BeamMesh = THREE.Mesh<THREE.CylinderGeometry, BeamMaterial>

/**
 * Volumetrischer Lichtkegel (Scheinwerfer, Prüflampe, Spot).
 * Der Kegel zeigt entlang +Z; Spitze im Ursprung.
 */
export function makeBeam(length: number, radius: number, color: THREE.ColorRepresentation) {
  const geo = new THREE.CylinderGeometry(radius * 0.06, radius, length, 64, 24, true)
  geo.translate(0, -length / 2, 0)
  geo.rotateX(-Math.PI / 2)
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uIntensity: { value: 0 },
      uLength: { value: length },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying float vDist;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = mv.xyz;
        vNormalV = normalize(normalMatrix * normal);
        vDist = position.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uLength;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying float vDist;
      void main() {
        float along = clamp(vDist / uLength, 0.0, 1.0);
        float falloff = pow(1.0 - along, 2.2);
        float edge = abs(dot(normalize(-vViewPos), normalize(vNormalV)));
        float soft = pow(edge, 1.6);
        float a = uIntensity * falloff * soft;
        gl_FragColor = vec4(uColor * a, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.renderOrder = 3
  return mesh as unknown as BeamMesh
}
