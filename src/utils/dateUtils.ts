/**
 * 获取日期所在的 ISO 周键值，格式如 "2026-W18"
 */
export function getWeekKey(date: Date): string {
    const target = new Date(date);
    
    // 设置到本周四（ISO 周标准：周四所在的年份为周所属年份）
    const thursday = new Date(target);
    thursday.setUTCDate(target.getUTCDate() + 3 - ((target.getUTCDay() + 6) % 7));
    
    const year = thursday.getUTCFullYear();
    // 计算周数：1月1日所在周为第一周
    const firstThursday = new Date(Date.UTC(year, 0, 4));
    const weekNumber = Math.floor(
      (thursday.getTime() - firstThursday.getTime()) / (7 * 24 * 60 * 60 * 1000)
    ) + 1;
    
    return `${year}-W${weekNumber.toString().padStart(2, '0')}`;
  }