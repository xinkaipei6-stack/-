import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { WeeklyPlan } from '../types/todo';
import { getWeekKey } from '../utils/dateUtils';

interface WeeklyPlanStore {
  weeklyPlans: Record<string, WeeklyPlan>;
  getCurrentWeekPlan: () => WeeklyPlan;
  getNextWeekPlan: () => WeeklyPlan;
  savePlan: (plan: WeeklyPlan) => void;
}

export const useWeeklyPlanStore = create<WeeklyPlanStore>()(
  persist(
    (set, get) => ({
      weeklyPlans: {},

      getCurrentWeekPlan: () => {
        const key = getWeekKey(new Date());
        return get().weeklyPlans[key] || { weekKey: key, items: [] };
      },

      getNextWeekPlan: () => {
        const next = new Date();
        next.setDate(next.getDate() + 7);
        const key = getWeekKey(next);
        return get().weeklyPlans[key] || { weekKey: key, items: [] };
      },

      savePlan: (plan) =>
        set({
          weeklyPlans: { ...get().weeklyPlans, [plan.weekKey]: plan },
        }),
    }),
    { name: 'weekly-plan-store' }
  )
);