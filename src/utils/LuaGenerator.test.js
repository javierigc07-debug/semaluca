import { describe, it, expect } from 'vitest'
import { generateLua } from './LuaGenerator'

const makeStore = (phases, overrides = {}) => ({
  intersectionType: '4-way',
  hardwareModel: 'DgA3',
  ...overrides,
  globalSettings: {
    globalYellowTime: 3,
    globalRedTime: 2,
    nightModeEnabled: false,
    nightModeStart: 23,
    nightModeEnd: 5,
    nightModeAction: 'blink',
    nightModeGreenTime: 10,
    ...overrides.globalSettings
  },
  phases
})

const phase = (greenTime, ...signals) => ({
  name: 'Fase',
  greenTime,
  signals: signals.map(([lights, type], i) => ({ id: i, lights, type }))
})

// Pasos de la tabla SEQUENCE como { states, duration }
const sequence = lua => {
  const start = lua.indexOf('local SEQUENCE = {')
  const block = lua.slice(start, lua.indexOf('\n}\n', start))
  return [...block.matchAll(/\{ states = \{(.*)\}, duration = (\d+) \}/g)]
    .map(([, states, duration]) => ({ states, duration: Number(duration) }))
}

const redStates = lua => {
  const start = lua.indexOf('RED_STATES = {\n')
  return lua.slice(start, lua.indexOf('}\n', start + 'RED_STATES = {\n'.length) + 1)
}

describe('generateLua - secuencia de fases', () => {
  it('círculo completo: verde, ámbar y rojo con los tiempos globales', () => {
    expect(sequence(generateLua(makeStore([phase(15, ['1', 'Full'])])))).toEqual([
      { states: '[1]={"Green", "StraightGreen"}', duration: 15 },
      { states: '[1]={"Yellow"}', duration: 3 },
      { states: '[1]={"Red"}', duration: 2 }
    ])
  })

  it('flecha izquierda sola lleva rojo protegido y se salta el ámbar', () => {
    expect(sequence(generateLua(makeStore([phase(15, ['1', 'Left'])])))).toEqual([
      { states: '[1]={"GreenArrowLeft", "Red"}', duration: 15 },
      { states: '[1]={"Red"}', duration: 2 }
    ])
  })

  it('flecha junto a un círculo en la misma luz no añade rojo protegido', () => {
    const [green] = sequence(generateLua(makeStore([phase(15, ['1', 'Full'], ['1', 'Left'])])))
    expect(green.states).toContain('"GreenArrowLeft"')
    expect(green.states).not.toContain('"Red"')
  })

  it('varias luces en una señal generan una entrada por luz', () => {
    const [green] = sequence(generateLua(makeStore([phase(10, ['1, 2', 'Straight'])])))
    expect(green.states).toBe('[1]={"StraightGreen", "Green"}, [2]={"StraightGreen", "Green"}')
  })

  it('omite los pasos con duración 0', () => {
    const steps = sequence(generateLua(makeStore([phase(0, ['1', 'Full'])])))
    expect(steps.map(s => s.states)).toEqual(['[1]={"Yellow"}', '[1]={"Red"}'])
  })

  it('sin fases deja un paso vacío para que el bucle no quede en blanco', () => {
    expect(generateLua(makeStore([]))).toContain('{ states = {}, duration = 1 },')
  })
})

describe('generateLua - transición de giro en CTe 05', () => {
  const phases = [phase(10, ['1', 'Left']), phase(20, ['1', 'Straight'])]

  it('parpadea la flecha los últimos 7 segundos y pasa directo al recto', () => {
    const steps = sequence(generateLua(makeStore(phases, { hardwareModel: 'CTe 05' })))
    expect(steps.slice(0, 3)).toEqual([
      { states: '[1]={"GreenArrowLeft", "Red"}', duration: 3 },
      { states: '[1]={"GreenArrowLeft_Blink", "Red"}', duration: 7 },
      { states: '[1]={"StraightGreen", "Green"}', duration: 20 }
    ])
  })

  it('otros controladores mantienen el rojo entre fases y no parpadean', () => {
    const lua = generateLua(makeStore(phases, { hardwareModel: 'DgA3' }))
    expect(sequence(lua).slice(0, 2)).toEqual([
      { states: '[1]={"GreenArrowLeft", "Red"}', duration: 10 },
      { states: '[1]={"Red"}', duration: 2 }
    ])
    expect(lua).not.toContain('_Blink"')
  })

  it('usa la secuencia inicial propia del CTe 05', () => {
    expect(generateLua(makeStore(phases, { hardwareModel: 'CTe 05' }))).toContain('-- Secuencia Inicial (CTe 05)')
    expect(generateLua(makeStore(phases, { hardwareModel: 'DgA3' }))).not.toContain('(CTe 05)')
  })
})

describe('generateLua - estados en rojo', () => {
  it('cada luz usa el rojo de su tipo de señal', () => {
    const red = redStates(generateLua(makeStore([phase(10, ['1', 'Full'], ['2', 'Crosswalk'])])))
    expect(red).toContain('[1]={"Red"}')
    expect(red).toContain('[2]={"DontCross"}')
  })
})

describe('generateLua - modo nocturno', () => {
  const phases = [phase(10, ['1', 'Full']), phase(10, ['2', 'Full']), phase(10, ['3', 'Full'])]

  it('desactivado no genera la comprobación de hora', () => {
    expect(generateLua(makeStore(phases))).not.toContain('isNightMode')
  })

  it('en modo intermitente usa las fases 1 y 2 como avenida principal', () => {
    const lua = generateLua(makeStore(phases, { globalSettings: { nightModeEnabled: true, nightModeStart: 22, nightModeEnd: 6 } }))
    expect(lua).toContain('local s, e = 22, 6')
    expect(lua).toContain('local main_ids = {1, 2}')
    expect(lua).toContain('applyNightBlink()')
  })

  it('en modo verde reducido usa el tiempo nocturno', () => {
    const lua = generateLua(makeStore(phases, {
      globalSettings: { nightModeEnabled: true, nightModeAction: 'green', nightModeGreenTime: 8 }
    }))
    expect(lua).toContain('if isGreenPhase then dur = 8 end')
    expect(lua).not.toContain('applyNightBlink')
  })
})

describe('generateLua - script completo', () => {
  it('cabecera con controlador y tipo de cruce', () => {
    const lua = generateLua(makeStore([phase(10, ['1', 'Full'])], { hardwareModel: 'CTe 05', intersectionType: '3-way' }))
    expect(lua).toContain('-- Controlador: CTe 05')
    expect(lua).toContain('-- Intersección: 3-WAY')
  })

  // Si este snapshot cambia, revisa el diff: es el script que se carga en OpenComputers
  it('plantilla de 4 fases con giros en CTe 05', () => {
    const phases = [
      phase(10, ['1', 'Left'], ['2', 'Left']),
      phase(20, ['1', 'Straight'], ['2', 'Straight']),
      phase(10, ['3', 'Left'], ['4', 'Left']),
      phase(20, ['3', 'Straight'], ['4', 'Straight'])
    ]
    expect(generateLua(makeStore(phases, { hardwareModel: 'CTe 05' }))).toMatchSnapshot()
  })
})
