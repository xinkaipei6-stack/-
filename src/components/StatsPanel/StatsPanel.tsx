import type { Period } from '../../utils/periodRange';
import styles from './StatsPanel.module.css';

export interface PeriodStats {
  totalCount: number;
  completedCount: number;
  pendingCount: number;
  completionRateText: string;
}

interface Props {
  period: Period;
  onPeriodChange: (p: Period) => void;
  periodStats: PeriodStats;
  hasDateSelected?: boolean;
}

export function StatsPanel({ period, onPeriodChange, periodStats, hasDateSelected }: Props) {
  return (
    <div className={styles.panel}>
      <div className={styles.periodSelector}>
        <button
          className={!hasDateSelected && period === 'today' ? styles.active : ''}
          onClick={() => onPeriodChange('today')}
        >
          今日
        </button>
        <button
          className={!hasDateSelected && period === 'week' ? styles.active : ''}
          onClick={() => onPeriodChange('week')}
        >
          本周
        </button>
        <button
          className={!hasDateSelected && period === 'month' ? styles.active : ''}
          onClick={() => onPeriodChange('month')}
        >
          本月
        </button>
      </div>
      <div className={styles.stats}>
        <div>📋 总计: {periodStats.totalCount}</div>
        <div>✅ 已完成: {periodStats.completedCount}</div>
        <div>⏳ 未完成: {periodStats.pendingCount}</div>
        <div>📊 完成率: {periodStats.completionRateText}%</div>
      </div>
    </div>
  );
}