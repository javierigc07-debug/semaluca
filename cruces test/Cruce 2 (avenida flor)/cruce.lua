-- Semaluca Engine v2.0
-- Controlador: CTe 05
-- Intersección: 4-WAY
-- Generado Automáticamente & Optimizado para Pantalla Fase 1

local component = require("component")
local traffic = component.traffic_light_card
local os = require("os")
local sides = require("sides")
local colors = require("colors")
local internet = require("internet")
local computer = require("computer")

local rs = nil
if component.isAvailable("redstone") then
  rs = component.redstone
end

-- ==========================================
-- 0. CONEXIÓN AL DASHBOARD (HTTP Polling)
-- ==========================================
local currentPhase = 1
local telemetryEnabled = true
local nextTelemetryCheck = 0
local isManualOverride = false

local function sendTelemetryAndPoll()
    if computer.uptime() < nextTelemetryCheck then return end

    local result = ""
    local success, err = pcall(function()
        local postData = '{"type":"telemetry","id":2,"phase":'..tostring(currentPhase)..'}'
        local handle, reason = internet.request("http://127.0.0.1:8081", postData, {["Content-Type"] = "application/json"})
        if handle then
            for chunk in handle do result = result .. chunk end
        else
            error(reason or "unknown connection error")
        end
    end)
    
    if success and result ~= "" then
        if not telemetryEnabled then
            print("\n[>] Backend web recuperado. Telemetria reanudada.")
            telemetryEnabled = true
        end
        
        if string.find(result, '"isManual":%s*true') then
            isManualOverride = true
        elseif string.find(result, '"isManual":%s*false') then
            isManualOverride = false
        end

        if string.find(result, '"emergency"') then
            error("EMERGENCY_TRIGGER")
        elseif string.find(result, '"force_phase:') then
            local p = string.match(result, '"force_phase:(%d+)"')
            if p then error("FORCE_PHASE:" .. p) end
        end
        
        -- Controlar el ritmo de peticiones para evitar lag en el contador:
        -- Pollear cada 1 segundo si es manual (respuesta rápida), o cada 2 segundos en automático.
        nextTelemetryCheck = computer.uptime() + (isManualOverride and 1 or 2)
    elseif not success then
        telemetryEnabled = false
        nextTelemetryCheck = computer.uptime() + 10
        if not _G.httpErrorPrinted then
            print("\n[!] Backend web no detectado (" .. tostring(err) .. ")")
            print("[!] MODO OFFLINE ACTIVADO: El semaforo funcionara sin lag. Reintentara cada 10s.")
            _G.httpErrorPrinted = true
        end
    end
end

-- ==========================================
-- 1. PANTALLA (Automática, solo Fase 1)
-- ==========================================
local gpu = component.gpu 
gpu.setResolution(15,9)

local segments = {A={1,1,6,1}, F={1,1,1,5}, B={6,1,1,5}, G={1,5,6,1}, E={1,5,1,5}, C={6,5,1,5}, D={1,9,6,1}}
local numToSeg = {[0]={"A","B","C","D","E","F"}, [1]={"B","C"}, [2]={"A","B","G","E","D"}, [3]={"A","B","G","C","D"}, [4]={"F","G","B","C"}, [5]={"A","F","G","C","D"}, [6]={"A","F","E","D","C","G"}, [7]={"A","B","C"}, [8]={"A","B","C","D","E","F","G"}, [9]={"A","B","C","D","F","G"}}

local function updateScreen(time, color)
    gpu.setBackground(0x000000); gpu.fill(1, 1, 15, 9, " ")
    gpu.setBackground(color)
    
    if time < 0 then
        -- Dibujar dos guiones
        local s = segments["G"]
        gpu.fill(1 + s[1] - 1, s[2], s[3], s[4], " ")
        gpu.fill(9 + s[1] - 1, s[2], s[3], s[4], " ")
        return
    end

    time = math.min(99, math.max(0, time)) -- Parche del 99
    local tens = math.floor(time / 10)
    local ones = time % 10
    if numToSeg[tens] then for _, sName in ipairs(numToSeg[tens]) do local s = segments[sName]; gpu.fill(1 + s[1] - 1, s[2], s[3], s[4], " ") end end
    if numToSeg[ones] then for _, sName in ipairs(numToSeg[ones]) do local s = segments[sName]; gpu.fill(9 + s[1] - 1, s[2], s[3], s[4], " ") end end
