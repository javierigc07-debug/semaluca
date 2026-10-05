import { describe, it, expect } from 'vitest'
import { buildSequence } from './sequence'
import { generateLua } from './LuaGenerator'
import {
  headClass, runRemaining, counterPreview, counterWarnings, activeCounters,
  generateCountersConfig, MAX_COUNTERS
} from './counters'

const phase = (greenTime, ...signals) => ({
  name: 'Fase',
  greenTime,
  signals: signals.map(([lights, type], i) => ({ id: i, lights, type }))
})

// Intersección CTe 05 de referencia: ciclo de 91,5 s
const cte05 = (counters = []) => ({
  intersectionType: '4-way',
  hardwareModel: 'CTe 05',
  globalSettings: {
    globalYellowTime: 4,
    globalRedTime: 0.5,
    nightModeEnabled: false,
    nightModeAction: 'blink',
    nightModeGreenTime: 10
  },
  phases: [
    phase(20, ['1, 2', 'Left']),
    phase(27, ['1, 2', 'Full']),
    phase(23, ['3', 'Left'], ['3', 'Full']),
    phase(8, ['4', 'Full'], ['4', 'Left'])
  ],
  counters
})

const counter = (name, head, label = '') => ({ id: name, name, head, label })

// Valores con los que arranca cada clase, como { paso: [clase, valor] }
const starts = (steps, head) => Object.fromEntries(
  counterPreview(steps, head)
    .filter((row, i) => row.restarts || i === 0)
    .map(row => [row.step, [row.cls, row.value]])
)

describe('headClass', () => {
  const step = states => ({ states, duration: 1 })

  it('verde con Green, StraightGreen o Cross; ámbar con Yellow', () => {
    expect(headClass(step({ 1: ['Green', 'StraightGreen'] }), 1)).toBe('green')
    expect(headClass(step({ 1: ['Cross'] }), 1)).toBe('green')
    expect(headClass(step({ 1: ['Yellow'] }), 1)).toBe('yellow')
  })

  it('ignora el sufijo _Blink', () => {
    expect(headClass(step({ 1: ['Green_Blink'] }), 1)).toBe('green')
    expect(headClass(step({ 1: ['Yellow_Blink'] }), 1)).toBe('yellow')
  })

  it('las flechas no cuentan como verde mientras siga el rojo', () => {
    expect(headClass(step({ 1: ['GreenArrowLeft', 'Red'] }), 1)).toBe('red')
    expect(headClass(step({ 1: ['GreenArrowRight_Blink', 'Red'] }), 1)).toBe('red')
  })

  it('rojo si el semáforo no aparece, DontCross o ALL_RED', () => {
    expect(headClass(step({ 2: ['Green'] }), 1)).toBe('red')
    expect(headClass(step({ 1: ['DontCross'] }), 1)).toBe('red')
    expect(headClass(step('ALL_RED'), 1)).toBe('red')
  })
})

describe('contadores con la secuencia de CTe 05', () => {
  const steps = buildSequence(cte05())

  it('la secuencia dura 91,5 s en 11 pasos', () => {
    expect(steps).toHaveLength(11)
    expect(steps.reduce((t, s) => t + s.duration, 0)).toBe(91.5)
  })

  it('A (semáforo 1) arranca con 20, 27, 4 y 61', () => {
    expect(starts(steps, 1)).toEqual({
      1: ['red', 20], // flecha: primer ciclo
      3: ['green', 27],
      4: ['yellow', 4],
      5: ['red', 61] // 60,5 s
    })
  })

  it('B (semáforo 3) arranca con 52, 23, 4 y 65', () => {
    expect(starts(steps, 3)).toEqual({
      1: ['red', 52], // 51,5 s: primer ciclo
      6: ['green', 23],
      7: ['yellow', 4],
      8: ['red', 65] // 64,5 s
    })
  })

  it('C (semáforo 4) funciona igual', () => {
    expect(starts(steps, 4)).toEqual({
      1: ['red', 79], // 79 s: primer ciclo
      9: ['green', 8],
      10: ['yellow', 4],
      11: ['red', 80]
    })
  })

  it('el rojo de A no se reinicia entre los pasos 6 a 11, 1 y 2', () => {
    const rows = counterPreview(steps, 1)
    const continuing = rows.filter(r => !r.restarts).map(r => r.step)
    expect(continuing).toEqual([1, 2, 6, 7, 8, 9, 10, 11])
    expect(runRemaining(steps, 4, 1)).toBe(60.5)
  })

  it('cambiar la secuencia recalcula los valores sin números fijos', () => {
    const longer = buildSequence({ ...cte05(), globalSettings: { ...cte05().globalSettings, globalYellowTime: 5 } })
    expect(starts(longer, 1)[4]).toEqual(['yellow', 5])
  })
})

