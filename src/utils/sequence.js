// Secuencia de pasos del ciclo de semáforos. Es la única fuente de verdad:
// la usan el generador de Lua y la simulación de la vista de exportación.
import { SIGNAL_TYPES } from './signalTypes'
import { parseLightIds } from './conflicts'

// Segundos que parpadea la flecha izquierda antes de pasar a verde recto (CTe 05)
export const LEFT_BLINK_SECONDS = 7

const ARROW_TYPES = ['Left', 'Right', 'UTurn']
const isThroughType = type => type === 'Full' || type === 'Straight'

function lightsWhere(signals, predicate) {
  const ids = new Set()
  for (const sig of signals) {
    if (predicate(sig.type)) parseLightIds(sig.lights).forEach(id => ids.add(id))
  }
  return ids
}

// { [idLuz]: [aspectos] } para un color de la fase, o null si no enciende nada
function cycleStates(signals, aspectKey, leftToThroughIds = new Set(), isBlinkStep = false) {
  const throughIds = lightsWhere(signals, isThroughType)
  const idToAspects = {}

  for (const sig of signals) {
    // Durante el ámbar solo las señales Full y Straight emiten Yellow.
    // Las flechas y peatones se omiten: setAll() del Lua les pone su RED_STATES.
    if (aspectKey === 'yellow' && !isThroughType(sig.type)) continue

    const typeDef = SIGNAL_TYPES[sig.type] || SIGNAL_TYPES.Full
    for (const id of parseLightIds(sig.lights)) {
      const aspects = (idToAspects[id] ||= new Set())

      let aspect = typeDef[aspectKey]
      if (isBlinkStep && leftToThroughIds.has(id) && sig.type === 'Left' && aspectKey === 'green') {
        aspect += '_Blink'
      }
      aspects.add(aspect)

      if (aspectKey === 'green') {
        if (sig.type === 'Straight') aspects.add('Green')
        if (sig.type === 'Full') aspects.add('StraightGreen')
        // Rojo protegido: las flechas llevan el rojo encendido salvo que la
        // misma luz tenga un recto en esta fase
        if (ARROW_TYPES.includes(sig.type) && !throughIds.has(id)) aspects.add('Red')
      }
    }
  }

  const entries = Object.entries(idToAspects)
  if (entries.length === 0) return null
  return Object.fromEntries(entries.map(([id, aspects]) => [id, [...aspects]]))
}

// Luces con flecha izquierda que en la fase siguiente pasan a recto en la misma luz
function leftTurnsIntoThrough(signals, nextSignals) {
  const nextThrough = lightsWhere(nextSignals, isThroughType)
  return new Set([...lightsWhere(signals, t => t === 'Left')].filter(id => nextThrough.has(id)))
}

// Devuelve los pasos del ciclo:
//   { phaseIndex, kind: 'green' | 'blink' | 'yellow' | 'red', states, duration, nightDuration }
// nightDuration es la duración en el modo nocturno de ciclos rápidos: el verde
// total de cada fase pasa a min(verde, verde nocturno); ámbar y rojo no cambian.
export function buildSequence({ phases = [], hardwareModel, globalSettings = {} }) {
  const { globalYellowTime, globalRedTime, nightModeGreenTime } = globalSettings
  const steps = []

  phases.forEach((phase, phaseIndex) => {
    const signals = phase.signals || []
    const nextSignals = phases[(phaseIndex + 1) % phases.length]?.signals || []
    const leftToThrough = hardwareModel === 'CTe 05' ? leftTurnsIntoThrough(signals, nextSignals) : new Set()
    const skipYellowRed = leftToThrough.size > 0

    const greenTime = phase.greenTime
    const nightGreen = Math.min(greenTime, Number(nightModeGreenTime) || greenTime)

    const push = (kind, states, duration, nightDuration = duration) => {
      if (!states || duration == null || duration <= 0) return
      steps.push({ phaseIndex, kind, states, duration, nightDuration })
    }

    if (skipYellowRed && greenTime > LEFT_BLINK_SECONDS) {
      push('green', cycleStates(signals, 'green', leftToThrough), greenTime - LEFT_BLINK_SECONDS,
        Math.max(0, nightGreen - LEFT_BLINK_SECONDS))
      push('blink', cycleStates(signals, 'green', leftToThrough, true), LEFT_BLINK_SECONDS,
        Math.min(LEFT_BLINK_SECONDS, nightGreen))
    } else {
      push('green', cycleStates(signals, 'green'), greenTime, nightGreen)
    }

    if (!skipYellowRed) {
      push('yellow', cycleStates(signals, 'yellow'), globalYellowTime)
      push('red', cycleStates(signals, 'red'), globalRedTime)
    }
  })

  return steps
}

// Estado de reposo de cada luz (lo que setAll() aplica a las luces que no
// aparecen en el paso actual): el rojo de su tipo de señal
export function buildRedStates(phases = []) {
  const redStates = {}
  for (const phase of phases) {
    for (const sig of phase.signals || []) {
      const typeDef = SIGNAL_TYPES[sig.type] || SIGNAL_TYPES.Full
      for (const id of parseLightIds(sig.lights)) redStates[id] = typeDef.red || 'Red'
    }
  }
  return redStates
}
