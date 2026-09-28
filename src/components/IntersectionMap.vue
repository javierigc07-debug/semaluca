<script setup>
// Planta del cruce vista desde arriba. Tráfico por la derecha: cada brazo tiene
// su carril de entrada a la derecha del conductor, con su cabezal de semáforo
// en la acera de ese lado. Los peatonales van en la otra punta de su cebra.
import { computed } from 'vue'
import { GLYPHS } from '../utils/lamps'

const props = defineProps({
  type: { type: String, default: '4-way' },
  // Luces vehiculares por brazo: { N: [ids], E: [...], S: [...], W: [...] }
  sides: { type: Object, required: true },
  // Luces peatonales por la cebra que cruzan, mismo formato
  pedSides: { type: Object, default: () => ({}) },
  // id → { color: 'green' | 'amber' | 'red', blink }
  lampFor: { type: Function, required: true },
  // id → tipo de señal (Full, Left, Straight...)
  typeFor: { type: Function, default: () => 'Full' },
  showFlow: { type: Boolean, default: true }
})

// Ids únicos: puede haber varios mapas en la misma página
const glowId = `lamp-glow-${Math.random().toString(36).slice(2, 8)}`
const tilesId = `${glowId}-tiles`

const legs = computed(() => props.type === '3-way' ? ['N', 'E', 'W'] : ['N', 'E', 'S', 'W'])
const hasLeg = leg => legs.value.includes(leg)

const LABELS = { N: 'Norte', E: 'Este', S: 'Sur', W: 'Oeste' }

// Geometría (viewBox 400×400): calzadas de 120 px centradas en 200
const LO = 140
const HI = 260

// Cebra: franjas paralelas al sentido de la marcha
const zebra = (leg) => {
  const bars = []
  for (let p = LO + 6; p + 8 <= HI - 4; p += 14) {
    if (leg === 'N') bars.push({ x: p, y: 104, w: 8, h: 24 })
    if (leg === 'S') bars.push({ x: p, y: 272, w: 8, h: 24 })
    if (leg === 'E') bars.push({ x: 272, y: p, w: 24, h: 8 })
    if (leg === 'W') bars.push({ x: 104, y: p, w: 24, h: 8 })
  }
  return bars
}

// Línea de pare sobre el carril de entrada
const STOP = {
  N: { x: LO, y: 132, w: 60, h: 4 },
  S: { x: 200, y: 264, w: 60, h: 4 },
  E: { x: 264, y: LO, w: 4, h: 60 },
  W: { x: 132, y: 200, w: 4, h: 60 }
}

// Eje del carril de entrada, de fuera hacia el cruce (para el flujo animado)
const FLOW = {
  N: 'M170 0 V98',
  S: 'M230 400 V302',
  E: 'M400 170 H302',
  W: 'M0 230 H98'
}

// Línea central discontinua de cada brazo
const CENTER = {
  N: 'M200 34 V100',
  S: 'M200 300 V366',
  E: 'M300 200 H340',
  W: 'M60 200 H100'
}

const LABEL_POS = {
  N: { x: 200, y: 22 },
  S: { x: 200, y: 386 },
  E: { x: 386, y: 204 },
  W: { x: 14, y: 204 }
}

// Cabezales: cuerpo negro con borde amarillo reflectivo, en la acera derecha
// del carril de entrada. N y S en horizontal, E y O en vertical.
const heads = computed(() => {
  return legs.value
    .filter(leg => props.sides[leg]?.length)
    .map(leg => {
      const ids = props.sides[leg]
      const n = ids.length
      const pitch = Math.min(28, 118 / n)
      const r = pitch * 0.36
      const thick = pitch + 6
      const len = n * pitch + 8
      const horizontal = leg === 'N' || leg === 'S'
      let x, y
      if (leg === 'N') { x = 134 - len; y = 99 - thick }
      if (leg === 'S') { x = 266; y = 301 }
      if (leg === 'E') { x = 301; y = 134 - len }
      if (leg === 'W') { x = 99 - thick; y = 266 }
      const w = horizontal ? len : thick
      const h = horizontal ? thick : len
      const lamps = ids.map((id, i) => {
        const along = 4 + pitch * (i + 0.5)
        return {
          id,
          cx: horizontal ? x + along : x + thick / 2,
          cy: horizontal ? y + thick / 2 : y + along,
          r
        }
      })
      // Número de cada luz, del lado de la acera
      const labelOffset = thick / 2 + 9
      const labels = lamps.map(l => ({
        id: l.id,
        x: horizontal ? l.cx : (leg === 'E' ? l.cx + labelOffset : l.cx - labelOffset),
        y: horizontal ? (leg === 'N' ? l.cy - labelOffset + 3 : l.cy + labelOffset + 3) : l.cy + 3.5
      }))
      return { leg, x, y, w, h, lamps, labels }
    })
})

