import { defineStore } from 'pinia'
import { useAuthStore } from './authStore'
import { getLightApproaches, findPhaseConflicts, parseLightIds, splitIntoGroups } from '../utils/conflicts'
import { buildSequence } from '../utils/sequence'
import { MAX_COUNTERS, COUNTER_NAMES } from '../utils/counters'

export { SIGNAL_TYPES } from '../utils/signalTypes'

let idSeq = 0
const nextId = () => `${Date.now().toString(36)}-${++idSeq}`

export const useTrafficStore = defineStore('traffic', {
  state: () => ({
    currentStep: 0, // 0: Welcome, 1: Setup, 2: Config, 3: Phases, 4: Export/Simulate
    intersectionType: '4-way', // '4-way', '3-way', 'custom'
    lightsCount: 4,
    lightApproaches: {}, // { [idLuz]: 'N' | 'E' | 'S' | 'W' } solo con lo que cambie el usuario
    globalSettings: {
      globalYellowTime: 3,
      globalRedTime: 2,
      emergencyBlinkMode: false,
      nightModeEnabled: false,
      nightModeStart: 23,
      nightModeEnd: 5,
      nightModeAction: 'blink',
      nightModeGreenTime: 10,
      nightMainAxis: null // 'NS' | 'EW'; null = según el tipo de cruce
    },
    hardwareModel: 'CTe 05', // 'NPB-54', 'PMB-3312', 'CTe 05', 'DgA3', 'Int-sp'
    counters: [], // [{ id, name: 'A'|'B'|'C', head: idLuz, label }] contadores regresivos
    savedConfigs: [], // Added to store saved projects
    presets: [], // Store dynamic templates for admins/users
    phases: [
      { 
        id: 1, 
        name: 'Fase 1', 
        greenTime: 15,
        signals: [
          { id: 101, lights: '1', type: 'Full' }
        ] 
      }
    ]
  }),
  getters: {
    totalCycleTime: (state) => buildSequence(state).reduce((total, step) => total + step.duration, 0),
    // Brazo del cruce (N/E/S/W) en el que está cada luz
    lightApproachMap: (state) => getLightApproaches(state),
    validationErrors(state) {
      return findPhaseConflicts({
        intersectionType: state.intersectionType,
        phases: state.phases,
        approaches: this.lightApproachMap
      })
    }
  },
  actions: {
    goToDashboard() {
      this.currentStep = 5
    },
    setIntersectionType(type) {
      this.intersectionType = type
      this.lightApproaches = {}
      this.globalSettings.nightMainAxis = null

      const createPhases = (phaseCount, names) => {
        const generatedPhases = []
        for (let i = 0; i < phaseCount; i++) {
          generatedPhases.push({
            id: i + 1,
            name: names[i],
            greenTime: 15,
            signals: []
          })
        }
        
        const baseCount = Math.floor(this.lightsCount / phaseCount)
        let remainder = this.lightsCount % phaseCount
        let currentLightId = 1

        for (let i = 0; i < phaseCount; i++) {
          const lightsForThisPhase = baseCount + (remainder > 0 ? 1 : 0)
          if (remainder > 0) remainder--
          
          for (let k = 0; k < lightsForThisPhase; k++) {
            generatedPhases[i].signals.push({
              id: Date.now() + currentLightId,
              lights: currentLightId.toString(),
              type: 'Full'
            })
            currentLightId++
          }
        }
        
        return generatedPhases
      }

      if (type === '4-way') {
        this.phases = createPhases(4, ['Lado Norte', 'Lado Sur', 'Lado Este', 'Lado Oeste'])
      } else if (type === '3-way') {
        this.phases = createPhases(3, ['Lado Izquierdo', 'Lado Derecho', 'Centro (Norte)'])
      } else {
        this.phases = []
      }
    },
    // Reemplaza luces, ubicaciones y fases de una vez (configuración recomendada)
    applyConfig({ lightsCount, lightApproaches, phases }) {
      this.lightsCount = lightsCount
      this.lightApproaches = { ...lightApproaches }
      this.phases = JSON.parse(JSON.stringify(phases))
    },
    // Contadores regresivos: máximo MAX_COUNTERS por cruce, varios pueden seguir al mismo semáforo
    addCounter(head, label = '') {
      if (this.counters.length >= MAX_COUNTERS) return
      const name = COUNTER_NAMES.find(n => !this.counters.some(c => c.name === n))
      if (!name) return
      this.counters.push({ id: nextId(), name, head: Number(head), label })
    },
    removeCounter(id) {
      this.counters = this.counters.filter(c => c.id !== id)
    },
    setLightApproach(lightId, leg) {
      this.lightApproaches = { ...this.lightApproaches, [lightId]: leg }
    },
    addPhase() {
      this.phases.push({
        id: Date.now(),
        name: `Fase ${this.phases.length + 1}`,
        greenTime: 10,
        signals: []
      })
    },
    removePhase(id) {
      this.phases = this.phases.filter(p => p.id !== id)
    },
    addSignalToPhase(phaseId) {
      const phase = this.phases.find(p => p.id === phaseId)
      if (phase) {
        phase.signals.push({ id: Date.now(), lights: '', type: 'Full' })
      }
    },
    removeSignalFromPhase(phaseId, signalId) {
      const phase = this.phases.find(p => p.id === phaseId)
      if (phase) {
        phase.signals = phase.signals.filter(s => s.id !== signalId)
      }
    },
    // --- Guardado y Carga de Configuraciones ---
    loadSavedConfigs() {
      const auth = useAuthStore()
      if (auth.isGuest) {
        this.savedConfigs = []
        return
      }
      const saved = localStorage.getItem('semaluca_configs')
      if (saved) {
        try {
          this.savedConfigs = JSON.parse(saved)
        } catch (e) {
          console.error("Error al cargar configuraciones:", e)
          this.savedConfigs = []
        }
      }
    },
    
    // Nueva función para cargar plantillas globales
    loadGlobalPresets() {
      const saved = localStorage.getItem('semaluca_presets')
      if (saved) {
        try {
          this.presets = JSON.parse(saved)
          
          // Migrar propiedades nuevas (video y descripcion) a las plantillas en caché
          const defaultPresets = this.getDefaultPresets()
          let migrated = false
          
          this.presets.forEach(p => {
            const dp = defaultPresets.find(defaultP => defaultP.id === p.id)
            if (dp) {
              if (dp.video && p.video !== dp.video) {
                p.video = dp.video
                migrated = true
              }
              if (dp.description && p.description !== dp.description) {
                p.description = dp.description
                migrated = true
              }
            }
          })
          
          if (migrated) {
            this.saveGlobalPresets()
          }
          
        } catch (e) {
          console.error("Error al cargar plantillas:", e)
          this.presets = this.getDefaultPresets()
        }
      } else {
        this.presets = this.getDefaultPresets()
        this.saveGlobalPresets()
      }
    },
    
    saveGlobalPresets() {
      localStorage.setItem('semaluca_presets', JSON.stringify(this.presets))
    },
    
    getDefaultPresets() {
      return [
        {
          id: 'basic-2',
          name: 'Plantilla 2 Fases (Básica)',
          description: 'plantilla para intersecciones basicas sin cruces',
          video: '/video1.mp4',
          intersectionType: '4-way',
          phases: [
            {
              id: 'p1',
              name: 'Norte / Sur',
              greenTime: 15,
              signals: [
                { id: 1, type: 'Full', lights: '1' },
                { id: 2, type: 'Full', lights: '2' }
              ]
            },
            {
              id: 'p2',
              name: 'Este / Oeste',
              greenTime: 15,
              signals: [
                { id: 3, type: 'Full', lights: '3' },
                { id: 4, type: 'Full', lights: '4' }
              ]
            }
          ]
        },
        {
          id: 'advanced-4',
          name: 'Plantilla 4 Fases (Giros)',
          intersectionType: '4-way',
          phases: [
            {
              id: 'p1',
              name: 'Giro Norte / Sur',
              greenTime: 10,
              signals: [
                { id: 1, type: 'Left', lights: '1' },
                { id: 2, type: 'Left', lights: '2' }
              ]
            },
            {
              id: 'p2',
              name: 'Recto Norte / Sur',
              greenTime: 20,
              signals: [
                { id: 3, type: 'Straight', lights: '1' },
                { id: 4, type: 'Straight', lights: '2' }
              ]
            },
            {
              id: 'p3',
              name: 'Giro Este / Oeste',
              greenTime: 10,
              signals: [
                { id: 5, type: 'Left', lights: '3' },
                { id: 6, type: 'Left', lights: '4' }
              ]
            },
            {
              id: 'p4',
              name: 'Recto Este / Oeste',
              greenTime: 20,
              signals: [
                { id: 7, type: 'Straight', lights: '3' },
                { id: 8, type: 'Straight', lights: '4' }
              ]
            }
          ]
        }
      ]
    },
    
    // Nueva función para cargar plantillas
    loadPreset(presetId) {
      const preset = this.presets.find(p => p.id === presetId)
      if (!preset) return

      this.intersectionType = preset.intersectionType || '4-way'
      // Deep copy phases to avoid reference mutation
      const presetPhases = JSON.parse(JSON.stringify(preset.phases || []))

      // Se respetan las luces de la plantilla. Si el cruce tiene más semáforos que
      // la plantilla, cada luz de la plantilla pasa a controlar un bloque contiguo
      // de luces reales (mismo reparto que usa getLightApproaches).
      let presetLightCount = 0
      presetPhases.forEach(p => (p.signals || []).forEach(sig => {
        parseLightIds(sig.lights).forEach(id => { presetLightCount = Math.max(presetLightCount, id) })
      }))
      const realCount = Number(this.lightsCount) || 0
      const groups = realCount > presetLightCount
        ? splitIntoGroups(realCount, presetLightCount)
        : null
      // Si la plantilla usa más luces de las declaradas, el cruce pasa a tenerlas
      if (realCount < presetLightCount) this.lightsCount = presetLightCount
      const mapLight = id => (groups ? groups[id - 1] || [] : [id])

      presetPhases.forEach(p => {
        p.id = p.id || nextId()
        // Ámbar y rojo son globales; las plantillas guardadas antes los llevaban por fase
        delete p.yellowTime
        delete p.redTime
        p.signals = (p.signals || []).map(sig => ({
          id: nextId(),
          type: sig.type || 'Full',
          lights: parseLightIds(sig.lights).flatMap(mapLight).join(', ')
        }))
      })
      this.phases = presetPhases

      this.lightApproaches = {}
      for (const [id, leg] of Object.entries(preset.lightApproaches || {})) {
        for (const realId of mapLight(Number(id))) this.lightApproaches[realId] = leg
      }
    },
    
    saveCurrentConfig(name) {
      const newConfig = {
        id: Date.now().toString(),
        name: name || `Proyecto ${new Date().toLocaleDateString()}`,
        date: new Date().toISOString(),
        data: {
          intersectionType: this.intersectionType,
          hardwareModel: this.hardwareModel,
          lightsCount: this.lightsCount,
          lightApproaches: { ...this.lightApproaches },
          globalSettings: JSON.parse(JSON.stringify(this.globalSettings)),
          phases: JSON.parse(JSON.stringify(this.phases)),
          counters: JSON.parse(JSON.stringify(this.counters))
        }
      }
      this.savedConfigs.push(newConfig)
      
      const auth = useAuthStore()
      if (!auth.isGuest) {
        localStorage.setItem('semaluca_configs', JSON.stringify(this.savedConfigs))
      }
    },
    loadConfig(id) {
      const config = this.savedConfigs.find(c => c.id === id)
      if (config) {
        this.intersectionType = config.data.intersectionType
        this.hardwareModel = config.data.hardwareModel || 'NPB-54'
        this.lightsCount = config.data.lightsCount
        this.lightApproaches = { ...(config.data.lightApproaches || {}) }
        this.globalSettings = JSON.parse(JSON.stringify(config.data.globalSettings))
        this.phases = JSON.parse(JSON.stringify(config.data.phases))
        this.counters = JSON.parse(JSON.stringify(config.data.counters || []))
      }
    },
    deleteSavedConfig(id) {
      this.savedConfigs = this.savedConfigs.filter(c => c.id !== id)
      const auth = useAuthStore()
      if (!auth.isGuest) {
        localStorage.setItem('semaluca_configs', JSON.stringify(this.savedConfigs))
      }
    }
  }
})
