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
  <div class="flex min-h-screen w-full flex-col bg-asphalt-900 text-paint">
    <transition name="fade" mode="out-in">
      <AdminDashboard v-if="authStore.isAdmin && store.currentStep === -1" />

      <LoginScreen v-else-if="store.currentStep === -2" />

      <WelcomeScreen v-else-if="store.currentStep === 0" />

      <!-- Monitor en vivo -->
      <div v-else-if="store.currentStep === 5" class="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-6 sm:px-6">
        <LiveDashboard />
      </div>

      <div v-else class="flex min-h-screen w-full flex-col">
        <WizardHeader />

        <main class="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pb-4 pt-6 sm:px-6">
          <transition name="step" mode="out-in">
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
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.step-enter-active,
.step-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.step-enter-from {
  opacity: 0;
  transform: translateX(12px);
}
.step-leave-to {
  opacity: 0;
  transform: translateX(-12px);
}

.slide-up-enter-active,
.slide-up-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.slide-up-enter-from,
.slide-up-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>
