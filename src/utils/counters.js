// Contadores regresivos: pantallas de 7 segmentos junto a un semáforo que
// muestran cuántos segundos faltan para que cambie de color.
// Reúne la lógica (clases, cuenta, avisos) que usan la vista previa y los dos
// archivos Lua generados. La versión Lua de headClass/runRemaining tiene que
// seguir idéntica a la de aquí.
import { buildSequence, buildRedStates } from './sequence'

// Límite por intersección (limitación del mod)
export const MAX_COUNTERS = 3
export const COUNTER_NAMES = ['A', 'B', 'C']

// Las flechas (GreenArrowLeft/Right/UTurn) no cuentan como verde: con la flecha
// encendida el rojo sigue encendido. Cross es el verde de los peatonales.
const GREEN_ASPECTS = ['Green', 'StraightGreen', 'Cross']

const baseAspect = aspect => aspect.replace(/_Blink$/, '')

// 'green' | 'yellow' | 'red' de un semáforo en un paso
export function headClass(step, head) {
  const aspects = step?.states?.[head]
  if (!Array.isArray(aspects)) return 'red'
  const base = aspects.map(baseAspect)
  if (base.some(a => GREEN_ASPECTS.includes(a))) return 'green'
  if (base.includes('Yellow')) return 'yellow'
  return 'red'
}

// Segundos, desde el inicio del paso i, hasta que el semáforo cambie de clase.
// Da la vuelta al ciclo; si nunca cambia devuelve el ciclo completo.
export function runRemaining(steps, i, head) {
  const n = steps.length
  const cls = headClass(steps[i], head)
  let total = 0
  for (let k = 0; k < n; k++) {
    const step = steps[(i + k) % n]
    if (headClass(step, head) !== cls) return total
    total += step.duration
  }
  return total
}

// Lo que muestra la pantalla: ceil(segundos), entre 0 y 99. El margen evita que
// el ruido de los decimales sume un segundo (igual que en el Lua).
export const displayValue = seconds => Math.min(99, Math.max(0, Math.ceil(seconds - 0.000001)))

// Contadores válidos para exportar: con semáforo asignado y dentro del límite
export function activeCounters(store) {
  return (store.counters || [])
    .filter(c => c && Number.isFinite(Number(c.head)) && c.head !== '' && c.head !== null)
    .slice(0, MAX_COUNTERS)
    .map(c => ({ ...c, head: Number(c.head) }))
}

// Una fila por paso de la secuencia: clase y valor con que arranca la cuenta.
// restarts = false cuando el color viene del paso anterior (por ejemplo un rojo
// que cruza varios pasos): ahí la cuenta no se reinicia. En el paso 1 solo se
// ve ese valor durante el primer ciclo.
export function counterPreview(steps, head) {
  return steps.map((step, i) => {
    const cls = headClass(step, head)
    const prev = headClass(steps[(i - 1 + steps.length) % steps.length], head)
    return {
      step: i + 1,
      kind: step.kind,
      cls,
      value: displayValue(runRemaining(steps, i, head)),
      restarts: cls !== prev
    }
  })
}

export function counterWarnings(store) {
  const counters = activeCounters(store)
  if (counters.length === 0) return []

  const steps = buildSequence(store)
  if (steps.length === 0) return ['La secuencia está vacía: los contadores no tendrían nada que contar.']

  const known = new Set(Object.keys(buildRedStates(store.phases)).map(Number))
  const warnings = []
  for (const { name, head } of counters) {
    if (!known.has(head)) {
      warnings.push(`El contador ${name} sigue al semáforo ${head}, que no existe en el programa.`)
      continue
    }
    if (new Set(steps.map(s => headClass(s, head))).size === 1) {
      warnings.push(`El semáforo ${head} (contador ${name}) nunca cambia de color en el ciclo: el contador no tendría qué contar.`)
      continue
    }
    const longest = Math.max(...steps.map((_, i) => runRemaining(steps, i, head)))
    if (longest > 99) {
      warnings.push(`El contador ${name} llega a ${Math.ceil(longest)} s, pero la pantalla solo muestra hasta 99.`)
    }
  }
  return warnings
}

// Texto de una sola línea, seguro dentro de un comentario o string de Lua
const oneLine = text => String(text ?? '').replace(/[\r\n]+/g, ' ').trim()
const luaString = text => `"${oneLine(text).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`

