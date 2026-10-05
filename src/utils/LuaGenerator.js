import { buildSequence, buildRedStates } from './sequence'
import { getLightApproaches, findPhaseConflicts, resolveMainAxis, MAIN_AXES } from './conflicts'
import { activeCounters, buildCountersLua, buildMainWithCounters } from './counters'

export function generateLua(store) {
  const settings = store.globalSettings
  const steps = buildSequence(store)
  const nightReduced = settings.nightModeEnabled && settings.nightModeAction !== 'blink'
  const approaches = getLightApproaches(store)
  const counters = activeCounters(store)
  const hasCounters = counters.length > 0

  let phasesData = 'local SEQUENCE = {\n'
  store.phases.forEach((phase, index) => {
    phasesData += `  -- Fase ${index + 1}: ${phase.name || 'Sin nombre'}\n`
    for (const step of steps.filter(s => s.phaseIndex === index)) {
      const elements = Object.entries(step.states)
        .map(([id, aspects]) => `[${id}]={${aspects.map(a => `"${a}"`).join(', ')}}`)
      const night = nightReduced ? `, night = ${step.nightDuration}` : ''
      phasesData += `  { states = {${elements.join(', ')}}, duration = ${step.duration}${night} },\n`
    }
  })
  // Sin pasos el bucle principal giraría sin os.sleep() y OpenComputers lo mataría
  if (steps.length === 0) {
    phasesData += '  { states = {}, duration = 1 },\n'
  }
  phasesData += '}\n'

  let nightModeLua = ''
  if (settings.nightModeEnabled) {
    const startHour = settings.nightModeStart
    const endHour = settings.nightModeEnd

    const mainLegs = MAIN_AXES[resolveMainAxis(store.intersectionType, settings.nightMainAxis)]
    const mainAvenueIds = Object.keys(approaches)
      .filter(id => mainLegs.includes(approaches[id]))
      .map(Number)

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

    if (settings.nightModeAction === 'blink') {
      nightModeLua += `
function applyNightBlink()
  local main_ids = {${mainAvenueIds.join(', ')}}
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
  for (const [id, aspect] of Object.entries(buildRedStates(store.phases))) {
    redStatesData += `  [${id}]={"${aspect}"},\n`
  }
  redStatesData += '}\n'

  const conflicts = findPhaseConflicts({ intersectionType: store.intersectionType, phases: store.phases, approaches })
  const conflictsHeader = conflicts.length
    ? `-- ADVERTENCIA: la configuración tiene posibles colisiones:\n${conflicts.map(c => `--   ${c}`).join('\n')}\n`
    : ''

  const luaCode = `-- Semaluca Engine v2.0
-- Controlador: ${store.hardwareModel}
-- Intersección: ${store.intersectionType.toUpperCase()}
-- Generado Automáticamente
${conflictsHeader}
local component = require("component")
local traffic = component.traffic_light_card
local os = require("os")
local sides = require("sides")
local colors = require("colors")${hasCounters ? '\nlocal computer = require("computer")' : ''}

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

${redStatesData}${hasCounters ? `\n${buildCountersLua(counters).trimEnd()}` : ''}

os.sleep(1)
setBundledOutput(colors.cyan, 200)${hasCounters ? '\nblankCounters()' : ''}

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

${hasCounters ? buildMainWithCounters(settings) : `local function main()
  while true do
${store.globalSettings.nightModeEnabled ? `    if isNightMode() then
${store.globalSettings.nightModeAction === 'blink' ? `      applyNightBlink()
      os.sleep(5) -- Comprueba la hora cada 5 segundos
` : `      for _, step in ipairs(SEQUENCE) do
        -- step.night: duración de este paso con el verde nocturno
        local dur = step.night or step.duration
        if dur > 0 then
          setAll(step.states)
          os.sleep(dur)
        end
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
`}
local success, err = pcall(main)
if not success then${hasCounters ? '\n  blankCounters()' : ''}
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
