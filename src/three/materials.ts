import * as THREE from 'three'

export const COLORS = {
  porcelain: new THREE.Color('#ece9e3'),
  chalk: new THREE.Color('#d9d3c8'),
  night: new THREE.Color('#191a2c'),
  nightDeep: new THREE.Color('#0b0c1a'),
  graphite: new THREE.Color('#22243a'),
  gold: new THREE.Color('#e9c98f'),
  tuev: new THREE.Color('#3d6bff'),
  warmLight: new THREE.Color('#fff1d6'),
}

/** Porzellan mit Klarlack – der Grundton der ganzen Seite */
export function porcelain(params: THREE.MeshPhysicalMaterialParameters = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: COLORS.porcelain,
    roughness: 0.34,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    sheen: 0.35,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color('#ffffff'),
    ...params,
  })
}

export function satinGraphite(params: THREE.MeshPhysicalMaterialParameters = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: COLORS.graphite,
    roughness: 0.42,
    metalness: 0.35,
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
    ...params,
  })
}

export function champagneMetal(params: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ color: '#cfc6b6', metalness: 1, roughness: 0.26, ...params })
}

export function darkSteel(params: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ color: '#2a2c3c', metalness: 0.8, roughness: 0.38, ...params })
}

export function tintedGlass() {
  return new THREE.MeshPhysicalMaterial({
    color: '#0d0f1f',
    roughness: 0.03,
    metalness: 0.25,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.8,
    transparent: true,
    opacity: 0.94,
  })
}

/** Leuchtende Fläche, deren Helligkeit per emissiveIntensity animiert wird */
export function lamp(color: THREE.ColorRepresentation, intensity = 0) {
  return new THREE.MeshStandardMaterial({
    color: '#111',
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    roughness: 0.3,
    toneMapped: false,
  })
}
