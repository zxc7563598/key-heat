<template>
  <section class="stats-card stats-card--heat">
    <header class="stats-card__header">
      <div class="stats-card__heading">
        <h3 class="stats-card__title">近一年按键热力图</h3>
        <p class="stats-card__subtitle">
          最近 365 天 · 有记录
          <span class="stats-card__stat">{{ activeDays }}</span> 天 · 累计
          <span class="stats-card__stat">{{ formatNumber(totalCount) }}</span> 次
        </p>
      </div>
      <div class="legend" aria-hidden="true">
        <span class="legend-label">少</span>
        <i v-for="level in 5" :key="level" class="swatch" :class="`level-${level - 1}`"></i>
        <span class="legend-label">多</span>
      </div>
    </header>

    <div class="heat-body" :class="{ loading }">
      <div class="weekday-col">
        <div class="weekday-spacer"></div>
        <div class="weekday-grid">
          <span
            v-for="item in weekdayLabels"
            :key="item.label"
            class="weekday"
            :style="{ gridRow: item.row }"
          >{{ item.label }}</span>
        </div>
      </div>

      <div
        ref="scrollEl"
        class="heat-scroll"
        @mouseleave="hide"
        @scroll="hide"
      >
        <div class="grid-inner">
          <div class="months">
            <span
              v-for="label in monthLabels"
              :key="label.key"
              class="month"
              :style="{ left: `clamp(0px, calc(${label.week} * var(--heat-step)), calc(100% - 30px))` }"
            >{{ label.label }}</span>
          </div>
          <div class="weeks" @mouseover="onHover" @mousemove="onMove">
            <div v-for="(week, wi) in weeks" :key="wi" class="week">
              <div
                v-for="day in week"
                :key="day.key"
                class="cell"
                :class="[
                  `level-${day.level}`,
                  { outside: day.outside, today: day.key === today },
                ]"
                :data-date="day.outside ? null : day.key"
                :data-total="day.outside ? null : day.total"
              ></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <p v-if="!hasData && !loading" class="empty-tip">最近 365 天暂无按键数据，开始监听后这里会生成你的历史热力图</p>

    <Teleport to="body">
      <HoverTooltip
        :x="mouseX"
        :y="mouseY"
        :title="hover ? hover.title : ''"
        :lines="hover ? hover.lines : []"
      />
    </Teleport>
  </section>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import HoverTooltip from "./HoverTooltip.vue";
import { buildHeatScale, heatLevel } from "../lib/heat";
import {
  addDays,
  formatDateKey,
  formatDateLabel,
  formatMonthLabel,
  parseDateKey,
  todayKey,
} from "../lib/date";

const props = defineProps({
  data: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
});

const today = ref(todayKey());
const windowStartKey = computed(() =>
  formatDateKey(addDays(parseDateKey(today.value), -364))
);
const scrollEl = ref(null);
const mouseX = ref(0);
const mouseY = ref(0);
const hover = ref(null);
let raf = null;

const numberFormatter = new Intl.NumberFormat("zh-CN");

function formatNumber(value) {
  return numberFormatter.format(Number(value) || 0);
}

const weekdayLabels = [
  { label: "一", row: 2 },
  { label: "三", row: 4 },
  { label: "五", row: 6 },
];

const model = computed(() => {
  const todayStr = today.value;
  const startKey = windowStartKey.value;

  // 只取固定 365 天窗口内的数据
  const windowEntries = Object.entries(props.data || {})
    .filter(
      ([key, value]) =>
        /^\d{4}-\d{2}-\d{2}$/.test(key) &&
        key >= startKey &&
        key <= todayStr &&
        Number.isFinite(Number(value))
    )
    .map(([key, value]) => [key, Number(value)]);

  const hasData = windowEntries.some(([, value]) => value > 0);
  const scale = buildHeatScale(windowEntries.map(([, value]) => value));
  const totalCount = windowEntries.reduce((sum, [, value]) => sum + value, 0);
  const activeDays = windowEntries.filter(([, value]) => value > 0).length;

  const start = parseDateKey(startKey);
  const end = parseDateKey(todayStr);
  const gridStart = addDays(start, -start.getDay());
  const gridEnd = addDays(end, 6 - end.getDay());

  const weeks = [];
  let cursor = gridStart;
  while (cursor <= gridEnd) {
    const week = [];
    for (let i = 0; i < 7; i++) {
      const key = formatDateKey(cursor);
      const outside = key < startKey || key > todayStr;
      week.push({
        key,
        total: props.data[key] ?? 0,
        level: outside ? 0 : heatLevel(props.data[key] ?? 0, scale),
        outside: Boolean(outside),
      });
      cursor = addDays(cursor, 1);
    }
    weeks.push(week);
  }

  // 月份标签：取每周中 1 号所在列；首周退回范围内的第一天
  const monthLabels = [];
  let lastMonth = null;
  let lastWeek = -Infinity;
  weeks.forEach((week, weekIndex) => {
    let marker = week.find(
      (day) => !day.outside && parseDateKey(day.key).getDate() === 1
    );
    if (weekIndex === 0 && !marker) {
      marker = week.find((day) => !day.outside);
    }
    if (!marker) return;
    const markerDate = parseDateKey(marker.key);
    const monthKey = markerDate.getFullYear() * 12 + markerDate.getMonth();
    if (monthKey === lastMonth) return;
    lastMonth = monthKey;
    if (weekIndex - lastWeek < 2) return;
    lastWeek = weekIndex;
    monthLabels.push({
      key: `${markerDate.getFullYear()}-${markerDate.getMonth()}`,
      label: formatMonthLabel(markerDate),
      week: weekIndex,
    });
  });

  return { weeks, monthLabels, totalCount, activeDays, hasData };
});

