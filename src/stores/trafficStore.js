import { defineStore } from 'pinia'
import { useAuthStore } from './authStore'

export const SIGNAL_TYPES = {
  Full: { name: 'Círculo Completo', green: 'Green', yellow: 'Yellow', red: 'Red' },
  Straight: { name: 'Flecha Recto', green: 'StraightGreen', yellow: 'Yellow', red: 'Red' },
  Left: { name: 'Flecha Izquierda', green: 'GreenArrowLeft', yellow: 'Yellow', red: 'Red' },
  Right: { name: 'Flecha Derecha', green: 'GreenArrowRight', yellow: 'Yellow', red: 'Red' },
  UTurn: { name: 'Vuelta en U', green: 'GreenArrowUTurn', yellow: 'Yellow', red: 'Red' },
  Crosswalk: { name: 'Peatonal', green: 'Cross', yellow: 'DontCross', red: 'DontCross' },
  NoLeftTurn: { name: 'Prohibido Izquierda', green: 'NoLeftTurn', yellow: 'NoLeftTurn', red: 'NoLeftTurn' },
  NoRightTurn: { name: 'Prohibido Derecha', green: 'NoRightTurn', yellow: 'NoRightTurn', red: 'NoRightTurn' }
}

export const useTrafficStore = defineStore('traffic', {
  state: () => ({
    currentStep: 0, // 0: Welcome, 1: Setup, 2: Config, 3: Phases, 4: Export/Simulate
    intersectionType: '4-way', // '4-way', '3-way', 'custom'
    lightsCount: 4,
    globalSettings: {
      globalYellowTime: 3,
      globalRedTime: 2,
      emergencyBlinkMode: false,
      nightModeEnabled: false,
      nightModeStart: 23,
      nightModeEnd: 5,
      nightModeAction: 'blink',
      nightModeGreenTime: 10
    },
    hardwareModel: 'CTe 05', // 'NPB-54', 'PMB-3312', 'CTe 05', 'DgA3', 'Int-sp'
    savedConfigs: [], // Added to store saved projects
    presets: [], // Store dynamic templates for admins/users
    phases: [
      { 
        id: 1, 
        name: 'Fase 1', 
        greenTime: 15, 
        yellowTime: 3, 
        redTime: 2, 
        signals: [
          { id: 101, lights: '1', type: 'Full' }
        ] 
      }
    ]
  }),
  getters: {
    totalCycleTime: (state) => {
      return state.phases.reduce((total, phase) => {
        return total + phase.greenTime + state.globalSettings.globalYellowTime + state.globalSettings.globalRedTime
      }, 0)
    },
    validationErrors: (state) => {
      const errors = []
      if (state.intersectionType === 'custom') return errors // Validation is too complex for custom setup

      // Determine sides based on the first phases (same logic as ExportView)
      const sides = []
      const seenIds = new Set()
      for (let i = 0; i < (state.intersectionType === '3-way' ? 3 : 4); i++) {
        const phase = state.phases[i]
        const idsForSide = []
        if (phase) {
          phase.signals.forEach(s => {
            if (s.lights) {
              s.lights.split(',').forEach(l => {
                const id = parseInt(l.trim())
                if (!isNaN(id) && !seenIds.has(id)) {
                  idsForSide.push(id)
                  seenIds.add(id)
                }
              })
            }
          })
        }
        sides.push(idsForSide)
      }

      // 4-way: 0=N, 1=S, 2=E, 3=W. Axis1 = 0,1. Axis2 = 2,3.
      // 3-way: 0=Left(W), 1=Right(E), 2=Center(N). Axis1 = 2. Axis2 = 0,1.
      let axis1 = []
      let axis2 = []
      
      if (state.intersectionType === '4-way') {
        axis1 = [...sides[0], ...(sides[1] || [])]
        axis2 = [...(sides[2] || []), ...(sides[3] || [])]
      } else if (state.intersectionType === '3-way') {
        axis1 = [...(sides[2] || [])]
        axis2 = [...sides[0], ...(sides[1] || [])]
      }

      // Check each phase for conflicts
      state.phases.forEach((phase, index) => {
        let hasAxis1 = false
        let hasAxis2 = false

        phase.signals.forEach(sig => {
          if (!sig.lights) return
          // If the signal is not a "green" or "yellow" type, we might ignore it, 
          // but for now let's assume any active signal that isn't purely "Red" or "NoTurn" might conflict.
          const isGreenOrActive = sig.type !== 'NoLeftTurn' && sig.type !== 'NoRightTurn'
          if (!isGreenOrActive) return

          sig.lights.split(',').forEach(l => {
            const id = parseInt(l.trim())
            if (axis1.includes(id)) hasAxis1 = true
            if (axis2.includes(id)) hasAxis2 = true
          })
        })

        if (hasAxis1 && hasAxis2) {
          errors.push(`Posible colisión en la ${phase.name}: Se activan luces en ejes que se cruzan simultáneamente.`)
        }
      })

      return errors
    }
  },
  actions: {
    goToDashboard() {
      this.currentStep = 5
    },
    setIntersectionType(type) {
      this.intersectionType = type
      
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
              yellowTime: 3,
              redTime: 2,
              signals: [
                { id: 1, type: 'Full', lights: '1' },
                { id: 2, type: 'Full', lights: '2' }
              ]
            },
            {
              id: 'p2',
              name: 'Este / Oeste',
              greenTime: 15,
              yellowTime: 3,
              redTime: 2,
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
              yellowTime: 3,
              redTime: 2,
              signals: [
                { id: 1, type: 'Left', lights: '1' },
                { id: 2, type: 'Left', lights: '2' }
              ]
            },
            {
              id: 'p2',
              name: 'Recto Norte / Sur',
              greenTime: 20,
              yellowTime: 3,
              redTime: 2,
              signals: [
                { id: 3, type: 'Straight', lights: '1' },
                { id: 4, type: 'Straight', lights: '2' }
              ]
            },
            {
              id: 'p3',
              name: 'Giro Este / Oeste',
              greenTime: 10,
              yellowTime: 3,
              redTime: 2,
              signals: [
                { id: 5, type: 'Left', lights: '3' },
                { id: 6, type: 'Left', lights: '4' }
              ]
            },
            {
              id: 'p4',
              name: 'Recto Este / Oeste',
              greenTime: 20,
              yellowTime: 3,
              redTime: 2,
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
      if (preset) {
        this.intersectionType = preset.intersectionType || '4-way'
        // Deep copy phases to avoid reference mutation
        const presetPhases = JSON.parse(JSON.stringify(preset.phases))
        const phaseCount = presetPhases.length
        
        const baseCount = Math.floor(this.lightsCount / phaseCount)
        let remainder = this.lightsCount % phaseCount
        let currentLightId = 1

        presetPhases.forEach((p, index) => {
          p.id = p.id || Date.now() + index
          if (!p.yellowTime) p.yellowTime = this.globalSettings.globalYellowTime
          if (!p.redTime) p.redTime = this.globalSettings.globalRedTime
          
          p.signals = []
          const lightsForThisPhase = baseCount + (remainder > 0 ? 1 : 0)
          if (remainder > 0) remainder--
          
          const originalType = (preset.phases[index].signals && preset.phases[index].signals[0]) 
            ? preset.phases[index].signals[0].type 
            : 'Full'

          for (let k = 0; k < lightsForThisPhase; k++) {
            p.signals.push({
              id: Date.now() + currentLightId,
              lights: currentLightId.toString(),
              type: originalType
            })
            currentLightId++
          }
        })
        this.phases = presetPhases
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
          globalSettings: JSON.parse(JSON.stringify(this.globalSettings)),
          phases: JSON.parse(JSON.stringify(this.phases))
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
        this.globalSettings = JSON.parse(JSON.stringify(config.data.globalSettings))
        this.phases = JSON.parse(JSON.stringify(config.data.phases))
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
