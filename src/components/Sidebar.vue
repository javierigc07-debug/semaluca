<script setup>
import { defineEmits } from 'vue'
import { useTrafficStore } from '../stores/trafficStore'
import { generateLua } from '../utils/LuaGenerator'

const props = defineProps({
  currentView: String
})

const emit = defineEmits(['update:currentView'])
const store = useTrafficStore()

const handleExport = () => {
  const code = generateLua(store)
  console.log("--- CÓDIGO LUA GENERADO ---")
  console.log(code)
  alert("Código Lua generado en la consola (F12 para ver)")
}
</script>

<template>
  <aside class="w-72 h-full glass-panel flex flex-col z-10 relative overflow-hidden">
    <!-- Header -->
    <div class="p-8 border-b border-white/10 bg-gradient-to-br from-white/5 to-transparent">
      <h1 class="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-accent-yellow via-accent-purple to-accent-green mb-2">
        Semaluca
      </h1>
      <p class="text-sm text-slate-400 font-medium">Controller Setup</p>
    </div>
    
    <!-- Navigation -->
    <nav class="flex-1 p-6 space-y-3">
      <button 
        @click="emit('update:currentView', 'setup')"
        class="w-full text-left px-5 py-4 rounded-xl transition-all flex items-center gap-4 font-semibold"
        :class="currentView === 'setup' ? 'bg-accent-yellow/20 text-accent-yellow border border-accent-yellow/30' : 'text-slate-400 hover:bg-white/5 hover:text-white'"
      >
        <span class="w-2.5 h-2.5 rounded-full" :class="currentView === 'setup' ? 'bg-accent-yellow' : 'bg-slate-600'"></span>
        Plantilla Base
      </button>

      <button 
        @click="emit('update:currentView', 'phases')"
        class="w-full text-left px-5 py-4 rounded-xl transition-all flex items-center gap-4 font-semibold"
        :class="currentView === 'phases' ? 'bg-accent-green/20 text-accent-green border border-accent-green/30' : 'text-slate-400 hover:bg-white/5 hover:text-white'"
      >
        <span class="w-2.5 h-2.5 rounded-full" :class="currentView === 'phases' ? 'bg-accent-green' : 'bg-slate-600'"></span>
        Tiempos / Fases
      </button>

      <button 
        @click="emit('update:currentView', 'config')"
        class="w-full text-left px-5 py-4 rounded-xl transition-all flex items-center gap-4 font-semibold"
        :class="currentView === 'config' ? 'bg-accent-yellow/20 text-accent-yellow border border-accent-yellow/30' : 'text-slate-400 hover:bg-white/5 hover:text-white'"
      >
        <span class="w-2.5 h-2.5 rounded-full" :class="currentView === 'config' ? 'bg-accent-yellow' : 'bg-slate-600'"></span>
        Configuración
      </button>
    </nav>

    <!-- Footer Action -->
    <div class="p-6 border-t border-white/10 bg-white/5">
      <button @click="handleExport" class="w-full btn-primary py-4 flex items-center justify-center gap-3 text-lg">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
        Generar Lua
      </button>
    </div>
  </aside>
</template>
