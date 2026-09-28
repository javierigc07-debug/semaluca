import { describe, it, expect } from 'vitest'
import {
  splitIntoGroups,
  getLightApproaches,
  getLightCount,
  parseLightIds,
  findPhaseConflicts
} from './conflicts'

const phase = (name, ...signals) => ({
  name,
  signals: signals.map(([lights, type]) => ({ lights, type }))
})

const conflicts = (intersectionType, phases, { lightsCount = 4, lightApproaches = {} } = {}) => {
  const approaches = getLightApproaches({ intersectionType, lightsCount, phases, lightApproaches })
  return findPhaseConflicts({ intersectionType, phases, approaches })
}

describe('utilidades de luces', () => {
  it('parsea listas de IDs ignorando basura', () => {
    expect(parseLightIds('1, 3,,x, 0, 12')).toEqual([1, 3, 12])
    expect(parseLightIds('')).toEqual([])
    expect(parseLightIds(undefined)).toEqual([])
  })

  it('reparte en bloques contiguos dando el resto a los primeros', () => {
    expect(splitIntoGroups(6, 4)).toEqual([[1, 2], [3, 4], [5], [6]])
    expect(splitIntoGroups(2, 4)).toEqual([[1], [2], [], []])
  })

  it('cuenta luces usadas en fases aunque superen lightsCount', () => {
    expect(getLightCount(4, [phase('A', ['7', 'Full'])])).toBe(7)
    expect(getLightCount('', [])).toBe(0)
  })
})

describe('getLightApproaches', () => {
  it('reparte por defecto en N, S, E, O para 4 vías', () => {
    expect(getLightApproaches({ intersectionType: '4-way', lightsCount: 4, phases: [] }))
      .toEqual({ 1: 'N', 2: 'S', 3: 'E', 4: 'W' })
  })

  it('reparte en O, E, N para cruce en T', () => {
    expect(getLightApproaches({ intersectionType: '3-way', lightsCount: 4, phases: [] }))
      .toEqual({ 1: 'W', 2: 'W', 3: 'E', 4: 'N' })
  })

  it('respeta los cambios del usuario', () => {
    expect(getLightApproaches({ intersectionType: '4-way', lightsCount: 4, phases: [], lightApproaches: { 3: 'S' } })[3])
      .toBe('S')
  })

  it('las luces añadidas en las fases no mueven a las del paso 1', () => {
    const phases = [{ signals: [{ type: 'Crosswalk', lights: '5, 6, 7, 8' }] }]
    expect(getLightApproaches({ intersectionType: '4-way', lightsCount: 4, phases }))
      .toEqual({ 1: 'N', 2: 'S', 3: 'E', 4: 'W', 5: 'N', 6: 'S', 7: 'E', 8: 'W' })
  })

  it('ignora brazos que no existen en el tipo de cruce', () => {
    expect(getLightApproaches({ intersectionType: '3-way', lightsCount: 3, phases: [], lightApproaches: { 1: 'S' } })[1])
      .toBe('W')
  })
})

describe('findPhaseConflicts - 4 vías', () => {
  it('2 fases básica (N/S y E/O con círculo) no tiene conflictos', () => {
    expect(conflicts('4-way', [
      phase('NS', ['1', 'Full'], ['2', 'Full']),
      phase('EO', ['3', 'Full'], ['4', 'Full'])
    ])).toEqual([])
  })

  it('el orden de las fases no cambia el resultado', () => {
    expect(conflicts('4-way', [phase('EO', ['3, 4', 'Full']), phase('NS', ['1, 2', 'Full'])])).toEqual([])
  })

  it('Norte y Este en verde a la vez es una colisión', () => {
    expect(conflicts('4-way', [phase('Mal', ['1', 'Full'], ['3', 'Full'])]))
      .toEqual(['Mal: la luz 1 (Norte, recto) choca con la luz 3 (Este, recto).'])
  })

  it('4 fases con giros protegidos no tiene conflictos', () => {
    expect(conflicts('4-way', [
      phase('Giro NS', ['1', 'Left'], ['2', 'Left']),
      phase('Recto NS', ['1', 'Straight'], ['2', 'Straight']),
      phase('Giro EO', ['3', 'Left'], ['4', 'Left']),
      phase('Recto EO', ['3', 'Straight'], ['4', 'Straight'])
    ])).toEqual([])
  })

  it('giro protegido Norte con Sur en círculo es una colisión', () => {
    expect(conflicts('4-way', [phase('X', ['1', 'Left'], ['2', 'Full'])]))
      .toEqual(['X: la luz 1 (Norte, giro izquierda) choca con la luz 2 (Sur, recto).'])
  })

  it('giro adelantado junto a su propio recto es compatible', () => {
    expect(conflicts('4-way', [phase('X', ['1', 'Left'], ['1', 'Straight'])])).toEqual([])
  })

  it('flecha derecha converge con el recto que sale por el mismo brazo', () => {
    // Norte girando a la derecha sale por el Oeste, igual que el recto del Este
    expect(conflicts('4-way', [phase('X', ['1', 'Right'], ['3', 'Straight'])])).toHaveLength(1)
  })

  it('vuelta en U converge con el recto que viene de frente', () => {
    expect(conflicts('4-way', [phase('X', ['1', 'UTurn'], ['2', 'Straight'])])).toHaveLength(1)
  })

  it('peatones en un brazo paralelo al tráfico son compatibles', () => {
    expect(conflicts('4-way', [phase('X', ['1, 2', 'Full'], ['3', 'Crosswalk'])])).toEqual([])
  })

  it('peatones cruzando el brazo por el que pasa el tráfico es una colisión', () => {
    expect(conflicts('4-way', [phase('X', ['1, 2', 'Full'], ['3', 'Crosswalk'])], { lightApproaches: { 3: 'N' } }))
      .toHaveLength(2)
  })

  it('los carteles de prohibido girar no cuentan como movimiento', () => {
    expect(conflicts('4-way', [phase('X', ['1', 'Full'], ['3', 'NoLeftTurn'], ['4', 'NoRightTurn'])])).toEqual([])
  })

  it('cambiar la ubicación de una luz cambia el resultado', () => {
    expect(conflicts('4-way', [phase('X', ['1', 'Full'], ['3', 'Full'])], { lightApproaches: { 3: 'S' } })).toEqual([])
  })

  it('informa una sola vez por cada par de luces', () => {
    expect(conflicts('4-way', [phase('X', ['1', 'Full'], ['3', 'Full'], ['3', 'Left'])])).toHaveLength(1)
  })

  it('usa "Fase N" si la fase no tiene nombre', () => {
    expect(conflicts('4-way', [phase('', ['1', 'Full'], ['3', 'Full'])])[0]).toMatch(/^Fase 1:/)
  })
})

describe('findPhaseConflicts - cruce en T y personalizado', () => {
  it('la avenida (Oeste + Este) en verde no tiene conflictos', () => {
    expect(conflicts('3-way', [phase('Av', ['1, 2', 'Full']), phase('Centro', ['3', 'Full'])], { lightsCount: 3 }))
      .toEqual([])
  })

  it('centro y avenida a la vez es una colisión', () => {
    expect(conflicts('3-way', [phase('X', ['1', 'Full'], ['3', 'Full'])], { lightsCount: 3 }).length)
      .toBeGreaterThan(0)
  })

  it('el cruce personalizado también se valida', () => {
    expect(conflicts('custom', [phase('X', ['1', 'Full'], ['3', 'Full'])])).toHaveLength(1)
  })
})
