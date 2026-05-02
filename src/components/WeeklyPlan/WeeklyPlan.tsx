import { useMemo, useState } from 'react';
import { useStore } from 'zustand';
import { useDailyPlanStore } from '../../hooks/useDailyPlanStore';
import styles from './WeeklyPlan.module.css';

function getWeekKey(date?: Date): string {
  const d = date ?? new Date();
  const day = d.getDay();
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (day === 0 ? 6 : day - 1));
  return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;
}

function getNextWeekKey(): string {
  const now = new Date();
  const day = now.getDay();
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (day === 0 ? 6 : day - 1));
  monday.setDate(monday.getDate() + 7);
  return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;
}

function parseWeekKey(key: string): { monday: Date; sunday: Date } {
  const [y, m, d] = key.split('-').map(Number);
  const monday = new Date(y, m - 1, d);
  const sunday = new Date(y, m - 1, d + 6);
  return { monday, sunday };
}

function fmtDate(d: Date): string {
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

interface WeekOption {
  weekKey: string;
  label: string;
  isCurrent: boolean;
  isNext: boolean;
}

export function WeeklyPlan() {
  const currentWeekKey = useMemo(() => getWeekKey(), []);
  const nextWeekKey = useMemo(() => getNextWeekKey(), []);
  const plans = useStore(useDailyPlanStore, (s) => s.plans);
  const addItemToWeek = useDailyPlanStore((s) => s.addItemToWeek);
  const toggleItem = useDailyPlanStore((s) => s.toggleItem);
  const removeItem = useDailyPlanStore((s) => s.removeItem);
  const [inputValue, setInputValue] = useState('');
  const [selectedWeek, setSelectedWeek] = useState(currentWeekKey);

  const weekOptions: WeekOption[] = useMemo(() => {
    const keys = new Set(Object.keys(plans));
    keys.add(currentWeekKey);
    keys.add(nextWeekKey);

    const options: WeekOption[] = [];
    for (const k of keys) {
      const { monday, sunday } = parseWeekKey(k);
      options.push({
        weekKey: k,
        label: `${fmtDate(monday)} - ${fmtDate(sunday)}`,
        isCurrent: k === currentWeekKey,
        isNext: k === nextWeekKey,
      });
    }
    options.sort((a, b) => b.weekKey.localeCompare(a.weekKey));
    return options;
  }, [plans, currentWeekKey, nextWeekKey]);

  const selectedItems = useMemo(() => {
    return plans[selectedWeek]?.items ?? [];
  }, [plans, selectedWeek]);

  const selectedOption = weekOptions.find((o) => o.weekKey === selectedWeek);

  const handleAdd = () => {
    const val = inputValue.trim();
    if (!val) return;
    addItemToWeek(selectedWeek, val);
    setInputValue('');
  };

  return (
    <div className={styles.container}>
      <div className={styles.titleRow}>
        <h3 className={styles.title}>周计划</h3>
        <select
          className={styles.weekSelect}
          value={selectedWeek}
          onChange={(e) => setSelectedWeek(e.target.value)}
        >
          {weekOptions.map((opt) => (
            <option key={opt.weekKey} value={opt.weekKey}>
              {opt.label}
              {opt.isCurrent ? ' (本周)' : ''}
              {opt.isNext ? ' (下周)' : ''}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.addRow}>
        <input
          className={styles.addInput}
          type="text"
          placeholder={
            selectedOption?.isCurrent
              ? '添加本周计划...'
              : selectedOption?.isNext
                ? '添加下周计划...'
                : '添加计划...'
          }
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleAdd();
          }}
        />
        <button className={styles.addBtn} onClick={handleAdd}>
          +
        </button>
      </div>

      {selectedItems.length === 0 && (
        <p className={styles.emptyHint}>暂无计划，添加一个吧</p>
      )}

      {selectedItems.length > 0 && (
        <div className={styles.weekBlock}>
          <ul className={styles.list}>
            {selectedItems.map((item) => (
              <li key={item.id} className={`${styles.item} ${item.done ? styles.done : ''}`}>
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() => toggleItem(selectedWeek, item.id)}
                  className={styles.checkbox}
                />
                <span className={styles.itemContent}>{item.content}</span>
                <button
                  className={styles.removeBtn}
                  onClick={() => removeItem(selectedWeek, item.id)}
                  title="删除"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
