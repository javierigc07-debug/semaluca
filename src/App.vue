<script setup>
import { useTrafficStore } from './stores/trafficStore'
import { useAuthStore } from './stores/authStore'
import WelcomeScreen from './components/WelcomeScreen.vue'
import WizardHeader from './components/WizardHeader.vue'
import WizardFooter from './components/WizardFooter.vue'
import IntersectionSetup from './components/IntersectionSetup.vue'
import GlobalConfig from './components/GlobalConfig.vue'
import PhaseManager from './components/PhaseManager.vue'
import ExportView from './components/ExportView.vue'
import LiveDashboard from './components/LiveDashboard.vue'
import LoginScreen from './components/LoginScreen.vue'
import AdminDashboard from './components/AdminDashboard.vue'

const store = useTrafficStore()
const authStore = useAuthStore()

// Initialize auth state routing
if (authStore.isAdmin) {
  store.currentStep = -1
}
</script>

<template>
  <div class="min-h-screen w-full bg-dark-900 flex flex-col font-sans relative overflow-clip selection:bg-accent-yellow/30 text-white">
    <!-- Ambient Background Glows -->
    <div class="absolute -top-40 -left-40 w-[600px] h-[600px] bg-accent-yellow/10 rounded-full blur-[120px] pointer-events-none mix-blend-screen"></div>
    <div class="absolute -bottom-40 -right-40 w-[800px] h-[800px] bg-white/5 rounded-full blur-[150px] pointer-events-none mix-blend-screen"></div>

    <transition name="fade" mode="out-in">
      <AdminDashboard v-if="authStore.isAdmin && store.currentStep === -1" />
      
      <LoginScreen v-else-if="store.currentStep === -2" />
      
      <WelcomeScreen v-else-if="store.currentStep === 0" />
      
      <div v-else class="flex-1 flex flex-col p-4 md:p-5 max-w-7xl mx-auto w-full relative z-10 min-h-screen">
        <WizardHeader />
        
        <main class="flex-1 relative flex flex-col min-h-0">
          <transition name="slide-up" mode="out-in">
            <IntersectionSetup v-if="store.currentStep === 1" />
            <GlobalConfig v-else-if="store.currentStep === 2" />
            <PhaseManager v-else-if="store.currentStep === 3" />
            <ExportView v-else-if="store.currentStep === 4" />
          </transition>
        </main>

        <WizardFooter />
      </div>
    </transition>
  </div>
</template>

<style>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.3s ease-out;
}
.slide-up-enter-from {
  opacity: 0;
  transform: translateY(20px);
}
.slide-up-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}
</style>
