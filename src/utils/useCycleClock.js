// Reloj de la simulación: recorre los pasos de buildSequence segundo a segundo,
// igual que el bucle del Lua exportado.
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'

export function useCycleClock(stepsRef) {
  const stepIndex = ref(0)
  const timeRemaining = ref(0)
  let timer = null

  const steps = computed(() => stepsRef.value || [])
  const currentStep = computed(() => steps.value[stepIndex.value] || null)
  const cycleLength = computed(() => steps.value.reduce((t, s) => t + s.duration, 0))

  // Segundos transcurridos desde el inicio del ciclo (para la línea de tiempo)
  const elapsed = computed(() => {
    let t = 0
    for (let i = 0; i < stepIndex.value && i < steps.value.length; i++) t += steps.value[i].duration
    return t + ((currentStep.value?.duration ?? 0) - timeRemaining.value)
  })

  const startStep = (index) => {
    stepIndex.value = index
    timeRemaining.value = steps.value[index]?.duration ?? 0
  }

  const tick = () => {
    if (steps.value.length === 0) return
    timeRemaining.value--
    if (timeRemaining.value <= 0) startStep((stepIndex.value + 1) % steps.value.length)
  }

  // Si cambia la secuencia (otra plantilla, otros tiempos) se reinicia el ciclo
  watch(steps, () => startStep(0))

  onMounted(() => {
    startStep(0)
    timer = setInterval(tick, 1000)
  })
  onUnmounted(() => clearInterval(timer))

  return { stepIndex, timeRemaining, currentStep, cycleLength, elapsed }
}
