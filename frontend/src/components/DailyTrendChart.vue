<template>
  <section class="stats-card stats-card--chart">
    <header class="stats-card__header">
      <div class="stats-card__heading">
        <h3 class="stats-card__title">每日按键趋势</h3>
        <p class="stats-card__subtitle">
          最近 30 天 · 累计
          <span class="stats-card__stat">{{ formatNumber(total) }}</span> 次
        </p>
      </div>
    </header>

    <div
      ref="wrapEl"
      class="chart-wrap"
      :class="{ loading }"
      @mousemove="onMove"
      @mouseleave="hide"
    >
      <svg
        v-if="width > 0 && height > 0"
        class="chart"
        :viewBox="`0 0 ${width} ${height}`"
        role="img"
        :aria-label="ariaLabel"
      >
        <defs>
          <linearGradient id="trend-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" class="area-top" />
            <stop offset="100%" class="area-bottom" />
          </linearGradient>
        </defs>

        <g class="grid">
          <line
            v-for="tick in yTicks"
            :key="`grid-${tick.value}`"
            :x1="pad.left"
            :x2="width - pad.right"
            :y1="tick.y"
            :y2="tick.y"
            :class="{ baseline: tick.value === 0 }"
          />
          <text
            v-for="tick in yTicks"
            :key="`ylabel-${tick.value}`"
            :x="pad.left - 6"
            :y="tick.y + 3"
            text-anchor="end"
          >{{ tick.label }}</text>
        </g>

        <path v-if="hasData" :d="areaPath" fill="url(#trend-area)" />
        <path :d="linePath" class="line" />

        <g class="x-labels">
          <text
            v-for="tick in xTicks"
            :key="tick.key"
            :x="tick.x"
            :y="height - 5"
            :text-anchor="tick.anchor"
          >{{ tick.label }}</text>
        </g>

        <g v-if="hoverPoint" class="guide">
          <line
            :x1="hoverPoint.x"
            :x2="hoverPoint.x"
            :y1="pad.top"
            :y2="height - pad.bottom"
          />
          <circle :cx="hoverPoint.x" :cy="hoverPoint.y" r="3" class="dot" />
        </g>
      </svg>

      <p v-if="!loading && !hasData" class="chart-empty">最近 30 天暂无按键数据</p>

      <Teleport to="body">
        <HoverTooltip
          :x="mouseX"
          :y="mouseY"
          :title="hoverTitle"
          :lines="hoverLines"
        />
      </Teleport>
    </div>
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import HoverTooltip from "./HoverTooltip.vue";
import {
  addDays,
  formatDateKey,
  formatDateLabel,
  formatShortDate,
  parseDateKey,
  todayKey,
} from "../lib/date";

const props = defineProps({
  data: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
  days: { type: Number, default: 30 },
});

const pad = Object.freeze({ top: 8, right: 8, bottom: 18, left: 30 });

const today = ref(todayKey());
const wrapEl = ref(null);
const width = ref(0);
const height = ref(0);
const mouseX = ref(0);
const mouseY = ref(0);
const hoverIndex = ref(-1);

let raf = null;
let observer = null;

