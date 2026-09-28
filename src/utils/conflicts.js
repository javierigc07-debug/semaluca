// Modelo de la intersección para detectar movimientos incompatibles dentro de una fase.
//
// Tráfico por la derecha. Cada brazo tiene un carril de entrada y otro de salida.
// Recorriendo el perímetro del cruce en sentido horario quedan en este orden:
//   N_in, N_out, E_in, E_out, S_in, S_out, W_in, W_out
// Un movimiento es una cuerda entre su punto de entrada y su punto de salida:
// dos movimientos se cruzan si sus extremos se intercalan, y convergen si salen
// por el mismo carril.

export const APPROACHES = {
  N: 'Norte',
  E: 'Este',
  S: 'Sur',
  W: 'Oeste'
}

// Sentido horario
const ORDER = ['N', 'E', 'S', 'W']

// Orden en que se reparten las luces por defecto entre los brazos. Coincide con
// el nombre de las fases que crea setIntersectionType (Norte, Sur, Este, Oeste /
// Izquierdo, Derecho, Centro).
const LEGS_BY_TYPE = {
  '4-way': ['N', 'S', 'E', 'W'],
  '3-way': ['W', 'E', 'N'],
  custom: ['N', 'S', 'E', 'W']
}

const MOVEMENT_NAMES = {
  through: 'recto',
  left: 'giro izquierda',
  right: 'giro derecha',
  uturn: 'vuelta en U',
  pedestrian: 'peatones'
}

// Ejes posibles para la avenida principal del modo nocturno intermitente
export const MAIN_AXES = {
  NS: ['N', 'S'],
  EW: ['E', 'W']
}

// En un cruce en T la avenida es la que atraviesa (Este - Oeste)
export function resolveMainAxis(intersectionType, axis) {
  if (MAIN_AXES[axis]) return axis
  return intersectionType === '3-way' ? 'EW' : 'NS'
}

export function getLegs(intersectionType) {
  return LEGS_BY_TYPE[intersectionType] || LEGS_BY_TYPE['4-way']
}

// Brazos en orden de pantalla (N, E, S, O) para los selectores
export function getLegsForDisplay(intersectionType) {
  const legs = getLegs(intersectionType)
  return ORDER.filter(l => legs.includes(l))
}

export function parseLightIds(lights) {
  if (!lights) return []
  return String(lights)
    .split(',')
    .map(l => parseInt(l.trim()))
    .filter(id => !isNaN(id) && id > 0)
}

// Reparte los IDs 1..total en `groups` bloques contiguos; los primeros bloques
// se quedan con el resto de la división.
export function splitIntoGroups(total, groups) {
  const result = Array.from({ length: groups }, () => [])
  if (groups <= 0) return result
  const base = Math.floor(total / groups)
  let remainder = total % groups
  let id = 1
  for (let g = 0; g < groups; g++) {
    const size = base + (remainder > 0 ? 1 : 0)
    if (remainder > 0) remainder--
    for (let k = 0; k < size; k++) result[g].push(id++)
  }
  return result
}

export function getLightCount(lightsCount, phases) {
  let max = Number(lightsCount) || 0
  for (const phase of phases || []) {
    for (const sig of phase.signals || []) {
      for (const id of parseLightIds(sig.lights)) max = Math.max(max, id)
    }
  }
  return max
}

// { [idLuz]: 'N' | 'E' | 'S' | 'W' }. Por defecto las luces se reparten en
// bloques entre los brazos; `lightApproaches` guarda lo que el usuario cambie.
// Las luces del paso 1 (lightsCount) forman un reparto y las que se añaden
// después en las fases con IDs mayores forman otro aparte, para que escribir
// una luz nueva no cambie de brazo a las que ya estaban.
export function getLightApproaches({ intersectionType, lightsCount, phases, lightApproaches = {} }) {
  const legs = getLegs(intersectionType)
  const total = getLightCount(lightsCount, phases)
  const base = Math.max(0, Math.min(Number(lightsCount) || 0, total))
  const groups = splitIntoGroups(base, legs.length)
  const extra = splitIntoGroups(total - base, legs.length)
  const result = {}
  const assign = (ids, g, offset) => {
    for (const rel of ids) {
      const id = rel + offset
      const override = lightApproaches[id]
      result[id] = legs.includes(override) ? override : legs[g]
    }
  }
  groups.forEach((ids, g) => assign(ids, g, 0))
  extra.forEach((ids, g) => assign(ids, g, base))
  return result
}

