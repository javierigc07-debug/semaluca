<script setup>
import { onMounted } from 'vue'
import { useTrafficStore } from '../stores/trafficStore'
import { useAuthStore } from '../stores/authStore'

const store = useTrafficStore()
const authStore = useAuthStore()

onMounted(() => {
  store.loadSavedConfigs()
  store.loadGlobalPresets()
})

const goToLogin = () => {
  store.currentStep = -2
}

const goToDashboard = () => {
  if (authStore.isAdmin) {
    store.currentStep = -1
  } else {
    // If we had a specific user dashboard we would go there, otherwise we just start wizard
    store.currentStep = 1 
  }
}

const startWizard = () => {
  store.currentStep = 1
}

const loadProject = (id) => {
  store.loadConfig(id)
  store.currentStep = 4 // Lleva a la vista final
}

const deleteProject = (id) => {
  if(confirm("¿Estás seguro de eliminar este proyecto guardado?")) {
    store.deleteConfig(id)
  }
}

const features = [
  {
    title: 'Generador Lua a Medida',
    desc: 'Motor de compilación ultraligero que traduce tus parámetros en código nativo de OpenComputers, libre de dependencias y listo para ejecutar.',
    icon: 'M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4'
  },
  {
    title: 'Mapeo Preciso',
    desc: 'Soporte total para todas las configuraciones de semaforos y señales peatonales.',
    icon: 'M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7'
  },
  {
    title: 'Arquitectura Segura',
    desc: 'Sistema envuelto en un entorno pcall inquebrantable. Detecta interrupciones y activa el modo de emergencia automáticamente.',
    icon: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z'
  }
]
</script>