// Cabezales peatonales: en la esquina libre al final de cada cebra
const PED_PITCH = 22
const PED_THICK = 26
const pedHeads = computed(() => {
  return legs.value
    .filter(leg => props.pedSides[leg]?.length)
    .map(leg => {
      const ids = props.pedSides[leg]
      const len = ids.length * PED_PITCH + 4
      const vertical = leg === 'N' || leg === 'S'
      let x, y, label
      if (leg === 'N') { x = 264; y = 128 - len; label = { x: x + PED_THICK / 2, y: y - 6, anchor: 'middle' } }
      if (leg === 'S') { x = 136 - PED_THICK; y = 272; label = { x: x + PED_THICK / 2, y: y + len + 13, anchor: 'middle' } }
      if (leg === 'E') { x = 272; y = 264; label = { x: x + len + 6, y: y + 17, anchor: 'start' } }
      if (leg === 'W') { x = 128 - len; y = 136 - PED_THICK; label = { x: x - 6, y: y + 17, anchor: 'end' } }
      const lamps = ids.map((id, i) => {
        const along = 2 + PED_PITCH * (i + 0.5)
        return { id, cx: vertical ? x + PED_THICK / 2 : x + along, cy: vertical ? y + along : y + PED_THICK / 2 }
      })
      return { leg, x, y, w: vertical ? PED_THICK : len, h: vertical ? len : PED_THICK, lamps, label: { ...label, text: ids.join(' ') } }
    })
})

// Peatones cruzando: dos filas en sentidos opuestos sobre la cebra
const WALK = {
  N: ['M146 111H254', 'M254 121H146'],
  S: ['M146 279H254', 'M254 289H146'],
  E: ['M279 146V254', 'M289 254V146'],
  W: ['M111 146V254', 'M121 254V146']
}

const legIsGreen = leg => (props.sides[leg] || []).some(id => props.lampFor(id).color === 'green')
const crossingIsGreen = leg => (props.pedSides[leg] || []).some(id => props.lampFor(id).color === 'green')

const LAMP_FILL = { green: '#25d49b', amber: '#ffa826', red: '#f2482f' }

</script>

