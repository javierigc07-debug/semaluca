import { SIGNAL_TYPES } from '../stores/trafficStore'

export function generateLua(store) {
  let phasesData = 'local SEQUENCE = {\n'
  
  if (store.phases.length === 0) {
    phasesData += '  { states = {}, duration = 1 },\n'
  } else {
    store.phases.forEach((phase, index) => {
      const signals = phase.signals || []
      
      phasesData += `  -- Fase ${index + 1}: ${phase.name || 'Sin nombre'}\n`

      const generateCycle = (aspectKey, duration, leftToFullIds = new Set(), isBlinkPhase = false) => {
        if (signals.length === 0) return
        if (duration == null || duration <= 0) return
        
        let idToAspects = {}
        let fullIds = new Set()
        
        signals.forEach(sig => {
           if (sig.type === 'Full' || sig.type === 'Straight') {
              if (sig.lights) sig.lights.split(',').forEach(id => {
                  const num = parseInt(id.trim())
                  if (!isNaN(num)) fullIds.add(num)
              })
           }
        })

        signals.forEach(sig => {
          // Durante la fase amarilla, SOLO las señales Full y Straight emiten Yellow.
          // Las flechas (Left, Right, UTurn) y peatones se OMITEN del ciclo amarillo por completo:
          // setAll() del Lua usará RED_STATES para ellas, sin forzar ninguna transición de estado.
          const isYellowPhase = aspectKey === 'yellow'
          const canShowYellow = sig.type === 'Full' || sig.type === 'Straight'
          if (isYellowPhase && !canShowYellow) return

          const typeDef = SIGNAL_TYPES[sig.type] || SIGNAL_TYPES.Full
          let aspectName = typeDef[aspectKey]
          
          if (sig.lights) {
            sig.lights.split(',').forEach(id => {
              const num = parseInt(id.trim())
              if (!isNaN(num)) {
                if (!idToAspects[num]) idToAspects[num] = new Set()
                
                let finalAspect = aspectName
                if (isBlinkPhase && leftToFullIds.has(num) && sig.type === 'Left' && aspectKey === 'green') {
                  finalAspect = finalAspect + '_Blink'
                }
                
                idToAspects[num].add(finalAspect)
                
                if (sig.type === 'Straight' && aspectKey === 'green') {
                  idToAspects[num].add('Green')
                }

                if (sig.type === 'Full' && aspectKey === 'green') {
                  idToAspects[num].add('StraightGreen')
                }
                
                // Lógica de Rojo Protegido: flechas siempre con Red en verde
                // (salvo que el mismo ID ya esté cubierto por un Full en la misma fase)
                if (aspectKey === 'green' && (sig.type === 'Left' || sig.type === 'Right' || sig.type === 'UTurn') && !fullIds.has(num)) {
                   idToAspects[num].add('Red')
                }
              }
            })
          }
        })

        if (Object.keys(idToAspects).length > 0) {
          let elements = []
          for (let id in idToAspects) {
             const aspects = Array.from(idToAspects[id]).map(a => `"${a}"`).join(', ')
             elements.push(`[${id}]={${aspects}}`)
          }
          phasesData += `  { states = {${elements.join(', ')}}, duration = ${duration} },\n`
        }
      }

      let skipYellowRed = false
      let leftToFullIds = new Set()
      if (store.hardwareModel === 'CTe 05') {
        const nextPhase = store.phases[(index + 1) % store.phases.length]
        if (nextPhase && nextPhase.signals) {
          signals.forEach(sig => {
            if (sig.type === 'Left' && sig.lights) {
              sig.lights.split(',').forEach(id => {
                 const num = parseInt(id.trim())
                 if (!isNaN(num)) {
                   nextPhase.signals.forEach(nextSig => {
                     if ((nextSig.type === 'Full' || nextSig.type === 'Straight') && nextSig.lights) {
                       nextSig.lights.split(',').forEach(nextId => {
                         if (parseInt(nextId.trim()) === num) {
                           leftToFullIds.add(num)
                           skipYellowRed = true
                         }
                       })
                     }
                   })
                 }
              })
            }
          })
        }
      }

      // --- CICLO VERDE ---
      if (skipYellowRed && phase.greenTime > 7) {
         generateCycle('green', phase.greenTime - 7, leftToFullIds, false)
         generateCycle('green', 7, leftToFullIds, true)
      } else {
         generateCycle('green', phase.greenTime)
      }
      
      if (!skipYellowRed) {
        // --- CICLO AMARILLO ---
        generateCycle('yellow', store.globalSettings.globalYellowTime)
        
        // --- CICLO ROJO ---
        generateCycle('red', store.globalSettings.globalRedTime)
      }
    })
  }
  
  phasesData += '}\n'

  let nightModeLua = ''
  if (store.globalSettings.nightModeEnabled) {
    const startHour = store.globalSettings.nightModeStart
    const endHour = store.globalSettings.nightModeEnd
    
    let mainAvenueIds = new Set()
    if (store.phases[0] && store.phases[0].signals) {
       store.phases[0].signals.forEach(sig => {
          if (sig.lights) sig.lights.split(',').forEach(id => {
             const num = parseInt(id.trim())
             if (!isNaN(num)) mainAvenueIds.add(num)
          })
       })
    }
    if (store.intersectionType === '4-way' && store.phases[1] && store.phases[1].signals) {
       store.phases[1].signals.forEach(sig => {
          if (sig.lights) sig.lights.split(',').forEach(id => {
             const num = parseInt(id.trim())
             if (!isNaN(num)) mainAvenueIds.add(num)
          })
       })
    }
    
    nightModeLua += `
function isNightMode()
  local h = tonumber(os.date("%H")) or 0
  local s, e = ${startHour}, ${endHour}
  if s <= e then
    return h >= s and h < e
  else
    return h >= s or h < e
  end
end
`

    if (store.globalSettings.nightModeAction === 'blink') {
      nightModeLua += `
function applyNightBlink()
  local main_ids = {${Array.from(mainAvenueIds).join(', ')}}
  local is_main = {}
  for _, v in ipairs(main_ids) do is_main[v] = true end
  for id=1, #trafficLight do
    if is_main[id] then
      apply(id, {"Yellow"}, true)
    else
      apply(id, {"Red"}, true)
    end
  end
end
`
    }
  }

  let redStatesData = 'RED_STATES = {\n'
  let idToRedAspect = {}

  store.phases.forEach(phase => {
    (phase.signals || []).forEach(sig => {
      const typeDef = SIGNAL_TYPES[sig.type] || SIGNAL_TYPES.Full
      let aspectName = typeDef['red'] || 'Red'
      if (sig.lights) {
        sig.lights.split(',').forEach(id => {
          const num = parseInt(id.trim())
          if (!isNaN(num)) {
            idToRedAspect[num] = aspectName
          }
        })
      }
    })
  })

  for (let id in idToRedAspect) {
    redStatesData += `  [${id}]={"${idToRedAspect[id]}"},\n`
  }
  redStatesData += '}\n'

  const luaCode = `-- Semaluca Engine v2.0
-- Controlador: ${store.hardwareModel}
-- Intersección: ${store.intersectionType.toUpperCase()}
-- Generado Automáticamente

local component = require("component")
local traffic = component.traffic_light_card
local os = require("os")
local sides = require("sides")
local colors = require("colors")

local rs = nil
if component.isAvailable("redstone") then
  rs = component.redstone
end

function setBundledOutput(color, state)
  if rs then rs.setBundledOutput(sides.back, {[color] = state}) end
end

setBundledOutput(colors.white, 200)

local trafficLight = traffic.listBlockPos()
local current_state = {}

function apply(id, colors, force_flash)
  local pos = trafficLight[id]
  if not pos then return end
  local old = current_state[id] or {}
  local new_map = {}
  for _, c in ipairs(colors) do
    local real_c = c
    local do_flash = force_flash or false
    if string.find(c, "_Blink$") then
      real_c = string.sub(c, 1, -7)
      do_flash = true
    end
    new_map[real_c] = true
    traffic.setState(pos[1], pos[2], pos[3], real_c, true, do_flash)
  end
  for c, _ in pairs(old) do
    if not new_map[c] then
      traffic.setState(pos[1], pos[2], pos[3], c, false, false)
    end
  end
  current_state[id] = new_map
end

function setAll(states)
  for id, red_colors in pairs(RED_STATES) do
    if states[id] then
      apply(id, states[id], false)
    else
      apply(id, red_colors, false)
    end
  end
  for id, colors in pairs(states) do
    if not RED_STATES[id] then
      apply(id, colors, false)
    end
  end
end

function turnOnAll(color, flash)
  for i=1, #trafficLight do apply(i, {color}, flash) end
end

${phasesData}

${redStatesData}

os.sleep(1)
setBundledOutput(colors.cyan, 200)

${store.hardwareModel === 'CTe 05' ? `
-- Secuencia Inicial (CTe 05)
for i=1, 8 do
  turnOnAll("Yellow", false)
  os.sleep(0.5)
  turnOnAll("Red", false)
  os.sleep(0.5)
end
` : `
-- Secuencia Inicial
turnOnAll("Yellow", true)
os.sleep(8)
turnOnAll("Red", false)
os.sleep(1)
`}

${nightModeLua}

local function main()
  while true do
${store.globalSettings.nightModeEnabled ? `    if isNightMode() then
${store.globalSettings.nightModeAction === 'blink' ? `      applyNightBlink()
      os.sleep(5) -- Comprueba la hora cada 5 segundos
` : `      for _, step in ipairs(SEQUENCE) do
        local isGreenPhase = false
        -- Asumimos que si no es rojo global y no es una fase muy corta, es verde
        if type(step.states) == "table" and step.duration > 5 then
          isGreenPhase = true
        end
        
        if type(step.states) == "string" and step.states == "ALL_RED" then
          turnOnAll("Red", false)
        else
          setAll(step.states)
        end
        local dur = step.duration
        if isGreenPhase then dur = ${store.globalSettings.nightModeGreenTime} end
        os.sleep(dur)
      end`}
    else
` : ''}    for _, step in ipairs(SEQUENCE) do
      if type(step.states) == "string" and step.states == "ALL_RED" then
        turnOnAll("Red", false)
      else
        setAll(step.states)
      end
      os.sleep(step.duration)
    end
${store.globalSettings.nightModeEnabled ? `    end` : ''}
  end
end

local success, err = pcall(main)
if not success then
  local errorMsg = tostring(err)
  if string.find(errorMsg, "interrupted") then
    print("\\n[!] Interrupcion manual detectada. Asegurando cruce.")
    turnOnAll("Red", true)
  else
    print("\\n[X] Error detectado: " .. errorMsg)
    print("Activando emergencia global.")
    turnOnAll("Yellow", true)
  end
end
`

  return luaCode
}
