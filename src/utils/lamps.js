// Traduce los aspectos de la secuencia (los nombres de estado de la
// traffic_light_card) al color que se dibuja en pantalla.
import { parseLightIds } from './conflicts'

const GREEN_ASPECTS = ['Green', 'StraightGreen', 'GreenArrowLeft', 'GreenArrowRight', 'GreenArrowUTurn', 'Cross']

// Igual que setAll() del Lua: una luz que no está en el paso actual muestra su rojo
export function lampState(step, redStates, id) {
  const aspects = step?.states[id] || [redStates[id] || 'Red']
  const base = aspects.map(a => a.replace(/_Blink$/, ''))
  if (base.some(a => GREEN_ASPECTS.includes(a))) {
    return { color: 'green', blink: aspects.some(a => a.endsWith('_Blink')) }
  }
  if (base.includes('Yellow')) return { color: 'amber', blink: false }
  return { color: 'red', blink: false }
}

// Tipo de señal que se dibuja en la lámpara: el de la fase activa si la luz
// participa en ella, si no el primero que aparezca en el ciclo
export function signalTypeFor(phases, phaseIndex, id) {
  const has = s => parseLightIds(s.lights).includes(Number(id))
  const active = phases[phaseIndex]?.signals?.find(has)
  if (active) return active.type
  for (const phase of phases) {
    const sig = phase?.signals?.find(has)
    if (sig) return sig.type
  }
  return 'Full'
}

// { N: [ids], E: [...], S: [...], W: [...] } a partir del mapa luz → brazo
export function groupBySide(approachMap, keep = () => true) {
  const sides = { N: [], E: [], S: [], W: [] }
  for (const [id, leg] of Object.entries(approachMap)) {
    if (sides[leg] && keep(Number(id))) sides[leg].push(Number(id))
  }
  for (const leg of Object.keys(sides)) sides[leg].sort((a, b) => a - b)
  return sides
}

// Luces que solo se usan como semáforo peatonal en todas las fases
export function pedestrianIds(phases) {
  const types = {}
  for (const phase of phases || []) {
    for (const sig of phase.signals || []) {
      for (const id of parseLightIds(sig.lights)) (types[id] ||= new Set()).add(sig.type)
    }
  }
  return new Set(Object.keys(types).filter(id => types[id].size === 1 && types[id].has('Crosswalk')).map(Number))
}

// Separa las luces vehiculares (van en el carril) de las peatonales (van en la cebra)
export function splitSides(approachMap, phases) {
  const peds = pedestrianIds(phases)
  return {
    vehicle: groupBySide(approachMap, id => !peds.has(id)),
    pedestrian: groupBySide(approachMap, id => peds.has(id))
  }
}

// Pictogramas en unidades de un círculo de radio 10
export const GLYPHS = {
  Straight: 'M0 6.5V-6M-4.2 -1.8L0 -6L4.2 -1.8',
  Left: 'M6.5 0H-6M-1.8 -4.2L-6 0L-1.8 4.2',
  Right: 'M-6.5 0H6M1.8 -4.2L6 0L1.8 4.2',
  UTurn: 'M3 6.5V-1.5A3 3 0 0 0 -3 -1.5V5M-5.8 2.4L-3 5.4L-0.2 2.4',
  Crosswalk: 'M0.6 -3.2L-0.8 2L-3.2 6.4M-0.8 2L2.6 6.4M-3.6 -0.6L0.6 -3.2L3.6 -0.8',
  // Peatón quieto (no cruzar)
  Stand: 'M0 -2.6V3M-1.6 3V7.2M1.6 3V7.2M-1.6 3H1.6M-3 2.2L-3 -1.6L3 -1.6L3 2.2',
  NoLeftTurn: 'M-5.6 -5.6L5.6 5.6',
  NoRightTurn: 'M5.6 -5.6L-5.6 5.6'
}