const weeks = computed(() => model.value.weeks);
const monthLabels = computed(() => model.value.monthLabels);
const totalCount = computed(() => model.value.totalCount);
const activeDays = computed(() => model.value.activeDays);
const hasData = computed(() => model.value.hasData);

function scrollToEnd() {
  const el = scrollEl.value;
  if (!el) return;
  el.scrollLeft = el.scrollWidth;
}

function hide() {
  hover.value = null;
}

function setMouse(event) {
  if (raf) cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    mouseX.value = event.clientX;
    mouseY.value = event.clientY;
  });
}

function updateHover(cell) {
  if (!cell) {
    hide();
    return;
  }
  const key = cell.dataset.date;
  if (!key || (hover.value && hover.value.key === key)) return;
  const total = Number(cell.dataset.total) || 0;
  hover.value = {
    key,
    title: formatDateLabel(key),
    lines: [{ label: "按键次数", value: `${formatNumber(total)} 次` }],
  };
}

function onHover(event) {
  setMouse(event);
  updateHover(event.target.closest("[data-date]"));
}

function onMove(event) {
  setMouse(event);
  const cell = event.target.closest("[data-date]");
  if (!cell) {
    hide();
    return;
  }
  updateHover(cell);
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
  scrollToEnd();
  document.addEventListener("visibilitychange", handleVisibility);
  window.addEventListener("focus", refreshToday);
});

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf);
  document.removeEventListener("visibilitychange", handleVisibility);
  window.removeEventListener("focus", refreshToday);
});

watch(
  () => props.data,
  async () => {
    hide();
    await nextTick();
    scrollToEnd();
  }
);

watch(today, async () => {
  hide();
  await nextTick();
  scrollToEnd();
});
</script>

<style scoped>
.legend {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  padding-bottom: 2px;
  color: var(--text-3);
  font-size: var(--fs-xs);
}

.legend-label {
  margin: 0 2px;
}

.swatch {
  display: block;
  width: 10px;
  height: 10px;
  border-radius: 2px;
  box-shadow: inset 0 0 0 1px rgba(20, 24, 31, 0.04);
}

.heat-body {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 6px;
  min-width: 0;
  transition: opacity var(--dur-med) var(--ease-out);
}

.heat-body.loading {
  opacity: 0.5;
}

.weekday-col {
  flex-shrink: 0;
  width: 16px;
}

.weekday-spacer {
  height: 18px;
}

.weekday-grid {
  display: grid;
  grid-template-rows: repeat(7, var(--heat-cell));
  row-gap: var(--heat-gap);
}

.weekday {
  align-self: center;
  color: var(--text-3);
  font-size: 9px;
  line-height: var(--heat-cell);
  text-align: right;
}

.heat-scroll {
  flex: 0 1 auto;
  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;
  padding-bottom: 2px;
  scrollbar-width: thin;
  scrollbar-color: rgba(20, 24, 31, 0.18) transparent;
}

.heat-scroll::-webkit-scrollbar {
  height: 6px;
}

.heat-scroll::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: rgba(20, 24, 31, 0.18);
}

.heat-scroll::-webkit-scrollbar-track {
  background: transparent;
}

.grid-inner {
  position: relative;
  width: max-content;
}

.months {
  position: relative;
  height: 18px;
}

.month {
  position: absolute;
  top: 1px;
  color: var(--text-3);
  font-size: 10px;
  line-height: 16px;
  white-space: nowrap;
}

.weeks {
  display: flex;
  gap: var(--heat-gap);
}

.week {
  display: grid;
  grid-template-rows: repeat(7, var(--heat-cell));
  row-gap: var(--heat-gap);
}

.cell {
  width: var(--heat-cell);
  height: var(--heat-cell);
  border-radius: var(--heat-radius);
  background: var(--heat-0);
  box-shadow: inset 0 0 0 1px rgba(20, 24, 31, 0.04);
  cursor: default;
  transition: box-shadow var(--dur-fast) var(--ease-out);
}

.cell.level-0,
.swatch.level-0 {
  background: var(--heat-0);
}

.cell.level-1,
.swatch.level-1 {
  background: var(--heat-1);
}

.cell.level-2,
.swatch.level-2 {
  background: var(--heat-2);
}

.cell.level-3,
.swatch.level-3 {
  background: var(--heat-3);
}

.cell.level-4,
.swatch.level-4 {
  background: var(--heat-4);
}

.cell.outside {
  opacity: 0.35;
}

.cell.today {
  box-shadow: inset 0 0 0 1px var(--border-strong);
}

.cell:hover {
  box-shadow: inset 0 0 0 1px rgba(20, 24, 31, 0.3);
}

.empty-tip {
  margin: 10px 0 0;
  color: var(--text-3);
  font-size: var(--fs-sm);
  text-align: center;
}
</style>
