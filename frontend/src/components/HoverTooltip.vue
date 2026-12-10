<template>
  <Transition name="tooltip-fade">
    <div v-if="visible && title" class="tooltip" :style="style" role="tooltip">
      <div class="title">{{ title }}</div>
      <div v-for="line in lines" :key="line.label" class="line">
        <span class="line-label">{{ line.label }}</span>
        <span class="line-value">{{ line.value }}</span>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { computed, ref, watch } from "vue";

const props = defineProps({
  x: { type: Number, default: 0 },
  y: { type: Number, default: 0 },
  title: { type: String, default: "" },
  lines: { type: Array, default: () => [] },
});

// 控制显示（用于动画 & 延迟消失）
const visible = ref(false);

let showTimer = null;
let hideTimer = null;

watch(
  () => props.title,
  (val) => {
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    if (val) {
      showTimer = setTimeout(() => {
        visible.value = true;
      }, 80);
    } else {
      hideTimer = setTimeout(() => {
        visible.value = false;
      }, 120);
    }
  }
);

// 跟随鼠标 + 边界处理
const style = computed(() => {
  let x = props.x + 14;
  let y = props.y + 14;
  const width = 190;
  const height = 84;
  if (x + width > window.innerWidth) {
    x -= width + 28;
  }
  if (y + height > window.innerHeight) {
    y -= height + 28;
  }
  return {
    position: "fixed",
    left: x + "px",
    top: y + "px",
    pointerEvents: "none",
    zIndex: 9999,
  };
});
</script>

<style scoped>
.tooltip {
  min-width: 150px;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(24, 28, 36, 0.86);
  color: #fff;
  font-size: var(--fs-sm);
  backdrop-filter: blur(14px);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
  transform-origin: top left;
}

.tooltip-fade-enter-active,
.tooltip-fade-leave-active {
  transition: opacity 0.14s ease, transform 0.14s var(--ease-out);
}

.tooltip-fade-enter-from {
  opacity: 0;
  transform: scale(0.94) translateY(4px);
}

.tooltip-fade-enter-to,
.tooltip-fade-leave-from {
  opacity: 1;
  transform: scale(1) translateY(0);
}

.tooltip-fade-leave-to {
  opacity: 0;
  transform: scale(0.96) translateY(2px);
}

.title {
  margin-bottom: 5px;
  font-weight: 600;
}

.line {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  line-height: 1.6;
}

.line-label {
  opacity: 0.62;
  white-space: nowrap;
}

.line-value {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