// Bloque que va después de SEQUENCE y RED_STATES. COUNTERS es lo único que sale
// de la interfaz: las pantallas se configuran con config_contadores.lua.
// Siempre `screen = {...}`: mezclar un campo con elementos de lista en una
// tabla de Lua ignora las direcciones.
export function buildCountersLua(counters) {
  const entries = counters
    .map(c => `  ${c.name} = { screen = {}, head = ${c.head} },${oneLine(c.label) ? `  -- ${oneLine(c.label)}` : ''}`)
    .join('\n')

  return `-- CONTADORES
local COUNTERS = {
${entries}
}

local CLR = { green = 0x00FF00, yellow = 0xFFCC00, red = 0xFF0000 }

-- Sin GPU el semaforo funciona igual, solo que sin contadores
local gpu = component.isAvailable("gpu") and component.gpu or nil
local termScreen = nil
if gpu then pcall(function() termScreen = gpu.getScreen() end) end

local segments = {A={1,1,6,1}, F={1,1,1,5}, B={6,1,1,5}, G={1,5,6,1}, E={1,5,1,5}, C={6,5,1,5}, D={1,9,6,1}}
local numToSeg = {[0]={"A","B","C","D","E","F"}, [1]={"B","C"}, [2]={"A","B","G","E","D"}, [3]={"A","B","G","C","D"}, [4]={"F","G","B","C"}, [5]={"A","F","G","C","D"}, [6]={"A","F","E","D","C","G"}, [7]={"A","B","C"}, [8]={"A","B","C","D","E","F","G"}, [9]={"A","B","C","D","F","G"}}

-- time = nil deja la pantalla en negro
local function drawDigits(time, color)
  gpu.setBackground(0x000000); gpu.fill(1, 1, 15, 9, " ")
  if time == nil then return end
  time = math.min(99, math.max(0, time))
  gpu.setBackground(color)
  local tens = math.floor(time / 10)
  local ones = time % 10
  if numToSeg[tens] then for _, sName in ipairs(numToSeg[tens]) do local s = segments[sName]; gpu.fill(1 + s[1] - 1, s[2], s[3], s[4], " ") end end
  if numToSeg[ones] then for _, sName in ipairs(numToSeg[ones]) do local s = segments[sName]; gpu.fill(9 + s[1] - 1, s[2], s[3], s[4], " ") end end
end

-- Una sola GPU maneja todas las pantallas: se enlaza a cada una, dibuja y vuelve
-- a la pantalla de la terminal. Solo redibuja si algo cambio. Todo en pcall.
local function drawCounter(c, time, color)
  if not gpu or not c.addrs or #c.addrs == 0 then return end
  if c.lastTime == time and c.lastColor == color then return end
  c.lastTime, c.lastColor = time, color
  for _, addr in ipairs(c.addrs) do
    pcall(function()
      gpu.bind(addr, false)
      drawDigits(time, color)
    end)
  end
  if termScreen then pcall(gpu.bind, termScreen, false) end
end

-- /home/contadores.cfg (lo crea config_contadores.lua) manda sobre lo de arriba.
local CFG_PATH = "/home/contadores.cfg"
local function loadCounterConfig()
  local f = io.open(CFG_PATH, "r")
  if not f then return end
  local data = f:read("*a"); f:close()
  local t = require("serialization").unserialize(data)
  if type(t) == "table" then
    for name, c in pairs(COUNTERS) do
      if t[name] then c.screen = t[name] end
    end
  end
end

local function setupCounters()
  if not gpu then
    print("[!] Contadores: este computador no tiene GPU.")
    return
  end
  loadCounterConfig()
  local missing = false
  for name, c in pairs(COUNTERS) do
    local wanted = type(c.screen) == "table" and c.screen or {c.screen}
    c.addrs = {}
    for _, s in ipairs(wanted) do
      if s and s ~= "" then
        local full = component.get(s, "screen")
        if full then
          c.addrs[#c.addrs + 1] = full
          pcall(function() gpu.bind(full); gpu.setResolution(15, 9) end)
        else
          missing = true
          print("[!] Contador " .. name .. ": no encuentro la pantalla '" .. s .. "'")
        end
      end
    end
    if #c.addrs == 0 then
      missing = true
      print("[!] Contador " .. name .. ": sin pantalla. Corre config_contadores.")
    end
  end
  if termScreen then pcall(gpu.bind, termScreen, false) end
  if missing then
    print("Pantallas detectadas:")
    for addr in component.list("screen") do print("  " .. addr) end
  end
end

-- Clase de un semaforo en un paso: green / yellow / red.
-- Las flechas no cuentan como verde; Cross es el verde de los peatonales.
local function headClass(step, head)
  if type(step.states) ~= "table" then return "red" end
  local cs = step.states[head]
  if not cs then return "red" end
  for _, c in ipairs(cs) do
    local base = (c:gsub("_Blink$", ""))
    if base == "Green" or base == "StraightGreen" or base == "Cross" then return "green" end
  end
  for _, c in ipairs(cs) do
    if (c:gsub("_Blink$", "")) == "Yellow" then return "yellow" end
  end
  return "red"
end

-- Segundos, desde el inicio del paso i, hasta que el semaforo cambie de clase.
-- Da la vuelta al ciclo si hace falta.
local function runRemaining(i, head)
  local n = #SEQUENCE
  local cls = headClass(SEQUENCE[i], head)
  local total = 0
  for k = 0, n - 1 do
    local idx = ((i - 1 + k) % n) + 1
    if headClass(SEQUENCE[idx], head) ~= cls then return total end
    total = total + SEQUENCE[idx].duration
  end
  return total
end

-- Al empezar un paso: si la clase cambio, arma la cuenta nueva; si sigue igual
-- (rojo que cruza varios pasos) no se toca.
local function startCounters(i, stepStart)
  for _, c in pairs(COUNTERS) do
    local cls = headClass(SEQUENCE[i], c.head)
    if c.cls ~= cls then
      c.cls = cls
      c.endT = stepStart + runRemaining(i, c.head)
    end
  end
end

-- Si el reloj se atraso (lag del servidor), las cuentas en curso se corren igual
local function shiftCounters(delta)
  for _, c in pairs(COUNTERS) do
    if c.endT then c.endT = c.endT + delta end
  end
end

local function refreshCounters(now)
  for _, c in pairs(COUNTERS) do
    if c.endT then
      local v = math.ceil(c.endT - now - 0.000001)
      drawCounter(c, math.min(99, math.max(0, v)), CLR[c.cls])
    end
  end
end

local function blankCounters()
  for _, c in pairs(COUNTERS) do
    c.cls, c.endT = nil, nil
    drawCounter(c, nil, 0)
  end
end

-- Un fallo al preparar los contadores nunca debe tumbar el semaforo
local okSetup, errSetup = pcall(setupCounters)
if not okSetup then
  print("[!] Contadores desactivados: " .. tostring(errSetup))
  for _, c in pairs(COUNTERS) do c.addrs = nil end
end
`
}

