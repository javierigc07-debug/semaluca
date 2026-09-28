<script setup>
import { onMounted, computed, ref } from 'vue'
import { useTrafficStore } from '../stores/trafficStore'
import { useAuthStore } from '../stores/authStore'
import { buildSequence, buildRedStates } from '../utils/sequence'
import { lampState, signalTypeFor, groupBySide } from '../utils/lamps'
import { useCycleClock } from '../utils/useCycleClock'
import { useInstallPrompt } from '../utils/useInstallPrompt'
import BrandMark from './BrandMark.vue'
import IntersectionMap from './IntersectionMap.vue'
import TimingDiagram from './TimingDiagram.vue'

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
  store.currentStep = authStore.isAdmin ? -1 : 1
}

const startWizard = () => {
  store.currentStep = 1
}

const loadProject = (id) => {
  store.loadConfig(id)
  store.currentStep = 4 // Lleva a la vista final
}

const deleteProject = (id) => {
  if (confirm('¿Borrar este proyecto guardado? No se puede deshacer.')) {
    store.deleteSavedConfig(id)
  }
}

const TYPE_NAMES = { '4-way': 'Cruce en cruz', '3-way': 'Cruce en T', custom: 'Personalizado' }

// Cruce de ejemplo de la portada: recto y giro a la izquierda por cada eje,
// con el mismo motor de secuencia que usa el Lua exportado
const demo = {
  hardwareModel: 'DgA3',
  globalSettings: { globalYellowTime: 3, globalRedTime: 2 },
  phases: [
    { name: 'Norte y Sur', greenTime: 10, signals: [{ lights: '1, 2', type: 'Full' }] },
    { name: 'Giros Norte y Sur', greenTime: 5, signals: [{ lights: '5, 6', type: 'Left' }] },
    { name: 'Este y Oeste', greenTime: 10, signals: [{ lights: '3, 4', type: 'Full' }] },
    { name: 'Giros Este y Oeste', greenTime: 5, signals: [{ lights: '7, 8', type: 'Left' }] }
  ]
}
const demoSides = groupBySide({ 1: 'N', 5: 'N', 2: 'S', 6: 'S', 3: 'E', 7: 'E', 4: 'W', 8: 'W' })
const demoSteps = computed(() => buildSequence(demo))
const demoRed = buildRedStates(demo.phases)
const { currentStep: demoStep, timeRemaining, elapsed } = useCycleClock(demoSteps)
const demoPhase = computed(() => demoStep.value?.phaseIndex ?? 0)
const demoLamp = id => lampState(demoStep.value, demoRed, id)
const demoType = id => signalTypeFor(demo.phases, demoPhase.value, id)
const STEP_WORDS = { green: 'en verde', blink: 'flecha intermitente', yellow: 'en ámbar', red: 'despeje en rojo' }

const steps = [
  { title: 'Tipo de cruce', text: 'Cruce en cruz, en T o personalizado, y cuántos semáforos tiene.' },
  { title: 'Tiempos globales', text: 'Ámbar, rojo de despeje y un modo nocturno que sigue la hora del juego.' },
  { title: 'Fases', text: 'Qué luces se encienden juntas y cuánto dura cada verde. Si dos movimientos se cruzan, te avisa.' },
  { title: 'Código Lua', text: 'Revisa el ciclo en la simulación y copia el programa. Si algo falla en la computadora, pasa a modo de emergencia.' }
]

const controllers = [
  {
    name: 'CTe 05', tag: 'Avanzado', image: '/modelos/cte05-cerrado.webp', inside: '/modelos/cte05-abierto.webp',
    desc: 'De 2 a 8 fases, con fase peatonal programable. Lo configuras desde la app de Semaluca, en la computadora o en tu Android.',
    specs: ['App de Semaluca para Android', 'Módulos extraíbles', 'Estabilizador de voltaje']
  },
  {
    name: 'DgA3', tag: 'Básico', image: '/modelos/dga3.webp',
    desc: 'De 2 a 6 fases. Se programa en sitio con su teclado y pantalla digital.',
    specs: ['Programación en sitio', 'Módulos reemplazables']
  },
  {
    name: 'Int-sp', tag: 'Escolar', image: '/modelos/int-sp.webp',
    desc: 'Pensado para zonas escolares: se enciende solo en las horas pico que le indiques.',
    specs: ['Horario de hora pico', 'App de Semaluca para Android']
  }
]