end

-- ==========================================
-- 2. MOTOR DE TIEMPO FLUIDO
-- ==========================================
local f1_t, f1_c = 0, 0x000000

function wait(seconds)
    local i = 1
    while i <= seconds or isManualOverride do
        local start_t = computer.uptime()
        
        if isManualOverride then
            updateScreen(-1, f1_c) -- Mostrar guiones
        else
            updateScreen(f1_t, f1_c)
            if f1_t > 0 then f1_t = f1_t - 1 end
        end
        
        -- Avisar al Dashboard y escuchar comandos
        sendTelemetryAndPoll()
        
        -- Calcular tiempo exacto restante para mantener el ciclo a 1 segundo clavado
        local elapsed = computer.uptime() - start_t
        local remaining = 1.0 - elapsed
        if remaining > 0 then
            os.sleep(remaining)
        end
        
        if not isManualOverride then
            i = i + 1
        end
    end
end

-- ==========================================
-- 3. LÓGICA DE LUCES Y ENGINE V2.0
-- ==========================================
function setBundledOutput(color, state)
  if rs then rs.setBundledOutput(sides.back, {[color] = state}) end
end

setBundledOutput(colors.white, 200)
setBundledOutput(colors.cyan, 200)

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

local SEQUENCE = {
  -- Fase 1: Fase 1 (Índices 1 y 2)
  { states = {[1]={"GreenArrowLeft", "Green", "StraightGreen"}}, duration = 17 },
  { states = {[1]={"Yellow"}}, duration = 3 },
  -- Fase 2: Fase 2
  { states = {[2]={"Green", "StraightGreen", "GreenArrowLeft"}}, duration = 12 },
  { states = {[2]={"Yellow"}}, duration = 3 },
  -- Fase 3: Fase 3
  { states = {[3]={"Green", "StraightGreen", "GreenArrowLeft"}}, duration = 20 },
  { states = {[3]={"Yellow"}}, duration = 3 },
  -- Fase 4: Fase 4
  { states = {[4]={"Green", "StraightGreen", "GreenArrowLeft"}}, duration = 18 },
  { states = {[4]={"Yellow"}}, duration = 3 },
  -- Fase 5: Peatonal
  { states = {[5]={"Cross"}, [6]={"Cross"}}, duration = 10 },
  { states = {[5]={"DontCross"}, [6]={"DontCross"}}, duration = 3 },
}

RED_STATES = {
  [1]={"Red"},
  [2]={"Red"},
  [3]={"Red"},
  [4]={"Red"},
  [5]={"DontCross"},
  [6]={"DontCross"},
  [7]={"DontCross"},
  [8]={"DontCross"},
  [9]={"DontCross"},
  [10]={"DontCross"},
  [11]={"DontCross"},
  [12]={"DontCross"},
}

function isNightMode()
  local h = tonumber(os.date("%H")) or 0
  local s, e = 23, 5
  if s <= e then
    return h >= s and h < e
  else
    return h >= s or h < e
  end
end

-- ==========================================
-- SECUENCIA INICIAL DE ARRANQUE (Optimizada)
-- ==========================================
turnOnAll("Yellow", true)
f1_t, f1_c = 8, 0xFFCC00
wait(8)
turnOnAll("Red", false)
f1_t, f1_c = 1, 0xFF0000
wait(1)