// Bucle principal con reloj absoluto (computer.uptime) para que el desfase no se
// acumule. En modo nocturno las pantallas quedan en negro, sea intermitente o
// de ciclos rápidos.
export function buildMainWithCounters(settings) {
  const night = settings.nightModeEnabled
  const blink = settings.nightModeAction === 'blink'
  const pad = night ? '  ' : ''

  const nightBranch = !night ? '' : `    if isNightMode() then
      if cursor then blankCounters(); cursor = nil end
${blink ? `      applyNightBlink()
      os.sleep(5) -- Comprueba la hora cada 5 segundos
` : `      for _, step in ipairs(SEQUENCE) do
        -- step.night: duración de este paso con el verde nocturno
        local dur = step.night or step.duration
        if dur > 0 then
          setAll(step.states)
          os.sleep(dur)
        end
      end
`}    else
`

  return `local function main()
  local cursor = nil -- instante (uptime) en que empieza el paso actual
  while true do
${nightBranch}${pad}    if not cursor then cursor = computer.uptime() end
${pad}    for i, step in ipairs(SEQUENCE) do
${pad}      if type(step.states) == "string" and step.states == "ALL_RED" then
${pad}        turnOnAll("Red", false)
${pad}      else
${pad}        setAll(step.states)
${pad}      end

${pad}      -- si nos atrasamos mucho (lag del servidor), se resincroniza
${pad}      local now0 = computer.uptime()
${pad}      if now0 - cursor > 2 then shiftCounters(now0 - cursor); cursor = now0 end

${pad}      startCounters(i, cursor)
${pad}      cursor = cursor + step.duration

${pad}      while true do
${pad}        local now = computer.uptime()
${pad}        refreshCounters(now)
${pad}        if now >= cursor then break end
${pad}        os.sleep(math.min(0.1, cursor - now))
${pad}      end
${pad}    end
${night ? '    end\n' : ''}  end
end
`
}