// Controladores con la tapa abierta (los que tienen foto por dentro)
const opened = ref({})

const { canInstall, installed, install } = useInstallPrompt()
const APP_SPEC = 'App de Semaluca para Android'

const lights = [
  {
    name: 'NPB-54', image: '/modelos/npb-54.webp', fit: 'object-cover',
    desc: 'Cabezal de 3 o 4 luces en policarbonato, a 12 V y con controlador incorporado.',
    specs: ['LED de alta visibilidad', 'Controlador de 12 V', 'Resistente a la intemperie']
  },
  {
    name: 'PMB-3312', image: '/modelos/pmb-3312.webp', fit: 'object-cover',
    desc: 'Cabezal de 3 o 4 luces a 12 V, pensado para avenidas con mucho tránsito.',
    specs: ['LED de alta visibilidad', 'Controlador de 12 V integrado', 'Fácil de configurar']
  }
]
</script>

<template>
  <div class="min-h-screen w-full bg-asphalt-900">
    <!-- Navegación -->
    <header class="sticky top-0 z-40 border-b border-asphalt-700 bg-asphalt-900/95 backdrop-blur">
      <nav class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <a href="#" class="rounded-md" aria-label="Semaluca, inicio"><BrandMark /></a>
        <div class="flex items-center gap-1 sm:gap-2">
          <a href="#modelos" class="btn-ghost hidden sm:inline-flex">Modelos</a>
          <button v-if="canInstall" @click="install" class="btn-ghost hidden whitespace-nowrap md:inline-flex">Instalar app</button>
          <a href="https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=RDdQw4w9WgXcQ&start_radio=1" target="_blank" rel="noopener noreferrer" class="btn-ghost hidden sm:inline-flex">Wiki</a>
          <button v-if="!authStore.isLoggedIn || authStore.isGuest" @click="goToLogin" class="btn-ghost whitespace-nowrap">Iniciar sesión</button>
          <button v-else @click="goToDashboard" class="btn-ghost whitespace-nowrap">
            {{ authStore.isAdmin ? 'Panel de administración' : authStore.currentUser.username }}
          </button>
          <button @click="startWizard" class="btn-primary hidden whitespace-nowrap sm:inline-flex">Crear un cruce</button>
        </div>
      </nav>
    </header>

    <main>
      <!-- Portada: el producto funcionando -->
      <section class="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1fr_minmax(0,30rem)] lg:gap-14 lg:pb-24 lg:pt-20">
        <div class="max-w-xl">
          <h1 class="[text-wrap:balance] text-[2.6rem] font-black leading-[1.02] tracking-[-0.025em] text-paint sm:text-6xl lg:text-[4.25rem]">
            Programa los semáforos de tu cruce.
          </h1>
          <p class="mt-6 max-w-[34rem] text-lg leading-relaxed text-paint-dim">
            Elige el tipo de intersección, reparte las luces en fases y mira el ciclo completo antes de cargarlo.
            Semaluca escribe el programa Lua para tu computadora de OpenComputers.
          </p>
          <div class="mt-8 flex flex-wrap gap-3">
            <button @click="startWizard" class="btn-primary px-6 py-3.5 text-base">Crear un cruce</button>
            <button @click="store.goToDashboard()" class="btn-outline px-6 py-3.5 text-base">Abrir el monitor en vivo</button>
          </div>
          <p v-if="authStore.isGuest" class="mt-5 text-sm text-paint-faint">
            Estás como invitado: tus proyectos se borran al recargar la página.
          </p>
        </div>

        <figure class="panel overflow-hidden">
          <div class="flex items-baseline justify-between gap-4 border-b border-asphalt-700 px-4 py-3">
            <div class="min-w-0">
              <p class="truncate font-bold text-paint">{{ demo.phases[demoPhase].name }}</p>
              <p class="text-sm text-paint-dim">{{ STEP_WORDS[demoStep?.kind] || '' }}</p>
            </div>
            <p class="num shrink-0 text-3xl font-semibold text-paint" aria-live="off">
              {{ timeRemaining }}<span class="ml-1 text-base text-paint-faint">s</span>
            </p>
          </div>
          <div class="aspect-square w-full bg-asphalt-950">
            <IntersectionMap type="4-way" :sides="demoSides" :lamp-for="demoLamp" :type-for="demoType" />
          </div>
          <div class="border-t border-asphalt-700 px-4 pb-2 pt-3">
            <TimingDiagram :steps="demoSteps" :phases="demo.phases" :elapsed="elapsed" :active-phase="demoPhase" compact />
          </div>
          <figcaption class="sr-only">Simulación de un cruce de ejemplo con cuatro fases</figcaption>
        </figure>
      </section>

      <!-- Proyectos guardados -->
      <section v-if="store.savedConfigs.length" class="border-t border-asphalt-700 bg-asphalt-950/40">
        <div class="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h2 class="text-2xl font-extrabold tracking-tight">Tus proyectos</h2>
          <ul class="mt-5 divide-y divide-asphalt-700 rounded-lg border border-asphalt-700 bg-asphalt-800">
            <li v-for="config in store.savedConfigs" :key="config.id" class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div class="min-w-0">
                <p class="truncate font-bold text-paint">{{ config.name }}</p>
                <p class="text-sm text-paint-dim">
                  {{ TYPE_NAMES[config.data.intersectionType] || config.data.intersectionType }},
                  {{ config.data.phases.length }} {{ config.data.phases.length === 1 ? 'fase' : 'fases' }},
                  guardado el {{ new Date(config.date).toLocaleDateString('es-VE') }}
                </p>
              </div>
              <div class="flex gap-2">
                <button @click="loadProject(config.id)" class="btn-outline">Abrir</button>
                <button @click="deleteProject(config.id)" class="btn-ghost hover:text-lamp-red">Borrar</button>
              </div>
            </li>
          </ul>
        </div>
      </section>

      <!-- Cómo funciona: es literalmente el asistente -->
      <section class="border-t border-asphalt-700">
        <div class="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <h2 class="max-w-md text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">Cuatro pasos, del cruce al código</h2>
          <ol class="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            <li v-for="(step, i) in steps" :key="step.title" class="relative pt-6">
              <!-- Línea de carril: continua lo recorrido, discontinua lo que falta -->
              <span class="absolute left-0 right-0 top-0 h-[3px]" :class="i === 0 ? 'bg-pole' : 'lane-dash'" aria-hidden="true"></span>
              <span class="num text-sm text-pole">{{ i + 1 }}</span>
              <h3 class="mt-1 text-xl font-bold text-paint">{{ step.title }}</h3>
              <p class="mt-2 leading-relaxed text-paint-dim">{{ step.text }}</p>
            </li>
          </ol>
          <button @click="startWizard" class="btn-primary mt-12 px-6 py-3.5 text-base">Empezar por el tipo de cruce</button>
        </div>
      </section>

      <!-- Modelos -->
      <section id="modelos" class="scroll-mt-16 border-t border-asphalt-700 bg-asphalt-950/40">
        <div class="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <div class="max-w-2xl">
            <h2 class="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">Controladores</h2>
            <p class="mt-3 text-lg text-paint-dim">Los tres se diseñaron y se fabrican en Venezuela. Elige el tuyo en el primer paso del asistente.</p>
          </div>

          <div class="mt-10 grid gap-6 md:grid-cols-3">
            <article v-for="c in controllers" :key="c.name" class="flex flex-col overflow-hidden rounded-lg border border-asphalt-700 bg-asphalt-800">
              <div class="relative">
                <img
                  :src="opened[c.name] ? c.inside : c.image"
                  :alt="opened[c.name] ? `Controlador ${c.name} con la tapa abierta, se ven sus módulos` : `Controlador ${c.name} instalado en un poste`"
                  class="aspect-[16/10] w-full object-cover"
                  loading="lazy"
                />
                <button
                  v-if="c.inside"
                  @click="opened[c.name] = !opened[c.name]"
                  :aria-pressed="!!opened[c.name]"
                  class="absolute bottom-3 right-3 rounded-md bg-asphalt-950/85 px-3 py-1.5 text-sm font-bold text-paint backdrop-blur transition-colors hover:bg-asphalt-950"
                >{{ opened[c.name] ? 'Cerrar la tapa' : 'Ver por dentro' }}</button>
              </div>
              <div class="flex flex-1 flex-col p-5">
                <div class="flex items-baseline justify-between gap-3">
                  <h3 class="text-2xl font-extrabold tracking-tight">{{ c.name }}</h3>
                  <span class="text-sm font-semibold text-pole">{{ c.tag }}</span>
                </div>
                <p class="mt-2 leading-relaxed text-paint-dim">{{ c.desc }}</p>
                <ul class="mt-4 space-y-1.5 border-t border-asphalt-700 pt-4 text-sm text-paint">
                  <li v-for="s in c.specs" :key="s" class="flex gap-2">
                    <span class="mt-[0.45rem] h-1.5 w-1.5 shrink-0 rounded-full bg-pole"></span>
                    <a v-if="s === APP_SPEC" href="#app" class="underline decoration-pole/50 underline-offset-2 hover:decoration-pole">{{ s }}</a>
                    <template v-else>{{ s }}</template>
                  </li>
                </ul>
              </div>
            </article>
          </div>

          <h2 class="mt-20 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">Semáforos</h2>
          <div class="mt-8 grid gap-6 md:grid-cols-2">
            <article v-for="l in lights" :key="l.name" class="overflow-hidden rounded-lg border border-asphalt-700 bg-asphalt-800">
              <img :src="l.image" :alt="`Semáforo ${l.name} en una avenida`" class="aspect-video w-full" :class="l.fit" loading="lazy" />
              <div class="grid gap-4 p-5 sm:grid-cols-[1fr_auto]">
                <div>
                  <h3 class="text-2xl font-extrabold tracking-tight">{{ l.name }}</h3>
                  <p class="mt-2 leading-relaxed text-paint-dim">{{ l.desc }}</p>
                </div>
                <ul class="space-y-1.5 text-sm text-paint sm:border-l sm:border-asphalt-700 sm:pl-5">
                  <li v-for="s in l.specs" :key="s" class="flex gap-2"><span class="mt-[0.45rem] h-1.5 w-1.5 shrink-0 rounded-full bg-pole"></span>{{ s }}</li>
                </ul>
              </div>
            </article>
          </div>
        </div>
      </section>
      <!-- App instalable -->
      <section id="app" class="scroll-mt-16 border-t border-asphalt-700">
        <div class="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-[1fr_auto] lg:py-20">
          <div class="max-w-xl">
            <h2 class="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">Semaluca en tu Android</h2>
            <p class="mt-3 text-lg leading-relaxed text-paint-dim">
              Instálala desde Chrome y ábrela desde la pantalla de inicio, como cualquier app. Funciona sin conexión y tus proyectos se quedan guardados en el teléfono.
            </p>

            <p v-if="installed" class="mt-6 inline-flex items-center gap-2 rounded-md border border-lamp-green/40 bg-lamp-green/10 px-4 py-2.5 font-semibold" role="status">
              <span class="h-2.5 w-2.5 rounded-full bg-lamp-green" aria-hidden="true"></span>
              Ya tienes la app instalada
            </p>
            <button v-else-if="canInstall" @click="install" class="btn-primary mt-6 px-6 py-3.5 text-base">Instalar la app</button>
            <ol v-else class="mt-6 space-y-2 text-paint">
              <li class="flex gap-3"><span class="num text-pole">1</span>Abre esta página en Chrome, en tu Android.</li>
              <li class="flex gap-3"><span class="num text-pole">2</span>Toca el menú <span class="font-bold" aria-label="de tres puntos">⋮</span> arriba a la derecha.</li>
              <li class="flex gap-3"><span class="num text-pole">3</span>Elige «Instalar app» o «Añadir a la pantalla de inicio».</li>
            </ol>
          </div>

          <!-- Así se ve en la pantalla de inicio -->
          <div class="mx-auto flex h-80 w-44 flex-col items-center gap-2 rounded-[2rem] border-[6px] border-asphalt-700 bg-asphalt-950 px-6 pt-14" aria-hidden="true">
            <img src="/icons/icon-192.png" alt="" class="h-20 w-20 rounded-[1.4rem]" />
            <span class="text-sm font-semibold text-paint">Semaluca</span>
          </div>
        </div>
      </section>
    </main>

    <footer class="border-t border-asphalt-700">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-paint-faint sm:px-6">
        <BrandMark :with-name="false" />
        <p>© 2026 Semaluca. Hecho en Venezuela para OpenComputers.</p>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.lane-dash {
  background: repeating-linear-gradient(90deg, #5d6368 0 14px, transparent 14px 24px);
}
</style>
