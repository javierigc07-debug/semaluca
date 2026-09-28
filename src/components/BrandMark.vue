<script setup>
// Logotipo: un cabezal horizontal de tres luces con borde reflectivo amarillo
defineProps({
  withName: { type: Boolean, default: true }
})
</script>

<template>
  <span class="inline-flex items-center gap-2.5">
    <svg viewBox="0 0 46 20" class="h-5 w-auto shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="44" height="18" rx="5" fill="#0e0f10" stroke="#f2c400" stroke-width="2" />
      <circle cx="11" cy="10" r="4.5" fill="#f2482f" fill-opacity="0.25" />
      <circle cx="23" cy="10" r="4.5" fill="#ffa826" fill-opacity="0.25" />
      <circle cx="35" cy="10" r="4.5" fill="#25d49b" />
    </svg>
    <span v-if="withName" class="text-lg font-extrabold leading-none tracking-tight text-paint">Semaluca</span>
  </span>
</template>
