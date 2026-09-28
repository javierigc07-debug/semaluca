<script setup>
// Cabezal vertical con lo que muestra una fase durante su verde
import { computed } from 'vue'
import { GLYPHS } from '../utils/lamps'

const props = defineProps({
  signals: { type: Array, default: () => [] }
})

const ORDER = ['Full', 'Straight', 'Left', 'Right', 'UTurn', 'Crosswalk', 'NoLeftTurn', 'NoRightTurn']
const types = computed(() => ORDER.filter(t => props.signals.some(s => s.type === t)))

const PITCH = 30
const height = computed(() => (2 + Math.max(types.value.length, 1)) * PITCH + 8)
const lampY = i => 4 + PITCH * (i + 0.5)
</script>

<template>
  <svg :viewBox="`0 0 38 ${height}`" :style="{ height: `${height * 1.6}px` }" class="w-auto shrink-0" role="img" :aria-label="`Vista previa: ${types.length} ${types.length === 1 ? 'aspecto' : 'aspectos'} en verde`">
    <rect x="1.5" y="1.5" width="35" :height="height - 3" rx="8" fill="#0e0f10" stroke="#f2c400" stroke-width="2.5" />
    <!-- Rojo y ámbar apagados -->
    <circle cx="19" :cy="lampY(0)" r="11" fill="#f2482f" fill-opacity="0.16" />
    <circle cx="19" :cy="lampY(1)" r="11" fill="#ffa826" fill-opacity="0.14" />

    <circle v-if="!types.length" cx="19" :cy="lampY(2)" r="11" fill="#25d49b" fill-opacity="0.12" />

    <g v-for="(t, i) in types" :key="t">
      <template v-if="t === 'Full'">
        <circle cx="19" :cy="lampY(i + 2)" r="11" fill="#25d49b" class="glow-green" />
      </template>
      <template v-else>
        <circle cx="19" :cy="lampY(i + 2)" r="11" fill="#141617" />
        <g :transform="`translate(19 ${lampY(i + 2)}) scale(1.05)`" :stroke="t.startsWith('No') ? '#f2482f' : '#25d49b'" :class="t.startsWith('No') ? '' : 'glow-green'" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <circle v-if="t.startsWith('No')" r="6.6" />
          <circle v-if="t === 'Crosswalk'" cx="1.4" cy="-6" r="1.4" :fill="'#25d49b'" />
          <path :d="GLYPHS[t]" />
        </g>
      </template>
    </g>
  </svg>
</template>

<style scoped>
.glow-green {
  filter: drop-shadow(0 0 4px rgba(37, 212, 155, 0.7));
}
</style>
