import { useMemo, useState } from 'react';
import styles from './Calendar.module.css';

const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

interface Props {
  selectedDateMs: number | null;
  onSelectDate: (dateMs: number | null) => void;
}

export function Calendar({ selectedDateMs, onSelectDate }: Props) {
  const [viewYear, setViewYear] = useState(() => new Date().getUTCFullYear());
  const [viewMonth, setViewMonth] = useState(() => new Date().getUTCMonth());

  const todayMs = useMemo(() => {
    const d = new Date();
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  }, []);

  const weeks = useMemo(() => {
    const firstDay = new Date(Date.UTC(viewYear, viewMonth, 1));
    const lastDay = new Date(Date.UTC(viewYear, viewMonth + 1, 0));
    const startDay = firstDay.getUTCDay() || 7; // Mon=1 ... Sun=7
    const totalDays = lastDay.getUTCDate();

    const cells: Array<{ dateMs: number; day: number; isCurrentMonth: boolean }> = [];

    // Previous month days
    const prevMonth = new Date(Date.UTC(viewYear, viewMonth, 0));
    const prevMonthDays = prevMonth.getUTCDate();
    for (let i = startDay - 2; i >= 0; i--) {
      const d = prevMonthDays - i;
      cells.push({
        dateMs: Date.UTC(viewYear, viewMonth - 1, d),
        day: d,
        isCurrentMonth: false,
      });
    }

    // Current month days
    for (let d = 1; d <= totalDays; d++) {
      cells.push({
        dateMs: Date.UTC(viewYear, viewMonth, d),
        day: d,
        isCurrentMonth: true,
      });
    }

    // Next month days
    const remaining = 7 - (cells.length % 7);
    if (remaining < 7) {
      for (let d = 1; d <= remaining; d++) {
        cells.push({
          dateMs: Date.UTC(viewYear, viewMonth + 1, d),
          day: d,
          isCurrentMonth: false,
        });
      }
    }

    // Split into weeks
    const result: typeof cells[] = [];
    for (let i = 0; i < cells.length; i += 7) {
      result.push(cells.slice(i, i + 7));
    }
    return result;
  }, [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear(viewYear - 1);
      setViewMonth(11);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear(viewYear + 1);
      setViewMonth(0);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const goToday = () => {
    const d = new Date();
    setViewYear(d.getUTCFullYear());
    setViewMonth(d.getUTCMonth());
    onSelectDate(null);
  };

  const isToday = (dateMs: number) => dateMs === todayMs;
  const isSelected = (dateMs: number) => selectedDateMs === dateMs;

  return (
    <div className={styles.calendar}>
      <div className={styles.header}>
        <button className={styles.navBtn} onClick={prevMonth} aria-label="上个月">
          ◀
        </button>
        <span className={styles.monthLabel}>
          {viewYear}年{viewMonth + 1}月
        </span>
        <button className={styles.navBtn} onClick={nextMonth} aria-label="下个月">
          ▶
        </button>
      </div>
      <div className={styles.weekdays}>
        {WEEKDAY_LABELS.map((label) => (
          <span key={label} className={styles.weekday}>
            {label}
          </span>
        ))}
      </div>
      <div className={styles.grid}>
        {weeks.map((week, wi) => (
          <div key={wi} className={styles.weekRow}>
            {week.map((cell) => (
              <button
                key={cell.dateMs}
                className={[
                  styles.dayCell,
                  !cell.isCurrentMonth && styles.otherMonth,
                  isToday(cell.dateMs) && styles.today,
                  isSelected(cell.dateMs) && styles.selected,
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => onSelectDate(cell.dateMs)}
              >
                {cell.day}
              </button>
            ))}
          </div>
        ))}
      </div>
      <button className={styles.todayBtn} onClick={goToday}>
        回到今日
      </button>
    </div>
  );
}