describe('counterWarnings', () => {
  it('sin avisos con la configuración de referencia', () => {
    expect(counterWarnings(cte05([counter('A', 1), counter('B', 3)]))).toEqual([])
  })

  it('avisa si el semáforo seguido no existe', () => {
    expect(counterWarnings(cte05([counter('A', 9)]))).toEqual([
      'El contador A sigue al semáforo 9, que no existe en el programa.'
    ])
  })

  it('avisa si el semáforo nunca cambia de clase', () => {
    const store = cte05([counter('A', 1)])
    store.phases = [phase(10, ['1', 'Left'])] // flecha + rojo, luego rojo: siempre rojo
    expect(counterWarnings(store)).toEqual([
      'El semáforo 1 (contador A) nunca cambia de color en el ciclo: el contador no tendría qué contar.'
    ])
  })

  it('avisa si la secuencia está vacía', () => {
    const store = cte05([counter('A', 1)])
    store.phases = []
    expect(counterWarnings(store)).toEqual(['La secuencia está vacía: los contadores no tendrían nada que contar.'])
  })

  it('avisa si la cuenta pasa de 99 s', () => {
    const store = cte05([counter('A', 1)])
    store.phases = [phase(120, ['1', 'Full']), phase(10, ['2', 'Full'])]
    expect(counterWarnings(store)[0]).toContain('solo muestra hasta 99')
  })

  it('un peatonal sí cambia de clase', () => {
    const store = cte05([counter('A', 5)])
    store.phases = [phase(20, ['1', 'Full']), phase(10, ['5', 'Crosswalk'])]
    expect(counterWarnings(store)).toEqual([])
  })
})

describe('activeCounters', () => {
  it('descarta los que no tienen semáforo y respeta el límite', () => {
    const many = ['A', 'B', 'C', 'D'].map((n, i) => counter(n, i + 1))
    expect(activeCounters({ counters: [counter('A', null), ...many] }).map(c => c.name)).toEqual(['A', 'B', 'C'])
    expect(MAX_COUNTERS).toBe(3)
  })
})

describe('generateLua con contadores', () => {
  const counters = [counter('A', 1, 'Fases 1 y 2'), counter('B', 3, 'Fase 3')]
  const lua = generateLua(cte05(counters))

  it('incluye COUNTERS con listas vacías y la etiqueta como comentario', () => {
    expect(lua).toContain('local COUNTERS = {\n  A = { screen = {}, head = 1 },  -- Fases 1 y 2\n  B = { screen = {}, head = 3 },  -- Fase 3\n}')
    expect(lua).not.toMatch(/screen = "/)
  })

  it('clasifica Cross como verde y deja las flechas fuera', () => {
    expect(lua).toContain('base == "Green" or base == "StraightGreen" or base == "Cross"')
    expect(lua).not.toContain('GreenArrow" then return "green"')
  })

  it('usa el reloj computer.uptime y no os.sleep(1) para contar', () => {
    expect(lua).toContain('local computer = require("computer")')
    expect(lua).toContain('computer.uptime()')
    expect(lua).toContain('startCounters(i, cursor)')
  })

  it('apaga las pantallas antes del arranque y en el manejo de errores', () => {
    expect(lua.indexOf('blankCounters()\n')).toBeLessThan(lua.indexOf('-- Secuencia Inicial'))
    expect(lua).toContain('if not success then\n  blankCounters()')
  })

  it('el GPU y la configuración no pueden tumbar el script', () => {
    expect(lua).toContain('component.isAvailable("gpu") and component.gpu or nil')
    expect(lua).toContain('pcall(setupCounters)')
  })

  it('no incluye direcciones de pantallas', () => {
    expect(lua).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/)
  })

  it('sin contadores no cambia nada: ni computer ni bloque', () => {
    const plain = generateLua(cte05([]))
    expect(plain).not.toContain('COUNTERS')
    expect(plain).not.toContain('computer')
    expect(plain).not.toContain('blankCounters')
  })

  it('en modo nocturno apaga las pantallas, sea intermitente o de ciclos rápidos', () => {
    for (const nightModeAction of ['blink', 'reduced']) {
      const store = cte05(counters)
      store.globalSettings = { ...store.globalSettings, nightModeEnabled: true, nightModeStart: 23, nightModeEnd: 5, nightModeAction }
      const night = generateLua(store)
      expect(night).toContain('if isNightMode() then\n      if cursor then blankCounters(); cursor = nil end')
      expect(night).toContain('    else\n      if not cursor then cursor = computer.uptime() end')
    }
  })

  it('una cuenta atrasada por lag desplaza las cuentas en curso', () => {
    expect(lua).toContain('shiftCounters(now0 - cursor); cursor = now0')
  })
})

describe('generateCountersConfig', () => {
  it('queda vacío sin contadores', () => {
    expect(generateCountersConfig(cte05([]))).toBe('')
  })

  it('genera una pregunta por contador con su etiqueta', () => {
    const lua = generateCountersConfig(cte05([counter('A', 1, 'Fases 1 y 2'), counter('B', 3)]))
    expect(lua).toContain('new.A = choose("Contador A (Fases 1 y 2)")')
    expect(lua).toContain('new.B = choose("Contador B")')
  })

  it('escapa comillas y saltos de línea de la etiqueta', () => {
    const lua = generateCountersConfig(cte05([counter('A', 1, 'Av. "Norte"\\\nSur')]))
    expect(lua).toContain('new.A = choose("Contador A (Av. \\"Norte\\"\\\\ Sur)")')
  })
})