const idx = leg => ORDER.indexOf(leg)
const opposite = leg => ORDER[(idx(leg) + 2) % 4]
// Desde el brazo Norte (circulando hacia el sur) girar a la izquierda sale por el Este
const leftOf = leg => ORDER[(idx(leg) + 1) % 4]
const rightOf = leg => ORDER[(idx(leg) + 3) % 4]
const inPoint = leg => idx(leg) * 2
const outPoint = leg => idx(leg) * 2 + 1

// Movimientos que habilita una señal en verde. Los giros bajo un círculo completo
// son permisivos: ceden el paso (a los peatones, y el izquierdo además al tráfico
// que viene de frente).
function signalMovements(type, from, legs) {
  const vehicle = (kind, to, permissive = false) =>
    legs.includes(to) ? [{ kind, from, to, permissive }] : []

  switch (type) {
    case 'Full':
      return [
        ...vehicle('through', opposite(from)),
        ...vehicle('left', leftOf(from), true),
        ...vehicle('right', rightOf(from), true)
      ]
    case 'Straight': return vehicle('through', opposite(from))
    case 'Left': return vehicle('left', leftOf(from))
    case 'Right': return vehicle('right', rightOf(from))
    case 'UTurn': return vehicle('uturn', from)
    case 'Crosswalk': return [{ kind: 'pedestrian', leg: from }]
    // NoLeftTurn / NoRightTurn son carteles fijos, no dan paso a nadie
    default: return []
  }
}

function chordsCross(a, b) {
  const lo = Math.min(a[0], a[1])
  const hi = Math.max(a[0], a[1])
  const inside = p => p > lo && p < hi
  return inside(b[0]) !== inside(b[1])
}

function vehiclesConflict(a, b) {
  if (a.from === b.from) return false // salen del mismo brazo, divergen
  if (a.permissive && a.kind === 'left' && b.from === opposite(a.from)) return false
  if (b.permissive && b.kind === 'left' && a.from === opposite(b.from)) return false
  if (a.to === b.to) return true // convergen en el mismo carril de salida
  return chordsCross([inPoint(a.from), outPoint(a.to)], [inPoint(b.from), outPoint(b.to)])
}

function movementsConflict(a, b) {
  const aPed = a.kind === 'pedestrian'
  const bPed = b.kind === 'pedestrian'
  if (aPed && bPed) return false
  if (aPed || bPed) {
    const ped = aPed ? a : b
    const veh = aPed ? b : a
    if (veh.permissive) return false
    return veh.from === ped.leg || veh.to === ped.leg
  }
  return vehiclesConflict(a, b)
}

function describe(m) {
  const leg = m.kind === 'pedestrian' ? m.leg : m.from
  return `${APPROACHES[leg]}, ${MOVEMENT_NAMES[m.kind]}`
}

// Devuelve un mensaje por cada par de luces incompatible en cada fase
export function findPhaseConflicts({ intersectionType, phases, approaches }) {
  const legs = getLegs(intersectionType)
  const errors = []

  ;(phases || []).forEach((phase, index) => {
    const movements = []
    for (const sig of phase.signals || []) {
      for (const light of parseLightIds(sig.lights)) {
        const from = approaches[light]
        if (!from) continue
        for (const m of signalMovements(sig.type, from, legs)) movements.push({ ...m, light })
      }
    }

    const reported = new Set()
    for (let i = 0; i < movements.length; i++) {
      for (let j = i + 1; j < movements.length; j++) {
        const a = movements[i]
        const b = movements[j]
        const pairKey = [a.light, b.light].sort((x, y) => x - y).join('-')
        if (reported.has(pairKey) || !movementsConflict(a, b)) continue
        reported.add(pairKey)
        const phaseName = phase.name || `Fase ${index + 1}`
        errors.push(`${phaseName}: la luz ${a.light} (${describe(a)}) choca con la luz ${b.light} (${describe(b)}).`)
      }
    }
  })

  return errors
}
