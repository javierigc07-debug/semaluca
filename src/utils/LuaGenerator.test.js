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

// Pasos de la tabla SEQUENCE como { states, duration, night? }
const sequence = lua => {
  const start = lua.indexOf('local SEQUENCE = {')
  const block = lua.slice(start, lua.indexOf('\n}\n', start))
  return [...block.matchAll(/\{ states = \{(.*)\}, duration = (\d+)(?:, night = (\d+))? \}/g)]
    .map(([, states, duration, night]) => ({
      states,
      duration: Number(duration),
      ...(night !== undefined && { night: Number(night) })
    }))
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

  it('también deja el paso vacío si las fases no encienden ninguna luz', () => {
    expect(sequence(generateLua(makeStore([phase(10), phase(10)])))).toEqual([{ states: '', duration: 1 }])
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

  describe('intermitente', () => {
    const blink = (extra = {}, storeOverrides = {}) => generateLua(makeStore(storeOverrides.phases || phases, {
      ...storeOverrides,
      globalSettings: { nightModeEnabled: true, nightModeStart: 22, nightModeEnd: 6, ...extra }
    }))

    it('genera la franja horaria y la avenida Norte - Sur por defecto', () => {
      const lua = blink()
      expect(lua).toContain('local s, e = 22, 6')
      expect(lua).toContain('local main_ids = {1, 2}')
      expect(lua).toContain('applyNightBlink()')
    })

    it('la avenida se elige por brazo, no por el orden de las fases', () => {
      expect(blink({}, { phases: [...phases].reverse() })).toContain('local main_ids = {1, 2}')
    })

    it('usa el eje elegido', () => {
      expect(blink({ nightMainAxis: 'EW' }, { lightsCount: 4 })).toContain('local main_ids = {3, 4}')
    })

    it('en cruce en T la avenida por defecto es Este - Oeste', () => {
      // Reparto en T con 3 luces: 1 Oeste, 2 Este, 3 Norte
      expect(blink({}, { intersectionType: '3-way' })).toContain('local main_ids = {1, 2}')
      expect(blink({ nightMainAxis: 'NS' }, { intersectionType: '3-way' })).toContain('local main_ids = {3}')
    })

    it('respeta la ubicación que haya cambiado el usuario', () => {
      expect(blink({}, { lightApproaches: { 3: 'S' } })).toContain('local main_ids = {1, 2, 3}')
    })
  })

  describe('ciclos rápidos', () => {
    const reduced = (phaseList, nightModeGreenTime, extra = {}) => generateLua(makeStore(phaseList, {
      ...extra,
      globalSettings: { nightModeEnabled: true, nightModeAction: 'reduced', nightModeGreenTime, ...extra.globalSettings }
    }))

    it('cada paso lleva su duración nocturna: el verde se acorta, ámbar y rojo no', () => {
      expect(sequence(reduced([phase(15, ['1', 'Full'])], 8))).toEqual([
        { states: '[1]={"Green", "StraightGreen"}', duration: 15, night: 8 },
        { states: '[1]={"Yellow"}', duration: 3, night: 3 },
        { states: '[1]={"Red"}', duration: 2, night: 2 }
      ])
    })

    it('un rojo largo no se confunde con un verde', () => {
      const steps = sequence(reduced([phase(15, ['1', 'Full'])], 8, { globalSettings: { globalRedTime: 6 } }))
      expect(steps[2]).toEqual({ states: '[1]={"Red"}', duration: 6, night: 6 })
    })

    it('no alarga fases con un verde más corto que el nocturno', () => {
      expect(sequence(reduced([phase(5, ['1', 'Full'])], 8))[0].night).toBe(5)
    })

    it('en CTe 05 el verde total del giro (fijo + parpadeo) es el nocturno', () => {
      const cte = [phase(10, ['1', 'Left']), phase(20, ['1', 'Straight'])]
      const at8 = sequence(reduced(cte, 8, { hardwareModel: 'CTe 05' }))
      expect(at8.slice(0, 2).map(s => s.night)).toEqual([1, 7])
      const at5 = sequence(reduced(cte, 5, { hardwareModel: 'CTe 05' }))
      expect(at5.slice(0, 2).map(s => s.night)).toEqual([0, 5])
    })

    it('el bucle nocturno usa step.night y salta los pasos de 0 segundos', () => {
      const lua = reduced([phase(15, ['1', 'Full'])], 8)
      expect(lua).toContain('local dur = step.night or step.duration')
      expect(lua).toContain('if dur > 0 then')
      expect(lua).not.toContain('isGreenPhase')
      expect(lua).not.toContain('applyNightBlink')
    })

    it('fuera de este modo no se añade la duración nocturna', () => {
      expect(generateLua(makeStore([phase(15, ['1', 'Full'])]))).not.toContain('night =')
    })
  })
})

describe('generateLua - advertencia de colisiones', () => {
  it('añade las colisiones como comentario en la cabecera', () => {
    const lua = generateLua(makeStore([{ name: 'Mal', greenTime: 10, signals: [{ lights: '1', type: 'Full' }, { lights: '3', type: 'Full' }] }]))
    expect(lua).toContain('-- ADVERTENCIA: la configuración tiene posibles colisiones:\n--   Mal: la luz 1 (Norte, recto) choca con la luz 3 (Este, recto).\n')
  })

  it('sin colisiones no añade nada', () => {
    expect(generateLua(makeStore([phase(10, ['1', 'Full'])]))).not.toContain('ADVERTENCIA')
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
