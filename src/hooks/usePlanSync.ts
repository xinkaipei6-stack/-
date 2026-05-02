import { useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useDailyPlanStore } from './useDailyPlanStore';
import { loadPlans, savePlans } from '../services/todoStorage';

export function usePlanSync() {
  const { user } = useAuth();
  const loadedRef = useRef(false);

  // Load plans from Supabase when user logs in
  useEffect(() => {
    if (!user) {
      loadedRef.current = false;
      return;
    }
    if (loadedRef.current) return;
    loadedRef.current = true;

    loadPlans().then((plans) => {
      useDailyPlanStore.setState({ plans });
    });
  }, [user?.id]);

  // Subscribe to store changes and save to Supabase
  useEffect(() => {
    if (!user) return;

    const unsub = useDailyPlanStore.subscribe((state) => {
      savePlans(state.plans);
    });

    return unsub;
  }, [user?.id]);
}
