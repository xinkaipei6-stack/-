import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PlanItem } from '../types/todo';

function getWeekKey(date?: Date): string {
  const d = date ?? new Date();
  const day = d.getDay();
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (day === 0 ? 6 : day - 1));
  return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;
}

export interface WeeklyPlanState {
  items: PlanItem[];
  weekKey: string;
}

interface DailyPlanStore {
  plans: Record<string, WeeklyPlanState>;
  addItem: (content: string) => void;
  addItemToWeek: (weekKey: string, content: string) => void;
  toggleItem: (weekKey: string, itemId: string) => void;
  removeItem: (weekKey: string, itemId: string) => void;
}

let nextId = 0;
const uid = () => `wp_${Date.now()}_${nextId++}`;

function ensurePlan(plans: Record<string, WeeklyPlanState>, key: string): Record<string, WeeklyPlanState> {
  if (plans[key]) return plans;
  return { ...plans, [key]: { items: [], weekKey: key } };
}

export const useDailyPlanStore = create<DailyPlanStore>()(
  persist(
    (set) => ({
      plans: {},

      addItem: (content) => {
        const key = getWeekKey();
        set((state) => {
          const plans = ensurePlan(state.plans, key);
          return {
            plans: {
              ...plans,
              [key]: {
                ...plans[key],
                items: [...plans[key].items, { id: uid(), content, done: false }],
              },
            },
          };
        });
      },

      addItemToWeek: (weekKey, content) => {
        set((state) => {
          const plans = ensurePlan(state.plans, weekKey);
          return {
            plans: {
              ...plans,
              [weekKey]: {
                ...plans[weekKey],
                items: [...plans[weekKey].items, { id: uid(), content, done: false }],
              },
            },
          };
        });
      },

      toggleItem: (weekKey, itemId) => {
        set((state) => {
          const existing = state.plans[weekKey];
          if (!existing) return state;
          return {
            plans: {
              ...state.plans,
              [weekKey]: {
                ...existing,
                items: existing.items.map((item) =>
                  item.id === itemId ? { ...item, done: !item.done } : item,
                ),
              },
            },
          };
        });
      },

      removeItem: (weekKey, itemId) => {
        set((state) => {
          const existing = state.plans[weekKey];
          if (!existing) return state;
          const filtered = existing.items.filter((item) => item.id !== itemId);
          const plans = { ...state.plans };
          if (filtered.length === 0) {
            delete plans[weekKey];
          } else {
            plans[weekKey] = { ...existing, items: filtered };
          }
          return { plans };
        });
      },
    }),
    { name: 'weekly-plan-store-v3' },
  ),
);
