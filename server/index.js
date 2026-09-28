import { WebSocketServer } from 'ws';
import http from 'http';

const wss = new WebSocketServer({ port: 8080 });

// Estado inicial de las intersecciones piloto
const intersections = {
  1: { id: 1, name: "Av. La Raíz con Calle 72", phase: 1, maxPhases: 3, isEmergency: false, isManual: false, image: "/img/av_raiz.png", type: "T", connected: false, lastTelemetry: 0 },
  2: { id: 2, name: "Cruce Norte", phase: 1, maxPhases: 5, isEmergency: false, isManual: false, image: null, type: "cross", connected: false, lastTelemetry: 0 },
  3: { id: 3, name: "Cruce Sur", phase: 1, maxPhases: 3, isEmergency: false, isManual: false, image: null, type: "cross", connected: true }
};



// Función para enviar el estado a todos los clientes conectados
function broadcastState() {
  const data = JSON.stringify({
    type: 'state_update',
    intersections: Object.values(intersections)
  });
  
  wss.clients.forEach(client => {
    if (client.readyState === 1) { // OPEN
      client.send(data);
    }
  });
}

// Simulador: Cambiar la fase automáticamente cada 5 segundos (solo para 3 si no está en manual, 1 y 2 son reales)
setInterval(() => {
  let changed = false;
  for (const id in intersections) {
    if (id === '1' || id === '2') continue; // OMITIR LAS INTERSECCIONES REALES (MINECRAFT REAL)
    
    const inter = intersections[id];
    if (!inter.isEmergency && !inter.isManual) {
      inter.phase = (inter.phase % inter.maxPhases) + 1;
      changed = true;
    }
  }
  if (changed) {
    broadcastState();
  }
}, 5000);

// Comprobar la conexión con Minecraft cada 2 segundos para las reales (1 y 2)
setInterval(() => {
  let changed = false;
  for (const id of [1, 2]) {
    const inter = intersections[id];
    if (inter.connected && Date.now() - inter.lastTelemetry > 4000) {
      console.log(`[Minecraft] Conexión perdida con la intersección ${id} (Timeout)`);
      inter.connected = false;
      changed = true;
    }
  }
  if (changed) {
    broadcastState();
  }
}, 2000);

// ==========================================
const pendingCommands = { 1: null, 2: null };

const httpServer = http.createServer((req, res) => {
  if (req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body);
        if (parsed.type === 'telemetry' && (parsed.id === 1 || parsed.id === 2)) {
          const inter = intersections[parsed.id];
          
          if (!inter.connected) {
            console.log(`[Minecraft] Conexión restablecida con intersección ${parsed.id}!`);
          }
          
          inter.connected = true;
          inter.lastTelemetry = Date.now();
          
          if (!inter.isEmergency) {
            inter.phase = parsed.phase;
          }
          
          broadcastState();
          
          let responseCmd = pendingCommands[parsed.id] || null;
          if (inter && inter.isEmergency) {
            responseCmd = 'emergency';
          }
          
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ 
            command: responseCmd,
            isManual: inter ? !!inter.isManual : false
          }));
          pendingCommands[parsed.id] = null; // Clear after sending
        } else {
          res.writeHead(400);
          res.end();
        }
      } catch (e) {
        res.writeHead(500);
        res.end();
      }
    });
  } else {
    res.writeHead(200);
    res.end();
  }
});

httpServer.listen(8081, () => {
  console.log('Servidor HTTP para Minecraft escuchando en el puerto 8081');
});

// ==========================================
// SERVIDOR WEBSOCKET PARA EL DASHBOARD
// ==========================================
wss.on('connection', (ws) => {
  console.log('Nuevo cliente conectado desde el Dashboard');
  
  // Enviar estado inicial nada más conectarse
  ws.send(JSON.stringify({
    type: 'state_update',
    intersections: Object.values(intersections)
  }));

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      console.log('Comando recibido:', data);

      if (data.command === 'force_phase') {
        const inter = intersections[data.id];
        if (inter) {
          inter.phase = data.phase;
          inter.isEmergency = false;
          broadcastState();
          
          if (data.id === 1 || data.id === 2) pendingCommands[data.id] = 'force_phase:' + data.phase;
        }
      } else if (data.command === 'emergency') {
        const inter = intersections[data.id];
        if (inter) {
          inter.isEmergency = true;
          inter.phase = 'ROJO TOTAL';
          broadcastState();
          
          // Reenviar comando a Minecraft
          if (data.id === 1 || data.id === 2) pendingCommands[data.id] = 'emergency';
        }
      } else if (data.command === 'resume') {
        const inter = intersections[data.id];
        if (inter) {
          inter.isEmergency = false;
          inter.phase = 1;
          broadcastState();
          
          // Reenviar comando a Minecraft
          if (data.id === 1 || data.id === 2) pendingCommands[data.id] = 'resume';
        }
      } else if (data.command === 'toggle_manual') {
        const inter = intersections[data.id];
        if (inter) {
          inter.isManual = data.isManual;
          broadcastState();
        }
      }
    } catch (e) {
      console.error('Error parseando mensaje:', e);
    }
  });

  ws.on('close', () => {
    console.log('Cliente desconectado del Dashboard');
  });
});

console.log('Servidor WebSocket de Simulación corriendo en ws://localhost:8080');
