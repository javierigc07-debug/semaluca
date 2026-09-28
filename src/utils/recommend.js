// Configuración recomendada: una luz vehicular por brazo, con giro a la
// izquierda protegido opcional y semáforos peatonales en cada cebra.
import { getLegs } from './conflicts'

let seq = 0
const sid = () => `rec-${Date.now().toString(36)}-${++seq}`

const LEG_NAMES = { N: 'Norte', S: 'Sur', E: 'Este', W: 'Oeste' }

// Ejes que se mueven juntos en cada tipo de cruce
const AXES = {
  '4-way': [
    { name: 'Norte y Sur', legs: ['N', 'S'], crossing: ['E', 'W'] },
    { name: 'Este y Oeste', legs: ['E', 'W'], crossing: ['N', 'S'] }
  ],
  '3-way': [
    // La avenida pasa de Este a Oeste; solo desde el Oeste se gira a la izquierda (hacia el Norte)
    { name: 'Avenida Este y Oeste', legs: ['W', 'E'], crossing: ['N'], leftFrom: ['W'] },
    { name: 'Calle Norte', legs: ['N'], crossing: ['W', 'E'], leftFrom: [] }
  ]
}

export const RECOMMENDED_TIMES = { through: 15, left: 10, pedestrian: 10 }

/**
 * @param {object} opts
 * @param {string} opts.intersectionType '4-way' | '3-way' | 'custom'
 * @param {boolean} opts.leftTurns fase protegida para el giro a la izquierda
 * @param {'none'|'parallel'|'exclusive'} opts.pedestrians
 * @returns {{ lightsCount, lightApproaches, phases, vehicleIds, pedestrianIds }}
 */
export function recommendConfig({ intersectionType, leftTurns = false, pedestrians = 'none' }) {
  const type = intersectionType === '3-way' ? '3-way' : '4-way'
  const legs = getLegs(type)

  // Vehiculares primero (1..n en el orden de reparto por defecto), después peatonales
  const vehicle = {}
  const pedestrian = {}
  const lightApproaches = {}
  let next = 1
  for (const leg of legs) {
    vehicle[leg] = next
    lightApproaches[next++] = leg
  }
  if (pedestrians !== 'none') {
    for (const leg of legs) {
      pedestrian[leg] = next
      lightApproaches[next++] = leg
    }
  }

  const ids = list => list.map(leg => vehicle[leg]).join(', ')
  const peds = list => list.map(leg => pedestrian[leg]).join(', ')
  const phases = []

  for (const axis of AXES[type]) {
    const leftLegs = axis.leftFrom ?? axis.legs
    if (leftTurns && leftLegs.length) {
      phases.push({
        id: sid(),
        name: `Giro ${leftLegs.map(l => LEG_NAMES[l]).join(' y ')}`,
        greenTime: RECOMMENDED_TIMES.left,
        signals: [{ id: sid(), lights: ids(leftLegs), type: 'Left' }]
      })
    }
    const signals = [{ id: sid(), lights: ids(axis.legs), type: 'Full' }]
    // Los peatones cruzan los brazos que no tienen tráfico en esta fase
    if (pedestrians === 'parallel') signals.push({ id: sid(), lights: peds(axis.crossing), type: 'Crosswalk' })
    phases.push({ id: sid(), name: axis.name, greenTime: RECOMMENDED_TIMES.through, signals })
  }

  if (pedestrians === 'exclusive') {
    phases.push({
      id: sid(),
      name: 'Peatones',
      greenTime: RECOMMENDED_TIMES.pedestrian,
      signals: [{ id: sid(), lights: peds(legs), type: 'Crosswalk' }]
    })
  }

  return {
    lightsCount: next - 1,
    lightApproaches,
    phases,
    vehicleIds: Object.values(vehicle),
    pedestrianIds: Object.values(pedestrian)
  }
}