<template>
  <div class="h-full w-full flex flex-col relative overflow-y-auto overflow-x-hidden bg-[#0a0f18]">
    
    <!-- Navbar Premium -->
    <nav class="w-full flex justify-between items-center px-8 py-5 absolute top-0 left-0 z-50 bg-[#0a0f18]/90 backdrop-blur-xl border-b border-white/5">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 bg-gradient-to-br from-accent-yellow to-yellow-800 rounded-xl flex items-center justify-center shadow-[0_0_15px_rgba(59,130,246,0.4)]">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <span class="text-2xl font-black tracking-tighter text-white">Semaluca</span>
      </div>
      
      <div class="hidden md:flex items-center gap-8">
        <a href="#productos" class="text-sm font-medium text-slate-400 hover:text-white transition-colors scroll-smooth">Productos</a>
        <a href="#" class="text-sm font-medium text-slate-400 hover:text-white transition-colors">Documentación</a>
        <a href="#" class="text-sm font-medium text-slate-400 hover:text-white transition-colors">Precios</a>
        
        <div class="h-6 w-px bg-white/10 mx-2"></div>
        
        <button v-if="!authStore.isLoggedIn" @click="goToLogin" class="text-sm font-medium text-slate-300 hover:text-white transition-colors relative group">
          Iniciar Sesión
        </button>
        <button v-else @click="goToDashboard" class="text-sm font-medium text-accent-yellow hover:text-yellow-400 transition-colors relative group">
          Panel de {{ authStore.isAdmin ? 'Admin' : 'Usuario' }}
        </button>
        <button @click="startWizard" class="text-sm font-semibold bg-white text-dark-900 px-5 py-2.5 rounded-lg hover:bg-slate-200 transition-colors shadow-lg">
          Empezar Gratis
        </button>
      </div>
    </nav>

    <!-- Hero Section -->
    <section class="min-h-[90vh] flex flex-col items-center justify-center relative px-6 pt-32 pb-20">
      <!-- Malla Abstracta y Luz Trasera -->
      <div class="absolute inset-0 flex items-center justify-center opacity-40 pointer-events-none overflow-hidden">
        <div class="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-accent-yellow/20 rounded-full blur-[120px] mix-blend-screen"></div>
        <div class="absolute bottom-1/4 right-1/4 w-[600px] h-[600px] bg-accent-green/10 rounded-full blur-[150px] mix-blend-screen"></div>
        <!-- Grid de fondo -->
        <div class="absolute inset-0" style="background-image: linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px); background-size: 40px 40px;"></div>
      </div>

      <!-- Contenido Principal -->
      <div class="z-10 text-center max-w-5xl mx-auto">
        <div class="inline-flex items-center gap-3 px-5 py-2 rounded-full bg-yellow-500/10 border border-yellow-500/20 mb-8 backdrop-blur-md">
          <span class="relative flex h-3 w-3">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-yellow opacity-75"></span>
            <span class="relative inline-flex rounded-full h-3 w-3 bg-accent-yellow"></span>
          </span>
          <span class="text-sm font-semibold text-yellow-400">Semaluca Engine v2.0 Disponible</span>
        </div>

        <h1 class="text-6xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-slate-400 mb-8 tracking-tighter leading-[1.1]">
          El sistema operativo de <br/>tus intersecciones.
        </h1>
        
        <p class="text-xl md:text-2xl text-slate-400 mb-12 font-medium leading-relaxed max-w-3xl mx-auto">
          Diseña intersecciones lógicas y complejas, visualiza simulaciones en vivo y genera código <span class="text-white">Lua 100% nativo</span> para OpenComputers. Un entorno profesional para Automatizar tus intersecciones.
        </p>

        <div class="flex flex-col sm:flex-row items-center justify-center gap-4">
          <button @click="startWizard" class="w-full sm:w-auto text-lg font-bold bg-accent-yellow text-white px-8 py-4 rounded-xl hover:opacity-90 transition-all shadow-[0_0_25px_var(--tw-shadow-color)] shadow-accent-yellow/40 flex items-center justify-center gap-3 group">
            Crear Configuración
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </button>

          <button @click="store.goToDashboard()" class="w-full sm:w-auto text-lg font-bold bg-accent-purple text-white px-8 py-4 rounded-xl hover:bg-purple-600 transition-all shadow-[0_0_25px_rgba(168,85,247,0.4)] flex items-center justify-center gap-3 group">
            Abrir Dashboard en Vivo
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </button>
          
          <a href="https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=RDdQw4w9WgXcQ&start_radio=1" target="_blank" rel="noopener noreferrer" class="w-full sm:w-auto text-lg font-bold bg-transparent border-2 border-white/10 text-white px-8 py-4 rounded-xl hover:bg-white/5 hover:border-white/20 transition-all flex items-center justify-center gap-3">
            Leer Wiki
          </a>
        </div>

        <!-- Saved Projects Section -->
        <div v-if="store.savedConfigs && store.savedConfigs.length > 0" class="mt-16 w-full max-w-2xl mx-auto text-left">
          <h3 class="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-accent-yellow" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg>
            Proyectos Guardados
          </h3>
          <div class="space-y-3">
            <div v-for="config in store.savedConfigs" :key="config.id" class="bg-[#0b101a]/80 backdrop-blur-md border border-white/10 rounded-xl p-4 flex items-center justify-between hover:border-accent-yellow/30 transition-colors group">
              <div>
                <h4 class="font-bold text-white text-lg">{{ config.name }}</h4>
                <p class="text-sm text-slate-400">Intersección: {{ config.data.intersectionType.toUpperCase() }} | {{ new Date(config.date).toLocaleDateString() }}</p>
              </div>
              <div class="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button @click="loadProject(config.id)" class="bg-accent-yellow/20 text-accent-yellow hover:bg-accent-yellow hover:text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors">
                  Cargar
                </button>
                <button @click="deleteProject(config.id)" class="bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors">
                  Borrar
                </button>
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>

    <!-- Features Grid -->
    <section class="py-24 px-6 relative z-10 bg-[#0a0f18]">
      <div class="max-w-7xl mx-auto">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div v-for="feat in features" :key="feat.title" class="bg-gradient-to-b from-white/5 to-transparent border border-white/10 rounded-3xl p-10 hover:border-white/20 transition-all group">
            <div class="w-12 h-12 rounded-xl bg-accent-yellow/10 flex items-center justify-center mb-6 text-accent-yellow group-hover:scale-110 group-hover:bg-accent-yellow group-hover:text-white transition-all duration-300">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="feat.icon" />
              </svg>
            </div>
            <h3 class="text-2xl font-bold text-white mb-4 tracking-tight">{{ feat.title }}</h3>
            <p class="text-slate-400 leading-relaxed font-medium">{{ feat.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Productos / Modelos de Semáforos Section -->
    <section id="productos" class="py-24 px-6 relative z-10 bg-[#0a0f18] border-t border-white/5">
      <!-- Glow effect for section -->
      <div class="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-[400px] bg-accent-yellow/5 rounded-full blur-[120px] pointer-events-none"></div>

      <div class="max-w-7xl mx-auto relative">
        <div class="text-center mb-16">
          <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 mb-4 backdrop-blur-sm">
            <span class="w-2 h-2 rounded-full bg-accent-yellow animate-pulse"></span>
            <span class="text-xs font-bold text-slate-300 uppercase tracking-wider">Hardware Soportado</span>
          </div>
          <h2 class="text-4xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400 mb-6 tracking-tighter">Nuestros Modelos</h2>
          <p class="text-xl text-slate-400 font-medium max-w-2xl mx-auto">
            Descubre nuestros modelos de semaforos principales. Ideales para diferentes tipos de intersecciones, segun sus necesidades
          </p>
        </div>

        <!-- Plantilla de productos (Placeholders) -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12">
          
          <!-- Producto 1 Placeholder -->
          <div class="group relative bg-gradient-to-b from-white/5 to-transparent border border-white/10 rounded-[2.5rem] overflow-hidden hover:border-accent-yellow/40 transition-all duration-500 flex flex-col shadow-2xl shadow-black/50">
            <!-- Imagen Placeholder -->
            <div class="aspect-video w-full bg-slate-900/80 relative flex items-center justify-center overflow-hidden">
              <div class="absolute inset-0 bg-gradient-to-t from-[#0a0f18] to-transparent z-10 pointer-events-none"></div>
              
              <!-- ESPACIO PARA IMAGEN: Reemplaza este div interno con tu <img> -->
              <img src="/captura1.png" alt="Semáforo Principal" class="w-full h-full object-contain relative z-20 group-hover:scale-110 transition-transform duration-700" />
            </div>
            
            <!-- Contenido del Producto -->
            <div class="p-8 md:p-10 relative z-20 flex-1 flex flex-col">
              <div class="flex justify-between items-start mb-4">
                <h3 class="text-3xl font-black text-white tracking-tight group-hover:text-accent-yellow transition-colors">Semáforo NPB-54</h3>
                <span class="px-3 py-1 bg-accent-yellow/10 text-accent-yellow text-xs font-black tracking-wider uppercase rounded-lg border border-accent-yellow/20">Destacado</span>
              </div>
              <p class="text-slate-400 mb-8 font-medium leading-relaxed">
                Con configuraciones de 4 o 3 luces según necesidad, cuerpo de policarbonato, 12 v, con controlador incorporado.
              </p>
              
              <!-- Funciones destacadas -->
              <div class="mt-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="flex items-start gap-3">
                  <div class="w-10 h-10 shrink-0 rounded-xl bg-accent-yellow/10 flex items-center justify-center text-accent-yellow mt-0.5">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                  </div>
                  <span class="text-sm font-semibold text-slate-300 pt-1">Leds de alta visibilidad</span>
                </div>
                <div class="flex items-start gap-3">
                  <div class="w-10 h-10 shrink-0 rounded-xl bg-accent-yellow/10 flex items-center justify-center text-accent-yellow mt-0.5">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                  </div>
                  <span class="text-sm font-semibold text-slate-300 pt-1">Controlador 12v, ideal para resistir fluctuaciones de voltaje</span>
                </div>
                <div class="flex items-start gap-3">
                  <div class="w-10 h-10 shrink-0 rounded-xl bg-accent-yellow/10 flex items-center justify-center text-accent-yellow mt-0.5">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                  <span class="text-sm font-semibold text-slate-300 pt-1">Cuerpo Policarbonato resistente al impacto y a la intemperie</span>
                </div>
                <div class="flex items-start gap-3">
                  <div class="w-10 h-10 shrink-0 rounded-xl bg-accent-yellow/10 flex items-center justify-center text-accent-yellow mt-0.5">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                  </div>
                  <span class="text-sm font-semibold text-slate-300 pt-1">Facil de configurar</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Producto 2 Placeholder -->
          <div class="group relative bg-gradient-to-b from-white/5 to-transparent border border-white/10 rounded-[2.5rem] overflow-hidden hover:border-accent-purple/40 transition-all duration-500 flex flex-col shadow-2xl shadow-black/50">
            <!-- Imagen Placeholder -->
            <div class="aspect-video w-full bg-slate-900/80 relative flex items-center justify-center overflow-hidden">
              <div class="absolute inset-0 bg-gradient-to-t from-[#0a0f18] to-transparent z-10 pointer-events-none"></div>
              
              <!-- ESPACIO PARA IMAGEN -->
              <img src="/2026-06-11_13.28.01.png" alt="Semáforo PMB-3312" class="w-full h-full object-cover relative z-20 group-hover:scale-110 transition-transform duration-700" />
            </div>
            
            <div class="p-8 md:p-10 relative z-20 flex-1 flex flex-col">
              <div class="flex justify-between items-start mb-4">
                <h3 class="text-3xl font-black text-white tracking-tight group-hover:text-accent-purple transition-colors">Semáforo PMB-3312</h3>
                <span class="px-3 py-1 bg-accent-purple/10 text-accent-purple text-xs font-black tracking-wider uppercase rounded-lg border border-accent-purple/20">Avanzado</span>
              </div>
              <p class="text-slate-400 mb-8 font-medium leading-relaxed">
                Con configuraciones de 4 o 3 luces, cuerpo de policarbonato, 12 v, de fácil configuración. Diseñado con características similares para cruces eficientes.
              </p>
              
              <div class="mt-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="flex items-start gap-3">
                  <div class="w-10 h-10 shrink-0 rounded-xl bg-accent-purple/10 flex items-center justify-center text-accent-purple mt-0.5">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                  </div>
                  <span class="text-sm font-semibold text-slate-300 pt-1">Leds de alta visibilidad</span>
                </div>
                <div class="flex items-start gap-3">
                  <div class="w-10 h-10 shrink-0 rounded-xl bg-accent-purple/10 flex items-center justify-center text-accent-purple mt-0.5">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                  </div>
                  <span class="text-sm font-semibold text-slate-300 pt-1">Controlador 12v integrado</span>
                </div>
                <div class="flex items-start gap-3">
                  <div class="w-10 h-10 shrink-0 rounded-xl bg-accent-purple/10 flex items-center justify-center text-accent-purple mt-0.5">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                  <span class="text-sm font-semibold text-slate-300 pt-1">Cuerpo Policarbonato resistente</span>
                </div>
                <div class="flex items-start gap-3">
                  <div class="w-10 h-10 shrink-0 rounded-xl bg-accent-purple/10 flex items-center justify-center text-accent-purple mt-0.5">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                  </div>
                  <span class="text-sm font-semibold text-slate-300 pt-1">Fácil de configurar</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Producto CTe 05 -->
          <div class="group relative bg-gradient-to-b from-white/5 to-transparent border border-accent-yellow/30 rounded-[2.5rem] overflow-hidden hover:border-accent-yellow/60 transition-all duration-500 flex flex-col shadow-2xl shadow-yellow-900/20">
            <div class="absolute top-4 right-4 z-30 px-3 py-1 bg-yellow-500/20 text-yellow-400 text-xs font-black tracking-wider uppercase rounded-lg border border-yellow-500/30">🇻🇪 Hecho en Vzla</div>
            <div class="aspect-video w-full bg-slate-900/80 relative flex items-center justify-center overflow-hidden">
              <div class="absolute inset-0 bg-gradient-to-t from-[#0a0f18] to-transparent z-10 pointer-events-none"></div>
              <img src="/Modelo 1 (1).png" alt="CTe 05" class="w-full h-full object-contain relative z-20 group-hover:scale-110 transition-transform duration-700" />
            </div>
            
            <div class="p-8 md:p-10 relative z-20 flex-1 flex flex-col">
              <div class="flex justify-between items-start mb-4">
                <h3 class="text-3xl font-black text-white tracking-tight group-hover:text-accent-yellow transition-colors">CTe 05</h3>
              </div>
              <p class="text-slate-400 mb-8 font-medium leading-relaxed">
                Controlador avanzado de 2-8 fases con fase peatonal programable. Equipado con Bluetooth para programación remota en Android.
              </p>
              
              <div class="mt-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="flex items-start gap-3">
                  <div class="w-10 h-10 shrink-0 rounded-xl bg-accent-yellow/10 flex items-center justify-center text-accent-yellow mt-0.5">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                  </div>
                  <span class="text-sm font-semibold text-slate-300 pt-1">App Android</span>
                </div>
                <div class="flex items-start gap-3">
                  <div class="w-10 h-10 shrink-0 rounded-xl bg-accent-yellow/10 flex items-center justify-center text-accent-yellow mt-0.5">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" /></svg>
                  </div>
                  <span class="text-sm font-semibold text-slate-300 pt-1">Módulos Extraíbles</span>
                </div>
                <div class="flex items-start gap-3">
                  <div class="w-10 h-10 shrink-0 rounded-xl bg-accent-yellow/10 flex items-center justify-center text-accent-yellow mt-0.5">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                  </div>
                  <span class="text-sm font-semibold text-slate-300 pt-1">Estabilizador de Voltaje</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Producto DgA3 -->
          <div class="group relative bg-gradient-to-b from-white/5 to-transparent border border-accent-purple/30 rounded-[2.5rem] overflow-hidden hover:border-accent-purple/60 transition-all duration-500 flex flex-col shadow-2xl shadow-purple-900/20">
            <div class="absolute top-4 right-4 z-30 px-3 py-1 bg-yellow-500/20 text-yellow-400 text-xs font-black tracking-wider uppercase rounded-lg border border-yellow-500/30">🇻🇪 Hecho en Vzla</div>
            <div class="aspect-video w-full bg-slate-900/80 relative flex items-center justify-center overflow-hidden">
              <div class="absolute inset-0 bg-gradient-to-t from-[#0a0f18] to-transparent z-10 pointer-events-none"></div>
              <img src="/Modelo 2.png" alt="DgA3" class="w-full h-full object-contain relative z-20 group-hover:scale-110 transition-transform duration-700" />
            </div>
            
            <div class="p-8 md:p-10 relative z-20 flex-1 flex flex-col">
              <div class="flex justify-between items-start mb-4">
                <h3 class="text-3xl font-black text-white tracking-tight group-hover:text-accent-purple transition-colors">DgA3</h3>
              </div>
              <p class="text-slate-400 mb-8 font-medium leading-relaxed">
                Controlador versátil de 2-6 fases con programación presencial mediante teclado y pantalla digital. Robustez garantizada.
              </p>
              
              <div class="mt-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="flex items-start gap-3">
                  <div class="w-10 h-10 shrink-0 rounded-xl bg-accent-purple/10 flex items-center justify-center text-accent-purple mt-0.5">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm14 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" /></svg>
                  </div>
                  <span class="text-sm font-semibold text-slate-300 pt-1">Programación Física</span>
                </div>
                <div class="flex items-start gap-3">
                  <div class="w-10 h-10 shrink-0 rounded-xl bg-accent-purple/10 flex items-center justify-center text-accent-purple mt-0.5">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" /></svg>
                  </div>
                  <span class="text-sm font-semibold text-slate-300 pt-1">Módulos Reemplazables</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Producto Int-sp -->
          <div class="group relative bg-gradient-to-b from-white/5 to-transparent border border-accent-green/30 rounded-[2.5rem] overflow-hidden hover:border-accent-green/60 transition-all duration-500 flex flex-col shadow-2xl shadow-green-900/20">
            <div class="absolute top-4 right-4 z-30 px-3 py-1 bg-yellow-500/20 text-yellow-400 text-xs font-black tracking-wider uppercase rounded-lg border border-yellow-500/30">🇻🇪 Hecho en Vzla</div>
            <div class="aspect-video w-full bg-slate-900/80 relative flex items-center justify-center overflow-hidden">
              <div class="absolute inset-0 bg-gradient-to-t from-[#0a0f18] to-transparent z-10 pointer-events-none"></div>
              <img src="/Modelo 3.png" alt="Int-sp" class="w-full h-full object-contain relative z-20 group-hover:scale-110 transition-transform duration-700" />
            </div>
            
            <div class="p-8 md:p-10 relative z-20 flex-1 flex flex-col">
              <div class="flex justify-between items-start mb-4">
                <h3 class="text-3xl font-black text-white tracking-tight group-hover:text-accent-green transition-colors">Int-sp (Escolar)</h3>
                <span class="px-3 py-1 bg-accent-green/10 text-accent-green text-xs font-black tracking-wider uppercase rounded-lg border border-accent-green/20">Escolar</span>
              </div>
              <p class="text-slate-400 mb-8 font-medium leading-relaxed">
                Controlador enfocado en zonas escolares, con encendido programable por hora pico. Programación vía Bluetooth.
              </p>
              
              <div class="mt-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="flex items-start gap-3">
                  <div class="w-10 h-10 shrink-0 rounded-xl bg-accent-green/10 flex items-center justify-center text-accent-green mt-0.5">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                  <span class="text-sm font-semibold text-slate-300 pt-1">Hora Pico Automática</span>
                </div>
                <div class="flex items-start gap-3">
                  <div class="w-10 h-10 shrink-0 rounded-xl bg-accent-green/10 flex items-center justify-center text-accent-green mt-0.5">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                  </div>
                  <span class="text-sm font-semibold text-slate-300 pt-1">App Bluetooth</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>

    <!-- Footer -->
    <footer class="border-t border-white/5 py-12 bg-[#0a0f18] text-center">
      <p class="text-sm font-medium text-slate-600">© 2026 Semaluca Interface. Desarrollado y optimizado para OpenComputers.</p>
    </footer>
  </div>
</template>