-- ==========================================
-- 4. BUCLE PRINCIPAL (Con cálculo dinámico)
-- ==========================================
local function main(startPhase)
  startPhase = startPhase or 1

  while true do
    local isNight = isNightMode()
    
    for idx, step in ipairs(SEQUENCE) do
      -- Determinar la fase correspondiente a este paso
      local stepPhase = 5
      if idx <= 2 then stepPhase = 1
      elseif idx <= 4 then stepPhase = 2
      elseif idx <= 6 then stepPhase = 3
      elseif idx <= 8 then stepPhase = 4
      end
      
      -- Si saltamos manualmente, ignorar pasos hasta llegar al inicio de la fase seleccionada
      local targetIdx = (startPhase - 1) * 2 + 1
      if idx >= targetIdx then
        currentPhase = stepPhase
        
        local isGreenPhase = false
        if type(step.states) == "table" and step.duration > 5 then
          isGreenPhase = true
        end
        
        -- Determinar duración final de este bloque
        local dur = step.duration
        if isNight and isGreenPhase then dur = 10 end
        
        -- Inyectar datos al contador de Fase 1
        if idx == 1 then
          -- Fase 1 en Verde
          f1_t, f1_c = dur, 0x00FF00
        elseif idx == 2 then
          -- Fase 1 en Amarillo
          f1_t, f1_c = dur, 0xFFCC00
        elseif idx == 3 then
          -- Fase 1 entra en Rojo: Calcular tiempo dinámico restante del ciclo
          local total_red_time = 0
          for j = 3, #SEQUENCE do
            local temp_step = SEQUENCE[j]
            local temp_dur = temp_step.duration
            local temp_green = (type(temp_step.states) == "table" and temp_dur > 5)
            
            if isNight and temp_green then 
              temp_dur = 10 
            end
            total_red_time = total_red_time + temp_dur
          end
          f1_t, f1_c = total_red_time, 0xFF0000
        end

        -- Actualizar pantalla preventivamente antes de la llamada lenta a setAll
        updateScreen(f1_t, f1_c)
        
        -- Aplicar luces
        if type(step.states) == "string" and step.states == "ALL_RED" then
          turnOnAll("Red", false)
        else
          setAll(step.states)
        end
        
        -- Pausar y actualizar pantalla
        wait(dur)
      end
    end
    
    startPhase = 1 -- Reiniciar el ciclo para la siguiente vuelta
  end
end

-- ==========================================
-- 5. MODO DE EMERGENCIA Y BUCLE MAESTRO
-- ==========================================
local nextPhase = 1

while true do
  local success, err = pcall(main, nextPhase)
  nextPhase = 1 -- Resetear al menos que se fuerce otro

  if not success then
    local errorMsg = tostring(err)
    updateScreen(-1, 0xFF0000) -- Poner guiones rojos
    
    if string.find(errorMsg, "interrupted") then
      print("\n[!] Interrupcion manual detectada. Asegurando cruce y saliendo.")
      turnOnAll("Red", true)
      break -- Salir del programa al pulsar Ctrl+C
      
    elseif string.find(errorMsg, "FORCE_PHASE:") then
      local p = tonumber(string.match(errorMsg, "FORCE_PHASE:(%d+)"))
      if p then
        print("\n[>] SALTO MANUAL A FASE " .. tostring(p))
        turnOnAll("Red", false) -- Poner en rojo brevemente antes de saltar
        isManualOverride = true
        nextPhase = p
      end
      
    elseif string.find(errorMsg, "EMERGENCY_TRIGGER") then
      print("\n[!!!] EMERGENCIA ACTIVADA DESDE DASHBOARD [!!!]")
      turnOnAll("Yellow", true)
      
      -- Quedarse atrapado aquí hasta que el dashboard envíe "none" (continuar)
      local resumed = false
      while not resumed do
        os.sleep(2) -- Preguntar cada 2 segundos para no saturar
        local res = ""
        local ok = pcall(function()
          -- Usamos fase 0 para indicar que estamos en modo pánico
          local postData = '{"type":"telemetry","id":2,"phase":0}'
          local handle = internet.request("http://127.0.0.1:8081", postData, {["Content-Type"] = "application/json"})
          if handle then
            for chunk in handle do res = res .. chunk end
          else
            error("connection lost")
          end
        end)
        
        -- Si nos contesta el servidor y NO dice "emergency", significa que le dieron a Continuar
        if ok and res ~= "" then
          if not string.find(res, '"emergency"') then
            print("\n[>] EMERGENCIA CANCELADA. Reiniciando semaforos...")
            resumed = true
          end
        end
      end
      
    else
      print("\n[X] Error inesperado detectado: " .. errorMsg)
      print("Activando emergencia global.")
      turnOnAll("Yellow", true)
      break -- Salir del programa si es un error de sintaxis
    end
  end
end