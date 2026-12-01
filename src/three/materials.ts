import * as THREE from 'three'

/** Space-Grau/Anthrazit-Metallic mit Klarlack – der Wagenlack */
export function anthracitePaint(params: THREE.MeshPhysicalMaterialParameters = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: '#24272e',
    metalness: 0.58,
    roughness: 0.4,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMapIntensity: 0.9,
    ...params,
  })
}

/** Hochglanz-Schwarz für Dach, Schweller, Spiegelkappen */
export function pianoBlack(params: THREE.MeshPhysicalMaterialParameters = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: '#0c0d12',
    metalness: 0.2,
    roughness: 0.18,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    ...params,
  })
}

export function brushedSteel(params: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ color: '#b9bec8', metalness: 1, roughness: 0.3, ...params })
}

export function signalYellow(params: THREE.MeshPhysicalMaterialParameters = {}) {
  return new THREE.MeshPhysicalMaterial({ color: '#ffd33d', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.1, ...params })
}

export function satinGraphite(params: THREE.MeshPhysicalMaterialParameters = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: '#22243a',
    roughness: 0.42,
    metalness: 0.35,
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
    ...params,
  })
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
