# Semaluca

Herramienta web para programar los semáforos de un cruce en Minecraft con
OpenComputers. Defines el cruce y sus fases, revisas el ciclo en una
simulación y copias el programa Lua que corre en la computadora del cruce.

## Qué hace

- **Asistente en cuatro pasos**: tipo de cruce (en cruz, en T o personalizado),
  tiempos globales (ámbar, rojo de despeje y modo nocturno), fases y código Lua.
- **Simulación**: una vista del cruce desde arriba y un diagrama de tiempos que
  siguen los mismos pasos que el programa exportado.
- **Validación de colisiones**: avisa cuando dos movimientos de una misma fase
  se cruzan, según el brazo en el que está cada semáforo.
- **Configuración recomendada**: arma las luces y las fases sin colisiones, con
  giro a la izquierda protegido y semáforos peatonales si los necesitas.
- **Plantillas y proyectos guardados** en el navegador.
- **Monitor en vivo** (prueba piloto): muestra el estado de los cruces
  conectados y permite forzar fases o activar la emergencia.
- **App instalable**: se puede instalar en Android o en el escritorio desde
  Chrome y funciona sin conexión.

## En Minecraft

El programa generado necesita una computadora de OpenComputers con la tarjeta
de semáforos (`traffic_light_card`). Si hay un componente `redstone`, también
lo usa. Los números de luz que pongas en Semaluca son los de la tarjeta.

## Uso

Requiere Node.js 18 o superior.

```bash
npm install
npm run dev        # o run.bat en Windows
```

Otros comandos:

```bash
npm test           # tests con Vitest
npm run build      # versión de producción en dist/
npm run preview    # sirve dist/ (aquí se activa la app instalable)
```

Para instalarla como app en un teléfono, la versión de producción tiene que
estar publicada con HTTPS.

## Monitor en vivo

El monitor se conecta a un servidor local incluido en `server/`:

```bash
cd server
npm install
node index.js      # o run.bat
```

- `ws://localhost:8080`: WebSocket al que se conecta el monitor.
- `http://localhost:8081`: recibe la telemetría que envían las computadoras
  desde Minecraft y les responde con los comandos pendientes.

Los cruces de prueba están definidos al inicio de `server/index.js`.

## Usuarios de prueba

Las cuentas se guardan solo en el `localStorage` del navegador; no hay
servidor de usuarios.

| Usuario | Contraseña | Puede |
| --- | --- | --- |
| Invitado | — | Usar el asistente; lo guardado se borra al recargar |
| `user` | `user123` | Usar el asistente y guardar proyectos |
| `admin` | `admin123` | Lo mismo, y administrar las plantillas globales |

## Estructura

```
src/
  components/   Pantallas del asistente, simulación y paneles
  stores/       Estado (Pinia): cruce, fases, proyectos y usuarios
  utils/        Secuencia del ciclo, generador de Lua, colisiones
public/         Imágenes, íconos, manifiesto y service worker de la app
server/         Servidor del monitor en vivo
cruces test/    Programas y capturas de cruces reales de prueba
```
