local component = require("component")
local traffic = component.traffic_light_card
local os = require("os")
local sides = require("sides")
local computer = require("computer")
local colors = require("colors")
local rs = component.redstone
local internet = require("internet")

-- ==========================================
-- 0. CONEXION AL DASHBOARD (HTTP Polling)
-- ==========================================
local currentPhase = 1

local telemetryEnabled = true
local nextTelemetryCheck = 0
local isManualOverride = false

local function sendTelemetryAndPoll()
    if computer.uptime() < nextTelemetryCheck then return end

    local result = ""
    local success, err = pcall(function()
        local postData = '{"type":"telemetry","id":1,"phase":'..tostring(currentPhase)..'}'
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
        -- Desactivar telemetría y reintentar cada 10 segundos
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
-- 1. PANTALLA (Automática, solo Fase 3)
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

    time = math.min(99, math.max(0, time))
    local tens = math.floor(time / 10)
    local ones = time % 10
    if numToSeg[tens] then for _, sName in ipairs(numToSeg[tens]) do local s = segments[sName]; gpu.fill(1 + s[1] - 1, s[2], s[3], s[4], " ") end end
    if numToSeg[ones] then for _, sName in ipairs(numToSeg[ones]) do local s = segments[sName]; gpu.fill(9 + s[1] - 1, s[2], s[3], s[4], " ") end end
end

-- ==========================================
-- 2. MOTOR DE TIEMPO (Solo f3_t)
-- ==========================================
local f3_t, f3_c = 0, 0x000000

function wait(seconds)
    local i = 1
    while i <= seconds or isManualOverride do
        local start_t = computer.uptime()
        
        if isManualOverride then
            updateScreen(-1, f3_c) -- Mostrar guiones
        else
            updateScreen(f3_t, f3_c)
            if f3_t > 0 then f3_t = f3_t - 1 end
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
-- 3. LÓGICA DE LUCES (Tuya, intacta)
-- ==========================================
function setBundledOutput(color, state) rs.setBundledOutput(sides.back, {[color] = state}) end
function getBundledoutput(color) return rs.getBundledInput(sides.back, color) end

setBundledOutput(colors.white, 200)

local trafficLight = {}
local lightPOS = traffic.listBlockPos()
for i = 1, #lightPOS do trafficLight[i] = lightPOS[i] end

function setLights(id, state, mode, forceClear)
  local f = false; local s = false
  if forceClear ~= false then
    if (type(id) == "table") then
      for itr = 1, #id do if trafficLight[id[itr]] then traffic.clearStates(trafficLight[id[itr]][1], trafficLight[id[itr]][2], trafficLight[id[itr]][3]) end end
    elseif (type(id) == "string" and trafficLight[id]) then
      traffic.clearStates(trafficLight[id][1], trafficLight[id][2], trafficLight[id][3])
    end
  end

  if mode ~= nil then
    if string.lower(mode) == "flash" then s = true; f = true
    elseif string.lower(mode) == "on" then s = true; f = false
    else s = false; f = false end
  else s = false; f = false end

  if (type(id) == "table" and state ~= nil) then
    for itr = 1, #id do if trafficLight[id[itr]] then traffic.setState(trafficLight[id[itr]][1], trafficLight[id[itr]][2], trafficLight[id[itr]][3], state, s, f) end end
  elseif (type(id) == "string" and state ~= nil and trafficLight[id]) then
    traffic.setState(trafficLight[id][1], trafficLight[id][2], trafficLight[id][3], state, s, f)
  end
end

local phase1 = {1}
local phase2 = {2}
local phase3 = {3}
local peatonal = {4,5,6}
local allphases ={1,2,3}

setBundledOutput(colors.cyan, 200)

-- ==========================================
-- SECUENCIA DE PARPADEO INICIAL OBLIGATORIA
-- ==========================================
setLights(allphases, "Yellow", "flash")
f3_t, f3_c = 8, 0xFFCC00
wait(8)
setLights(allphases, "Red", "on")
os.sleep(1)

-- ==========================================
-- 4. BUCLE PRINCIPAL (Tiempos exactos para Fase 3)
-- ==========================================
-- Al arrancar el bucle, la Fase 3 espera los 43s de las primeras fases.
f3_t, f3_c = 43, 0xFF0000 

local function main(startPhase)
  startPhase = startPhase or 1

  while true do
    print("Traffic light us18 Dirt Road")
    
    if startPhase <= 1 then
      isManualOverride = false -- El ciclo se arregló naturalmente
      f3_t, f3_c = 43, 0xFF0000 -- REINICIAR EL CRONOMETRO EXACTO AQUI
      updateScreen(f3_t, f3_c)
      currentPhase = 1
      setLights(phase1, "Green", "on")
      setLights(phase1, "GreenArrowLeft", "on", false)
      wait(10)
    end
    
    if startPhase <= 2 then
      currentPhase = 2
    setLights (phase2, "Green", "on")
    setLights (phase2, "GreenRight", "on", false)
    setLights(phase1, "Green", "on")
    wait(30)
    
      setLights(phase2, "Yellow", "on")
      setLights(phase1, "Yellow", "on")
      wait(3) 
      
      setLights(phase2, "Red", "on")
      setLights(phase1, "Red", "on")
    end
    
    if startPhase <= 3 then
      -- === LA FASE 3 ARRANCA ===
      currentPhase = 3
      f3_t, f3_c = 15, 0x00FF00
      updateScreen(f3_t, f3_c)
    setLights (phase3, "Green", "on")
    setLights (phase3, "GreenArrowRight", "on")
    wait(15)
    
      f3_t, f3_c = 3, 0xFFCC00
      updateScreen(f3_t, f3_c)
    setLights(phase3, "Yellow", "on")
    wait(3) 
    
      f3_t, f3_c = 51, 0xFF0000
      updateScreen(f3_t, f3_c)
      setLights(phase3, "Red", "on")
      -- Inicia su cuenta roja larga (51s totales)
      wait(1)
    
    setLights(peatonal, "Cross", "on")
    wait(6)
    
      setLights(peatonal, "DontCross", "on")
      wait(1)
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
      setLights(allphases, "Red", "flash")
      break -- Salir del programa al pulsar Ctrl+C
      
    elseif string.find(errorMsg, "FORCE_PHASE:") then
      local p = tonumber(string.match(errorMsg, "FORCE_PHASE:(%d+)"))
      if p then
        print("\n[>] SALTO MANUAL A FASE " .. tostring(p))
        setLights(allphases, "Red", "on") -- Poner en rojo brevemente antes de saltar
        isManualOverride = true
        nextPhase = p
      end
      
    elseif string.find(errorMsg, "EMERGENCY_TRIGGER") then
      print("\n[!!!] EMERGENCIA ACTIVADA DESDE DASHBOARD [!!!]")
      setLights(allphases, "Yellow", "flash")
      
      -- Quedarse atrapado aquí hasta que el dashboard envíe "none" (continuar)
      local resumed = false
      while not resumed do
        os.sleep(2) -- Preguntar cada 2 segundos para no saturar
        local res = ""
        local ok = pcall(function()
          -- Usamos fase 0 para indicar que estamos en modo pánico
          local postData = '{"type":"telemetry","id":1,"phase":0}'
          local handle = internet.request("http://127.0.0.1:8081", postData, {["Content-Type"] = "application/json"})
          for chunk in handle do res = res .. chunk end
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
      setLights(allphases, "Red", "flash")
      break -- Salir del programa si es un error de sintaxis o Java real
    end
  end
end