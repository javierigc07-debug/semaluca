<script setup>
import { useTrafficStore } from '../stores/trafficStore'

const store = useTrafficStore()

const steps = [
  { num: 1, title: 'Plantilla', icon: 'M4 12h16M12 4v16' },
  { num: 2, title: 'Global', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z' },
  { num: 3, title: 'Fases', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
  { num: 4, title: 'Exportar', icon: 'M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4' }
]

const goHome = () => {
  if (confirm("¿Volver al inicio? Se podría perder el progreso no guardado.")) {
    store.currentStep = 0
  }
}
</script>

<template>
  <aside class="wizard-sidebar">
    <!-- Logo -->
    <button @click="goHome" class="sidebar-logo" title="Inicio">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    </button>

    <!-- Steps -->
    <nav class="sidebar-steps">
      <!-- Progress line -->
      <div class="sidebar-progress-track">
        <div 
          class="sidebar-progress-fill" 
          :style="{ height: ((store.currentStep - 1) / (steps.length - 1)) * 100 + '%' }"
        ></div>
      </div>

      <button
        v-for="step in steps"
        :key="step.num"
        @click="store.currentStep = step.num"
        class="sidebar-step"
        :class="{
          'sidebar-step--active': store.currentStep === step.num,
          'sidebar-step--done': store.currentStep > step.num,
          'sidebar-step--pending': store.currentStep < step.num
        }"
        :title="step.title"
      >
        <div class="sidebar-step-icon">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
            <path stroke-linecap="round" stroke-linejoin="round" :d="step.icon" />
          </svg>
        </div>
        <span class="sidebar-step-label">{{ step.title }}</span>
      </button>
    </nav>

    <!-- Home button -->
    <button @click="goHome" class="sidebar-home" title="Volver al inicio">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    </button>
  </aside>
</template>

<style scoped>
.wizard-sidebar {
  width: 72px;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px 0;
  gap: 8px;
  background: rgba(10, 15, 28, 0.6);
  backdrop-filter: blur(20px);
  border-right: 1px solid rgba(255, 255, 255, 0.05);
  z-index: 30;
  flex-shrink: 0;
}

.sidebar-logo {
  width: 44px;
  height: 44px;
  border-radius: 14px;
  background: rgba(59, 130, 246, 0.15);
  color: #3b82f6;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  margin-bottom: 24px;
  border: none;
  cursor: pointer;
}
.sidebar-logo:hover {
  background: rgba(59, 130, 246, 0.25);
  transform: scale(1.05);
}

.sidebar-steps {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  position: relative;
  padding: 12px 0;
}

.sidebar-progress-track {
  position: absolute;
  left: 50%;
  top: 12px;
  bottom: 12px;
  width: 2px;
  background: rgba(255, 255, 255, 0.06);
  transform: translateX(-50%);
  border-radius: 1px;
  z-index: 0;
}
.sidebar-progress-fill {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  background: linear-gradient(to bottom, #3b82f6, #22c55e);
  border-radius: 1px;
  transition: height 0.5s cubic-bezier(0.4, 0, 0.2, 1);
}

.sidebar-step {
  position: relative;
  z-index: 1;
  width: 56px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 10px 0;
  border: none;
  background: none;
  cursor: pointer;
  transition: all 0.2s;
}

.sidebar-step-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: rgba(148, 163, 184, 0.6);
}

.sidebar-step-label {
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: rgba(148, 163, 184, 0.4);
  transition: color 0.3s;
}

/* Active */
.sidebar-step--active .sidebar-step-icon {
  background: rgba(59, 130, 246, 0.2);
  border-color: rgba(59, 130, 246, 0.5);
  color: #3b82f6;
  box-shadow: 0 0 20px rgba(59, 130, 246, 0.3), inset 0 0 12px rgba(59, 130, 246, 0.1);
}
.sidebar-step--active .sidebar-step-label {
  color: #3b82f6;
}

/* Done */
.sidebar-step--done .sidebar-step-icon {
  background: rgba(34, 197, 94, 0.1);
  border-color: rgba(34, 197, 94, 0.3);
  color: #22c55e;
}
.sidebar-step--done .sidebar-step-label {
  color: rgba(34, 197, 94, 0.7);
}

/* Pending */
.sidebar-step--pending {
  opacity: 0.5;
}
.sidebar-step--pending:hover {
  opacity: 0.7;
}

/* Hover effect */
.sidebar-step:hover .sidebar-step-icon {
  transform: scale(1.08);
  border-color: rgba(255, 255, 255, 0.2);
}

.sidebar-home {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  color: rgba(148, 163, 184, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  margin-top: 8px;
}
.sidebar-home:hover {
  background: rgba(255, 255, 255, 0.08);
  color: white;
}
</style>
