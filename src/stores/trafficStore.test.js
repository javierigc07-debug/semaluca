import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useTrafficStore } from './trafficStore'

const signalsOf = store => store.phases.map(p => p.signals.map(s => `${s.type}:${s.lights}`))

describe('trafficStore', () => {
  let store

  beforeEach(() => {
    const data = {}
    vi.stubGlobal('localStorage', {
      getItem: key => data[key] ?? null,
      setItem: (key, value) => { data[key] = String(value) },
      removeItem: key => { delete data[key] }
    })
    setActivePinia(createPinia())
    store = useTrafficStore()
    store.presets = store.getDefaultPresets()
  })

  describe('loadPreset', () => {
    it('respeta las luces y los tipos de la plantilla de giros', () => {
      store.lightsCount = 4
      store.loadPreset('advanced-4')
      expect(signalsOf(store)).toEqual([
        ['Left:1', 'Left:2'],
        ['Straight:1', 'Straight:2'],
        ['Left:3', 'Left:4'],
        ['Straight:3', 'Straight:4']
      ])
      expect(store.validationErrors).toEqual([])
    })

    it('con más semáforos que la plantilla reparte cada luz en un bloque', () => {
      store.lightsCount = 8
      store.loadPreset('advanced-4')
      expect(signalsOf(store)[0]).toEqual(['Left:1, 2', 'Left:3, 4'])
      expect(signalsOf(store)[3]).toEqual(['Straight:5, 6', 'Straight:7, 8'])
      expect(store.validationErrors).toEqual([])
    })

    it('con un reparto desigual sigue coincidiendo con la ubicación por defecto', () => {
      store.lightsCount = 6
      store.loadPreset('basic-2')
      expect(signalsOf(store)).toEqual([['Full:1, 2', 'Full:3, 4'], ['Full:5', 'Full:6']])
      expect(store.validationErrors).toEqual([])
    })

    it('con menos semáforos que la plantilla mantiene sus IDs', () => {
      store.lightsCount = 2
      store.loadPreset('advanced-4')
      expect(signalsOf(store)[2]).toEqual(['Left:3', 'Left:4'])
    })

    it('genera IDs de señal únicos', () => {
      store.loadPreset('advanced-4')
      const ids = store.phases.flatMap(p => p.signals.map(s => s.id))
      expect(new Set(ids).size).toBe(ids.length)
    })

    it('aplica las ubicaciones guardadas en la plantilla', () => {
      store.presets.push({
        id: 'custom-preset',
        intersectionType: '4-way',
        lightApproaches: { 1: 'E', 2: 'W' },
        phases: [{ name: 'A', greenTime: 10, signals: [{ type: 'Full', lights: '1, 2' }] }]
      })
      store.lightsCount = 2
      store.loadPreset('custom-preset')
      expect(store.lightApproachMap).toEqual({ 1: 'E', 2: 'W' })
      expect(store.validationErrors).toEqual([])
    })

    it('descarta los cambios de ubicación anteriores', () => {
      store.setLightApproach(3, 'S')
      store.loadPreset('basic-2')
      expect(store.lightApproachMap[3]).toBe('E')
    })

    it('quita los tiempos de ámbar y rojo por fase de plantillas antiguas', () => {
      store.loadPreset('advanced-4')
      store.presets.push({ id: 'old', intersectionType: '4-way', phases: [{ name: 'A', greenTime: 10, yellowTime: 9, redTime: 9, signals: [] }] })
      store.loadPreset('old')
      expect(store.phases[0]).not.toHaveProperty('yellowTime')
      expect(store.phases[0]).not.toHaveProperty('redTime')
    })

    it('no toca las fases si la plantilla no existe', () => {
      const before = JSON.stringify(store.phases)
      store.loadPreset('no-existe')
      expect(JSON.stringify(store.phases)).toBe(before)
    })
  })

  describe('ubicación de las luces', () => {
    it('setIntersectionType reinicia las ubicaciones', () => {
      store.setLightApproach(1, 'E')
      store.setIntersectionType('4-way')
      expect(store.lightApproaches).toEqual({})
      expect(store.lightApproachMap[1]).toBe('N')
    })

    it('añadir una fase peatonal a una plantilla no cambia de brazo a los vehiculares', () => {
      store.loadPreset('advanced-4')
      store.addPhase()
      store.phases.at(-1).signals.push({ id: 'p', lights: '5, 6, 7, 8', type: 'Crosswalk' })
      expect(store.lightApproachMap).toMatchObject({ 1: 'N', 2: 'S', 3: 'E', 4: 'W' })
      expect(store.validationErrors).toEqual([])
    })

    it('una plantilla con más luces de las declaradas actualiza el conteo', () => {
      store.lightsCount = 2
      store.loadPreset('advanced-4')
      expect(store.lightsCount).toBe(4)
      expect(store.lightApproachMap).toEqual({ 1: 'N', 2: 'S', 3: 'E', 4: 'W' })
    })

    it('applyConfig carga la configuración recomendada', () => {
      store.applyConfig({ lightsCount: 2, lightApproaches: { 1: 'E', 2: 'W' }, phases: [{ id: 'a', name: 'A', greenTime: 9, signals: [] }] })
      expect(store.lightsCount).toBe(2)
      expect(store.lightApproachMap).toEqual({ 1: 'E', 2: 'W' })
      expect(store.phases).toHaveLength(1)
    })

    it('se guardan y se cargan con el proyecto', () => {
      store.setIntersectionType('4-way')
      store.setLightApproach(3, 'S')
      store.saveCurrentConfig('Prueba')
      const id = store.savedConfigs[0].id

      store.setIntersectionType('4-way')
      store.loadConfig(id)
      expect(store.lightApproachMap[3]).toBe('S')
    })
  })

  describe('totalCycleTime', () => {
    it('suma los pasos reales, incluida la transición sin ámbar del CTe 05', () => {
      store.loadPreset('advanced-4')
      store.hardwareModel = 'CTe 05'
      // Giro 10 (3 + 7 parpadeo), Recto 20 + 3 + 2, dos veces
      expect(store.totalCycleTime).toBe(70)
      store.hardwareModel = 'DgA3'
      // Giro 10 + rojo 2 (las flechas no tienen ámbar), Recto 20 + 3 + 2, dos veces
      expect(store.totalCycleTime).toBe(74)
    })
  })

  describe('validationErrors', () => {
    it('detecta la colisión y desaparece al mover la luz', () => {
      store.setIntersectionType('4-way')
      store.addSignalToPhase(store.phases[0].id)
      store.phases[0].signals[1].lights = '3'
      expect(store.validationErrors).toHaveLength(1)

      store.setLightApproach(3, 'S')
      expect(store.validationErrors).toEqual([])
    })
  })
  describe('contadores', () => {
    it('asigna A, B y C, admite varios por semáforo y no pasa de tres', () => {
      store.addCounter(1, 'Fases 1 y 2')
      store.addCounter(1)
      store.addCounter(3)
      store.addCounter(4)
      expect(store.counters.map(c => [c.name, c.head])).toEqual([['A', 1], ['B', 1], ['C', 3]])
    })

    it('reutiliza la letra libre al quitar un contador', () => {
      store.addCounter(1)
      store.addCounter(2)
      store.removeCounter(store.counters[0].id)
      store.addCounter(3)
      expect(store.counters.map(c => c.name)).toEqual(['B', 'A'])
    })

    it('se guardan y se cargan con el proyecto; los proyectos viejos cargan sin contadores', () => {
      store.addCounter(2, 'Fase 2')
      store.saveCurrentConfig('Con contadores')
      store.counters = []
      store.loadConfig(store.savedConfigs[0].id)
      expect(store.counters).toMatchObject([{ name: 'A', head: 2, label: 'Fase 2' }])

      delete store.savedConfigs[0].data.counters
      store.loadConfig(store.savedConfigs[0].id)
      expect(store.counters).toEqual([])
    })
  })
})
