import { describe, it, expect } from 'vitest'
import { buildSequence, buildRedStates, LEFT_BLINK_SECONDS } from './sequence'

const settings = { globalYellowTime: 3, globalRedTime: 2, nightModeGreenTime: 10 }
const phase = (greenTime, ...signals) => ({ greenTime, signals: signals.map(([lights, type]) => ({ lights, type })) })
const summary = steps => steps.map(s => `${s.phaseIndex}:${s.kind}:${s.duration}`)

describe('buildSequence', () => {
  it('cada fase produce verde, ámbar y rojo con su índice', () => {
    const steps = buildSequence({ phases: [phase(15, ['1', 'Full']), phase(20, ['2', 'Full'])], hardwareModel: 'DgA3', globalSettings: settings })
    expect(summary(steps)).toEqual(['0:green:15', '0:yellow:3', '0:red:2', '1:green:20', '1:yellow:3', '1:red:2'])
    expect(steps[0].states).toEqual({ 1: ['Green', 'StraightGreen'] })
  })

  it('en CTe 05 el giro que pasa a recto parpadea y no tiene ámbar ni rojo', () => {
    const steps = buildSequence({
      phases: [phase(12, ['1', 'Left']), phase(20, ['1', 'Straight'])],
      hardwareModel: 'CTe 05',
      globalSettings: settings
    })
    expect(summary(steps)).toEqual([
      `0:green:${12 - LEFT_BLINK_SECONDS}`, `0:blink:${LEFT_BLINK_SECONDS}`,
      '1:green:20', '1:yellow:3', '1:red:2'
    ])
    expect(steps[1].states).toEqual({ 1: ['GreenArrowLeft_Blink', 'Red'] })
  })

  it('en CTe 05 con verde corto no hay parpadeo pero sigue sin ámbar', () => {
    const steps = buildSequence({
      phases: [phase(5, ['1', 'Left']), phase(20, ['1', 'Straight'])],
      hardwareModel: 'CTe 05',
      globalSettings: settings
    })
    expect(summary(steps).slice(0, 2)).toEqual(['0:green:5', '1:green:20'])
  })

  it('la duración nocturna es el mínimo entre el verde y el verde nocturno', () => {
    const steps = buildSequence({ phases: [phase(15, ['1', 'Full']), phase(6, ['2', 'Full'])], hardwareModel: 'DgA3', globalSettings: settings })
    expect(steps.map(s => s.nightDuration)).toEqual([10, 3, 2, 6, 3, 2])
  })

  it('sin verde nocturno configurado usa el verde normal', () => {
    const steps = buildSequence({ phases: [phase(15, ['1', 'Full'])], hardwareModel: 'DgA3', globalSettings: { ...settings, nightModeGreenTime: undefined } })
    expect(steps[0].nightDuration).toBe(15)
  })

  it('omite pasos sin luces o con duración 0', () => {
    expect(buildSequence({ phases: [phase(10)], globalSettings: settings })).toEqual([])
    expect(summary(buildSequence({ phases: [phase(10, ['1', 'Full'])], globalSettings: { ...settings, globalRedTime: 0 } })))
      .toEqual(['0:green:10', '0:yellow:3'])
  })
})

describe('buildRedStates', () => {
  it('usa el rojo del tipo de señal; la última aparición de cada luz manda', () => {
    expect(buildRedStates([
      phase(10, ['1', 'Full'], ['2', 'Crosswalk']),
      phase(10, ['3', 'NoLeftTurn'])
    ])).toEqual({ 1: 'Red', 2: 'DontCross', 3: 'NoLeftTurn' })
  })
})
