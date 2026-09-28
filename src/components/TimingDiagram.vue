<script setup>
// Diagrama de tiempos del ciclo: una fila por fase y el tiempo en horizontal.
// Cada fila está en rojo salvo en su ventana de verde, ámbar y despeje.
import { computed, ref, watch } from 'vue'

const props = defineProps({
  steps: { type: Array, required: true },
  phases: { type: Array, required: true },
  // Segundos transcurridos del ciclo; si se pasa, se dibuja el cursor
  elapsed: { type: Number, default: null },
  activePhase: { type: Number, default: null },
  compact: { type: Boolean, default: false }
})

const total = computed(() => props.steps.reduce((t, s) => t + s.duration, 0))

const rows = computed(() => {
  let t = 0
  const byPhase = props.phases.map((phase, i) => ({ index: i, name: phase.name || `Fase ${i + 1}`, segments: [] }))
  for (const step of props.steps) {
    const row = byPhase[step.phaseIndex]
    if (row) row.segments.push({ kind: step.kind, start: t, duration: step.duration })
    t += step.duration
  }
  return byPhase
})

const pct = s => `${(s / (total.value || 1)) * 100}%`

const tickStep = computed(() => {
  const candidates = [5, 10, 15, 20, 30, 60, 120]
  return candidates.find(c => total.value / c <= (props.compact ? 4 : 8)) || 300
})
const ticks = computed(() => {
  const out = []
  // La última marca deja sitio a la etiqueta del total
  for (let s = 0; s <= total.value - tickStep.value * 1.25; s += tickStep.value) out.push(s)
  return out
})

const hasBlink = computed(() => props.steps.some(s => s.kind === 'blink'))

// Al volver a empezar el ciclo el cursor salta sin animación
const jump = ref(false)
watch(() => props.elapsed, (now, before) => {
  jump.value = before != null && now < before
})

const KIND_LABEL = { green: 'Verde', blink: 'Flecha intermitente', yellow: 'Ámbar', red: 'Despeje en rojo' }
</script>

<template>
  <div class="w-full">
    <div v-if="!total" class="rounded-md border border-dashed border-asphalt-600 px-4 py-6 text-center text-sm text-paint-faint">
      Añade una fase con luces y tiempo de verde para ver el ciclo.
    </div>

    <div v-else class="flex gap-3">
      <!-- Nombres de fase -->
      <div class="shrink-0" :class="compact ? 'w-32 sm:w-36' : 'w-28 sm:w-44'">
        <div
          v-for="row in rows"
          :key="row.index"
          class="flex min-w-0 items-center gap-2 text-sm transition-colors"
          :class="[compact ? 'h-6' : 'h-7', activePhase === row.index ? 'text-paint' : 'text-paint-dim']"
        >
          <span class="num text-xs text-paint-faint">{{ row.index + 1 }}</span>
          <span class="truncate font-semibold">{{ row.name }}</span>
        </div>
      </div>

      <div class="min-w-0 flex-1">
        <div class="relative">
          <div v-for="row in rows" :key="row.index" class="flex items-center" :class="compact ? 'h-6' : 'h-7'">
            <div class="relative w-full overflow-hidden rounded-sm bg-lamp-red/20" :class="compact ? 'h-4' : 'h-5'">
              <div
                v-for="(seg, i) in row.segments"
                :key="i"
                class="seg absolute inset-y-0"
                :class="`seg-${seg.kind}`"
                :style="{ left: pct(seg.start), width: pct(seg.duration) }"
                :title="`${KIND_LABEL[seg.kind]}: ${seg.duration} s`"
              ></div>
            </div>
          </div>

          <!-- Cursor -->
          <div
            v-if="elapsed != null"
            class="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 rounded-full bg-paint shadow-[0_0_0_2px_rgba(27,29,31,0.85)]"
            :class="jump ? '' : 'transition-[left] duration-1000 ease-linear'"
            :style="{ left: pct(elapsed) }"
          ></div>
        </div>

        <!-- Eje de tiempo -->
        <div class="relative mt-1 h-5">
          <span
            v-for="t in ticks"
            :key="t"
            class="num absolute top-0.5 text-[11px] text-paint-faint"
            :class="t === 0 ? '' : '-translate-x-1/2'"
            :style="{ left: pct(t) }"
          >{{ t }}</span>
          <span class="num absolute right-0 top-0.5 text-[11px] text-paint-dim">{{ total }} s</span>
        </div>
      </div>
    </div>

    <ul v-if="total && !compact" class="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-paint-dim">
      <li class="flex items-center gap-1.5"><span class="seg-green h-2.5 w-4 rounded-sm"></span>Verde</li>
      <li v-if="hasBlink" class="flex items-center gap-1.5"><span class="seg-blink h-2.5 w-4 rounded-sm"></span>Flecha intermitente</li>
      <li class="flex items-center gap-1.5"><span class="seg-yellow h-2.5 w-4 rounded-sm"></span>Ámbar</li>
      <li class="flex items-center gap-1.5"><span class="seg-red h-2.5 w-4 rounded-sm"></span>Despeje en rojo</li>
      <li class="flex items-center gap-1.5"><span class="h-2.5 w-4 rounded-sm bg-lamp-red/20"></span>Rojo</li>
    </ul>
  </div>
</template>

<style scoped>
.seg {
  border-left: 1px solid rgba(27, 29, 31, 0.6);
}
.seg-green {
  background: #25d49b;
}
.seg-blink {
  background: repeating-linear-gradient(90deg, #25d49b 0 4px, #1a8f6a 4px 8px);
}
.seg-yellow {
  background: #ffa826;
}
.seg-red {
  background: #f2482f;
}
</style>
