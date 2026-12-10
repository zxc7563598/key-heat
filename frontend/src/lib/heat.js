// 键盘热力与历史热力图共用的色阶与分级逻辑

export const HEAT_RAMP = Object.freeze([
  "#EBEDF0",
  "#9BE9A8",
  "#40C463",
  "#30A14E",
  "#216E39",
]);

// 连续热度 0..1，仅用于键帽阴影深度
export function heatT(value, max) {
  const v = Number(value) || 0;
  const m = Number(max) || 0;
  if (v <= 0 || m <= 0) return 0;
  return Math.pow(Math.log(v + 1) / Math.log(m + 1), 1.4);
}

// 按非零值四分位数生成 4 级阈值（与 GitHub 贡献图的分级方式一致）
export function buildHeatScale(values) {
  const positive = (values || [])
    .map((value) => Number(value) || 0)
    .filter((value) => value > 0)
    .sort((a, b) => a - b);
  if (positive.length === 0) return [0, 0, 0];
  const at = (ratio) =>
    positive[Math.min(positive.length - 1, Math.floor(ratio * positive.length))];
  return [at(0.25), at(0.5), at(0.75)];
}

// 离散 0..4：0 表示无数据
export function heatLevel(value, scale) {
  const v = Number(value) || 0;
  if (v <= 0) return 0;
  const [q1, q2, q3] = scale;
  if (v <= q1) return 1;
  if (v <= q2) return 2;
  if (v <= q3) return 3;
  return 4;
}

export function heatColor(level) {
  return HEAT_RAMP[Math.max(0, Math.min(4, Number(level) | 0))];
}
