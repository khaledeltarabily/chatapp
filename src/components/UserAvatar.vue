<template>
  <span
    class="avatar"
    :style="{ width: size + 'px', height: size + 'px', fontSize: size * 0.4 + 'px', background }"
    aria-hidden="true"
  >
    {{ isRoom ? '#' : initials }}
  </span>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  name: { type: String, required: true },
  size: { type: Number, default: 37 },
  isRoom: { type: Boolean, default: false }
})

const initials = computed(() =>
  props.name.split(' ').filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase()
)

// Same name -> same color, on every client.
const background = computed(() => {
  if (props.isRoom) return '#1B47DB'
  let hash = 0
  for (const char of props.name) hash = (hash * 31 + char.codePointAt(0)) | 0
  return `hsl(${Math.abs(hash) % 360} 55% 45%)`
})
</script>

<style scoped>
.avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border-radius: 50%;
  color: #fff;
  font-weight: 500;
  user-select: none;
}
</style>
