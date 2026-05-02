export type Period = 'today' | 'week' | 'month';

/**
 * 获取指定 UTC 日期时间戳对应的当天起止范围
 */
export function getDayRangeUTC(dateMs: number): { startMs: number; endMs: number } {
  const d = new Date(dateMs);
  const start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0);
  return { startMs: start, endMs: start + 24 * 60 * 60 * 1000 };
}

/**
 * 获取指定周期（今天/本周/本月）的起止时间戳（UTC 毫秒）
 * @param period 周期类型
 * @param nowMs 当前时间戳（通常传 Date.now()）
 * @returns { startMs, endMs } 起始和结束时间戳（结束为开区间）
 */
export function getPeriodRangeUTC(period: Period, nowMs: number): { startMs: number; endMs: number } {
  const date = new Date(nowMs);
  const utcYear = date.getUTCFullYear();
  const utcMonth = date.getUTCMonth();
  const utcDate = date.getUTCDate();
  const utcDay = date.getUTCDay(); // 0 = 周日

  switch (period) {
    case 'today': {
      const start = Date.UTC(utcYear, utcMonth, utcDate, 0, 0, 0, 0);
      const end = start + 24 * 60 * 60 * 1000;
      return { startMs: start, endMs: end };
    }
    case 'week': {
      // 周一为一周的开始（ISO 周）
      const mondayOffset = utcDay === 0 ? -6 : 1 - utcDay;
      const startDate = new Date(Date.UTC(utcYear, utcMonth, utcDate + mondayOffset, 0, 0, 0, 0));
      const start = startDate.getTime();
      const end = start + 7 * 24 * 60 * 60 * 1000;
      return { startMs: start, endMs: end };
    }
    case 'month': {
      const start = Date.UTC(utcYear, utcMonth, 1, 0, 0, 0, 0);
      const nextMonth = new Date(Date.UTC(utcYear, utcMonth + 1, 1, 0, 0, 0, 0));
      const end = nextMonth.getTime();
      return { startMs: start, endMs: end };
    }
    default:
      throw new Error(`Unknown period: ${period}`);
  }
}

/**
 * 获取日期对应的周键名（如 "2026-W18"）
 * 用于周计划存储（可选，这里简单实现）
 */
export function getWeekKey(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const year = d.getUTCFullYear();
  const start = new Date(Date.UTC(year, 0, 1));
  const week = Math.ceil(((d.getTime() - start.getTime()) / 86400000 + 1) / 7);
  return `${year}-W${week.toString().padStart(2, '0')}`;
}