const numberFormatter = new Intl.NumberFormat("zh-CN");
const compactFormatter = new Intl.NumberFormat("zh-CN", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function formatNumber(value) {
  return numberFormatter.format(Number(value) || 0);
}

function formatCompact(value) {
  return compactFormatter.format(Number(value) || 0);
}

const series = computed(() => {
  const n = props.days;
  const end = parseDateKey(today.value);
  const start = addDays(end, -(n - 1));
  return Array.from({ length: n }, (_, i) => {
    const key = formatDateKey(addDays(start, i));
    return { key, total: Number(props.data?.[key]) || 0 };
  });
});

const total = computed(() => series.value.reduce((sum, point) => sum + point.total, 0));
const hasData = computed(() => total.value > 0);
const maxValue = computed(() => Math.max(1, ...series.value.map((point) => point.total)));

const plotWidth = computed(() => Math.max(1, width.value - pad.left - pad.right));
const plotHeight = computed(() => Math.max(1, height.value - pad.top - pad.bottom));

function xFor(index) {
  const n = series.value.length;
  if (n <= 1) return pad.left + plotWidth.value / 2;
  return pad.left + (plotWidth.value * index) / (n - 1);
}

function yFor(value) {
  const ratio = Math.min(value, maxValue.value) / maxValue.value;
  return pad.top + plotHeight.value * (1 - ratio);
}

const coords = computed(() =>
  series.value.map((point, index) => ({
    ...point,
    x: xFor(index),
    y: yFor(point.total),
  }))
);

const linePath = computed(() =>
  coords.value
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(" ")
);

const areaPath = computed(() => {
  const points = coords.value;
  if (!points.length) return "";
  const baseline = height.value - pad.bottom;
  const head = `M${points[0].x.toFixed(1)} ${baseline}`;
  const body = points.map((point) => `L${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
  const tail = `L${points[points.length - 1].x.toFixed(1)} ${baseline} Z`;
  return `${head} ${body} ${tail}`;
});

const yTicks = computed(() => {
  if (!hasData.value) {
    return [{ value: 0, y: yFor(0), label: "0" }];
  }
  const max = maxValue.value;
  const values = max <= 2 ? [0, max] : [0, max / 2, max];
  return values.map((value) => ({
    value,
    y: yFor(value),
    label: formatCompact(value),
  }));
});

const xTicks = computed(() => {
  const n = coords.value.length;
  if (n === 0) return [];
  const raw = [
    0,
    Math.round((n - 1) / 4),
    Math.round((n - 1) / 2),
    Math.round((3 * (n - 1)) / 4),
    n - 1,
  ];
  const indexes = [...new Set(raw)].filter((index) => index >= 0 && index < n);
  return indexes.map((index, position) => ({
    key: coords.value[index].key,
    x: coords.value[index].x,
    label: index === n - 1 ? "今天" : formatShortDate(coords.value[index].key),
    anchor:
      position === 0 ? "start" : position === indexes.length - 1 ? "end" : "middle",
  }));
});

const hoverPoint = computed(() =>
  hoverIndex.value >= 0 ? coords.value[hoverIndex.value] : null
);
const hoverTitle = computed(() =>
  hoverPoint.value ? formatDateLabel(hoverPoint.value.key) : ""
);
const hoverLines = computed(() =>
  hoverPoint.value
    ? [{ label: "按键次数", value: `${formatNumber(hoverPoint.value.total)} 次` }]
    : []
);
const ariaLabel = computed(
  () => `最近 ${props.days} 天每日按键趋势，累计 ${formatNumber(total.value)} 次`
);

function setMouse(event) {
  if (raf) cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    mouseX.value = event.clientX;
    mouseY.value = event.clientY;
  });
}

function onMove(event) {
  setMouse(event);
  if (!wrapEl.value) return;
  const rect = wrapEl.value.getBoundingClientRect();
  const x = event.clientX - rect.left;
  if (x < pad.left - 8 || x > width.value - pad.right + 8) {
    hoverIndex.value = -1;
    return;
  }
  const n = series.value.length;
  if (n === 0) return;
  const index = n <= 1 ? 0 : Math.round(((x - pad.left) / plotWidth.value) * (n - 1));
  hoverIndex.value = Math.max(0, Math.min(n - 1, index));
}

function hide() {
  hoverIndex.value = -1;
}

const refreshToday = () => {
  today.value = todayKey();
};

const handleVisibility = () => {
  if (document.visibilityState === "visible") {
    refreshToday();
  }
};

onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    width.value = Math.round(entry.contentRect.width);
    height.value = Math.round(entry.contentRect.height);
  });
  if (wrapEl.value) observer.observe(wrapEl.value);
  document.addEventListener("visibilitychange", handleVisibility);
  window.addEventListener("focus", refreshToday);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  if (raf) cancelAnimationFrame(raf);
  document.removeEventListener("visibilitychange", handleVisibility);
  window.removeEventListener("focus", refreshToday);
});

watch(today, hide);
watch(
  () => props.data,
  hide
);
</script>

<style scoped>
.chart-wrap {
  position: relative;
  flex: 1 1 auto;
  min-height: 112px;
  transition: opacity var(--dur-med) var(--ease-out);
}

.chart-wrap.loading {
  opacity: 0.5;
}

.chart {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.grid line {
  stroke: rgba(20, 24, 31, 0.07);
  stroke-width: 1;
  stroke-dasharray: 3 4;
}

.grid line.baseline {
  stroke: rgba(20, 24, 31, 0.12);
  stroke-dasharray: none;
}

.grid text {
  fill: var(--text-3);
  font-family: var(--font-mono);
  font-size: 9px;
}

.x-labels text {
  fill: var(--text-3);
  font-family: var(--font-mono);
  font-size: 9px;
}

.line {
  fill: none;
  stroke: var(--accent);
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.area-top {
  stop-color: var(--accent);
  stop-opacity: 0.18;
}

.area-bottom {
  stop-color: var(--accent);
  stop-opacity: 0;
}

.guide line {
  stroke: var(--border-strong);
  stroke-width: 1;
  stroke-dasharray: 3 3;
}

.dot {
  fill: var(--accent);
  stroke: var(--surface-solid);
  stroke-width: 1.5;
}

.chart-empty {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  color: var(--text-3);
  font-size: var(--fs-sm);
  pointer-events: none;
}
</style>
