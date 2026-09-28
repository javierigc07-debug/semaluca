local component = require("component")

print("---------------------------------")
print("DIAGNOSTICO DE RED DE MINECRAFT")
print("---------------------------------")

if not component.isAvailable("internet") then
    for address, name in component.list("internet") do
        component.setPrimary("internet", address)
        break
    end
end

local inet = component.internet

if inet.isHttpEnabled then
    print("HTTP Habilitado en configuracion: " .. tostring(inet.isHttpEnabled()))
else
    print("El componente no tiene el metodo isHttpEnabled")
end

if inet.isTcpEnabled then
    print("TCP Habilitado en configuracion: " .. tostring(inet.isTcpEnabled()))
end

print("---------------------------------")
print("Probando conexion directa a Google para descartar el Localhost...")

local success, err = pcall(function()
    local handle, reason = inet.request("http://www.google.com")
    if not handle then
        error("Fallo hacia Google: " .. tostring(reason))
    end
    print("Conexion a Google: OK")
end)

if not success then
    print("ERROR GOOGLE: " .. tostring(err))
end

print("---------------------------------")
print("Probando conexion a Localhost (Tu Servidor)...")

local success2, err2 = pcall(function()
    local handle, reason = inet.request("http://127.0.0.1:8081")
    if not handle then
        error("Fallo hacia Localhost: " .. tostring(reason))
    end
    print("Conexion a Localhost: OK")
end)

if not success2 then
    print("ERROR LOCALHOST: " .. tostring(err2))
end
print("---------------------------------")
