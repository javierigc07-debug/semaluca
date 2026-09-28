import { describe, it, expect } from 'vitest'
import { recommendConfig } from './recommend'
import { findPhaseConflicts, getLightApproaches } from './conflicts'

const TYPES = ['4-way', '3-way']
const PEDS = ['none', 'parallel', 'exclusive']

const conflictsOf = (type, config) => findPhaseConflicts({
  intersectionType: type,
  phases: config.phases,
  approaches: getLightApproaches({ intersectionType: type, ...config })
})

describe('recommendConfig', () => {
  for (const type of TYPES) {
    for (const leftTurns of [false, true]) {
      for (const pedestrians of PEDS) {
        it(`${type}, giros ${leftTurns}, peatones ${pedestrians}: sin colisiones`, () => {
          const config = recommendConfig({ intersectionType: type, leftTurns, pedestrians })
          expect(conflictsOf(type, config)).toEqual([])
        })
      }
    }
  }

  it('cruce en cruz con peatones: 4 vehiculares y una peatonal por cebra', () => {
    const c = recommendConfig({ intersectionType: '4-way', pedestrians: 'exclusive' })
    expect(c.lightsCount).toBe(8)
    expect(c.lightApproaches).toEqual({ 1: 'N', 2: 'S', 3: 'E', 4: 'W', 5: 'N', 6: 'S', 7: 'E', 8: 'W' })
    expect(c.phases.map(p => p.name)).toEqual(['Norte y Sur', 'Este y Oeste', 'Peatones'])
    expect(c.phases[2].signals).toMatchObject([{ lights: '5, 6, 7, 8', type: 'Crosswalk' }])
  })

  it('peatones en paralelo cruzan los brazos que están en rojo', () => {
    const c = recommendConfig({ intersectionType: '4-way', pedestrians: 'parallel' })
    // Mientras pasan Norte y Sur, se cruzan los brazos Este (7) y Oeste (8)
    expect(c.phases[0].signals[1]).toMatchObject({ lights: '7, 8', type: 'Crosswalk' })
  })

  it('giro protegido antes de cada eje, en la misma luz', () => {
    const c = recommendConfig({ intersectionType: '4-way', leftTurns: true })
    expect(c.phases.map(p => p.signals[0].type)).toEqual(['Left', 'Full', 'Left', 'Full'])
    expect(c.phases[0].signals[0].lights).toBe(c.phases[1].signals[0].lights)
  })

  it('en T solo gira a la izquierda quien viene del Oeste', () => {
    const c = recommendConfig({ intersectionType: '3-way', leftTurns: true })
    expect(c.phases).toHaveLength(3)
    expect(c.phases[0]).toMatchObject({ name: 'Giro Oeste', signals: [{ lights: '1', type: 'Left' }] })
  })
})