// Segundo archivo: asistente que se corre a mano una vez y guarda
// /home/contadores.cfg. Solo cambian las etiquetas de las preguntas.
export function generateCountersConfig(store) {
  const counters = activeCounters(store)
  if (counters.length === 0) return ''

  const questions = counters
    .map(c => `new.${c.name} = choose(${luaString(`Contador ${c.name}${oneLine(c.label) ? ` (${oneLine(c.label)})` : ''}`)})`)
    .join('\n')

  return `-- Semaluca: asistente de contadores
-- Corre este programa una vez; guarda las pantallas en /home/contadores.cfg
local component = require("component")
local serialization = require("serialization")

if not component.isAvailable("gpu") then
  print("Este computador no tiene GPU.")
  return
end

local gpu = component.gpu
local CFG_PATH = "/home/contadores.cfg"
local termScreen = gpu.getScreen()

local segments = {A={1,1,6,1}, F={1,1,1,5}, B={6,1,1,5}, G={1,5,6,1}, E={1,5,1,5}, C={6,5,1,5}, D={1,9,6,1}}
local numToSeg = {[1]={"B","C"}, [2]={"A","B","G","E","D"}, [3]={"A","B","G","C","D"}, [4]={"F","G","B","C"}, [5]={"A","F","G","C","D"}, [6]={"A","F","E","D","C","G"}, [7]={"A","B","C"}, [8]={"A","B","C","D","E","F","G"}, [9]={"A","B","C","D","F","G"}}

-- Dibuja el numero n (1-9) en blanco sobre fondo azul, centrado.
local function mark(addr, n)
  gpu.bind(addr)
  pcall(gpu.setResolution, 15, 9)
  local w, h = gpu.getResolution()
  gpu.setBackground(0x0000AA); gpu.fill(1, 1, w, h, " ")
  gpu.setBackground(0xFFFFFF)
  for _, sName in ipairs(numToSeg[n] or {}) do
    local s = segments[sName]
    gpu.fill(4 + s[1], s[2], s[3], s[4], " ")
  end
end

local function blank(addr)
  gpu.bind(addr, false)
  local w, h = gpu.getResolution()
  gpu.setBackground(0x000000); gpu.fill(1, 1, w, h, " ")
end

local function ask(prompt)
  io.write(prompt)
  local r = io.read() or ""
  r = r:lower():gsub("%s+", "")
  return r
end

-- Pantallas distintas a la de esta terminal (maximo 9 para que el numero quepa).
local list = {}
for addr in component.list("screen") do
  if addr ~= termScreen and #list < 9 then list[#list + 1] = addr end
end

if #list == 0 then
  print("No encuentro otras pantallas conectadas a este computador.")
  return
end

for i, addr in ipairs(list) do mark(addr, i) end
if termScreen then gpu.bind(termScreen, false) end

print("Cada pantalla muestra ahora un numero grande (1 a " .. #list .. ").")
print("La pantalla de esta terminal no se marca: es la opcion T.")
print("")

-- Devuelve una lista de pantallas (un contador puede tener varias:
-- numeros separados por coma, por ejemplo  1,2).
local taken = {}
local function choose(label)
  while true do
    local r = ask(label .. " -> numero(s) separados por coma, T = esta terminal, Enter = omitir: ")
    if r == "" then return nil end
    local picked, ok = {}, true
    for tok in r:gmatch("[^,;]+") do
      local addr
      if tok == "t" then addr = termScreen else addr = list[tonumber(tok) or 0] end
      if addr and not taken[addr] then
        taken[addr] = true
        picked[#picked + 1] = addr
      else
        ok = false
      end
    end
    if ok and #picked > 0 then return picked end
    for _, a in ipairs(picked) do taken[a] = nil end
    print("Respuesta no valida o esa pantalla ya esta usada.")
  end
end

local new = {}
${questions}

-- Conserva lo que ya estaba guardado si se omitio alguno.
local cfg = {}
local f = io.open(CFG_PATH, "r")
if f then
  local data = f:read("*a"); f:close()
  local t = serialization.unserialize(data)
  if type(t) == "table" then cfg = t end
end
for name, v in pairs(new) do cfg[name] = v end

local out = io.open(CFG_PATH, "w")
if not out then
  print("[X] No pude escribir " .. CFG_PATH)
else
  out:write(serialization.serialize(cfg)); out:close()
  print("Guardado en " .. CFG_PATH)
end

for _, addr in ipairs(list) do blank(addr) end
if termScreen then gpu.bind(termScreen, false) end
print("Listo. Reinicia el script del semaforo para que use las pantallas.")
`
}