<template>
  <svg viewBox="0 0 400 400" class="block h-full w-full" role="img" :aria-label="`Planta del cruce con ${heads.reduce((t, h) => t + h.lamps.length, 0)} semáforos`">
    <defs>
      <filter :id="glowId" x="-100%" y="-100%" width="300%" height="300%">
        <feGaussianBlur stdDeviation="4" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <!-- Baldosas de acera -->
      <pattern :id="tilesId" width="20" height="20" patternUnits="userSpaceOnUse">
        <rect width="20" height="20" fill="#3a3e42" />
        <path d="M20 0H0V20" fill="none" stroke="#33373a" stroke-width="1.5" />
      </pattern>
    </defs>

    <!-- Acera -->
    <rect width="400" height="400" :fill="`url(#${tilesId})`" />

    <!-- Calzadas -->
    <g fill="#26292c">
      <rect v-if="hasLeg('N')" :x="LO" y="0" width="120" :height="HI" />
      <rect v-if="hasLeg('S')" :x="LO" :y="LO" width="120" :height="400 - LO" />
      <rect v-if="hasLeg('W')" x="0" :y="LO" :width="HI" height="120" />
      <rect v-if="hasLeg('E')" :x="LO" :y="LO" :width="400 - LO" height="120" />
    </g>
    <!-- Bordillos -->
    <g fill="none" stroke="#50555a" stroke-width="2">
      <path v-if="hasLeg('N')" :d="`M${LO} 0V${LO}M${HI} 0V${LO}`" />
      <path v-if="hasLeg('S')" :d="`M${LO} 400V${HI}M${HI} 400V${HI}`" />
      <path v-if="hasLeg('W')" :d="`M0 ${LO}H${LO}M0 ${HI}H${LO}`" />
      <path v-if="hasLeg('E')" :d="`M400 ${LO}H${HI}M400 ${HI}H${HI}`" />
      <path v-if="!hasLeg('S')" :d="`M${LO} ${HI}H${HI}`" />
    </g>

    <!-- Pintura vial -->
    <g v-for="leg in legs" :key="`paint-${leg}`">
      <path :d="CENTER[leg]" stroke="#eeeee8" stroke-opacity="0.55" stroke-width="2" stroke-dasharray="10 8" fill="none" />
      <rect v-for="(b, i) in zebra(leg)" :key="i" :x="b.x" :y="b.y" :width="b.w" :height="b.h" fill="#eeeee8" fill-opacity="0.82" />
      <rect :x="STOP[leg].x" :y="STOP[leg].y" :width="STOP[leg].w" :height="STOP[leg].h" fill="#eeeee8" />
      <text :x="LABEL_POS[leg].x" :y="LABEL_POS[leg].y" :text-anchor="leg === 'E' ? 'end' : leg === 'W' ? 'start' : 'middle'"
            fill="#a9aeb2" font-size="12" font-weight="600" font-family="Overpass, sans-serif">{{ LABELS[leg] }}</text>
    </g>

    <!-- Flujo de vehículos en los carriles con verde -->
    <g v-if="showFlow">
      <path
        v-for="leg in legs.filter(legIsGreen)"
        :key="`flow-${leg}`"
        :d="FLOW[leg]"
        class="flow"
        stroke="#25d49b"
        stroke-width="7"
        stroke-linecap="round"
        stroke-dasharray="0.1 18"
        fill="none"
      />
    </g>

    <!-- Peatones cruzando -->
    <g v-if="showFlow">
      <template v-for="leg in legs.filter(crossingIsGreen)" :key="`walk-${leg}`">
        <path v-for="(d, i) in WALK[leg]" :key="i" :d="d" class="walk" stroke="#25d49b" stroke-width="4.5"
              stroke-linecap="round" stroke-dasharray="0.1 16" fill="none" />
      </template>
    </g>

    <!-- Cabezales peatonales -->
    <g v-for="head in pedHeads" :key="`ped-${head.leg}`">
      <rect :x="head.x" :y="head.y" :width="head.w" :height="head.h" rx="5" fill="#0e0f10" stroke="#f2c400" stroke-width="2" />
      <g v-for="lamp in head.lamps" :key="lamp.id">
        <circle :cx="lamp.cx" :cy="lamp.cy" r="9" fill="#17191a" />
        <g :transform="`translate(${lamp.cx} ${lamp.cy}) scale(0.95)`" :filter="`url(#${glowId})`"
           :stroke="LAMP_FILL[lampFor(lamp.id).color]" :fill="LAMP_FILL[lampFor(lamp.id).color]"
           class="ped-glyph" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <template v-if="lampFor(lamp.id).color === 'green'">
            <circle cx="1.4" cy="-6" r="1.7" stroke="none" />
            <path :d="GLYPHS.Crosswalk" fill="none" />
          </template>
          <template v-else>
            <circle cx="0" cy="-5.4" r="1.7" stroke="none" />
            <path :d="GLYPHS.Stand" fill="none" />
          </template>
        </g>
      </g>
      <text :x="head.label.x" :y="head.label.y" :text-anchor="head.label.anchor"
            fill="#eeeee8" font-size="10" font-weight="600" font-family="'Overpass Mono', monospace">{{ head.label.text }}</text>
    </g>

    <!-- Cabezales -->
    <g v-for="head in heads" :key="`head-${head.leg}`">
      <rect :x="head.x" :y="head.y" :width="head.w" :height="head.h" rx="7" fill="#0e0f10" stroke="#f2c400" stroke-width="2.5" />
      <g v-for="lamp in head.lamps" :key="lamp.id" :class="{ blink: lampFor(lamp.id).blink }">
        <circle :cx="lamp.cx" :cy="lamp.cy" :r="lamp.r + 1.5" fill="#050505" />
        <circle
          :cx="lamp.cx" :cy="lamp.cy" :r="lamp.r"
          :fill="LAMP_FILL[lampFor(lamp.id).color]"
          :filter="`url(#${glowId})`"
          class="lamp"
        />
        <g v-if="GLYPHS[typeFor(lamp.id)]" :transform="`translate(${lamp.cx} ${lamp.cy}) scale(${lamp.r / 10})`">
          <circle v-if="typeFor(lamp.id).startsWith('No')" r="6.6" fill="none" stroke="#0e0f10" stroke-width="2" />
          <circle v-if="typeFor(lamp.id) === 'Crosswalk'" cx="1.4" cy="-6" r="1.6" fill="#0e0f10" />
          <path :d="GLYPHS[typeFor(lamp.id)]" fill="none" stroke="#0e0f10" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
        </g>
      </g>
      <text v-for="l in head.labels" :key="`lbl-${l.id}`" :x="l.x" :y="l.y" text-anchor="middle"
            fill="#eeeee8" font-size="10" font-weight="600" font-family="'Overpass Mono', monospace">{{ l.id }}</text>
    </g>
  </svg>
</template>

<style scoped>
.lamp {
  transition: fill 0.25s ease;
}
.flow {
  animation: flow 0.9s linear infinite;
}
.walk {
  animation: walk 1.6s linear infinite;
}
@keyframes walk {
  from { stroke-dashoffset: 16.1; }
  to { stroke-dashoffset: 0; }
}
.ped-glyph {
  transition: stroke 0.25s ease, fill 0.25s ease;
}
@keyframes flow {
  from { stroke-dashoffset: 18.1; }
  to { stroke-dashoffset: 0; }
}
.blink {
  animation: blink 1s steps(1, end) infinite;
}
@keyframes blink {
  50% { opacity: 0.25; }
}
</style>
