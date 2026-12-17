<script setup lang="ts">
// Mounts a Preact demo from docs/demos into the (Vue) page. Preact and the
// library are only loaded in the browser, after the page has hydrated.
import { onBeforeUnmount, onMounted, ref } from "vue"

const props = defineProps<{ demo: string }>()

type DemoModule = { default: (props: object) => unknown }
const demos = import.meta.glob<DemoModule>("../../demos/*.tsx")

const el = ref<HTMLElement>()
const error = ref("")
let unmount: (() => void) | undefined

onMounted(async () => {
  const load = demos[`../../demos/${props.demo}.tsx`]
  if (!load) {
    error.value = `Unknown demo "${props.demo}"`
    return
  }

  const [{ h, render }, demo] = await Promise.all([import("preact"), load()])
  const target = el.value
  if (!target) return

  render(h(demo.default as never, {}), target)
  unmount = () => render(null, target)
})

onBeforeUnmount(() => unmount?.())
</script>

<template>
  <div class="preact-demo">
    <p v-if="error" class="preact-demo__error">{{ error }}</p>
    <div ref="el" />
  </div>
</template>
