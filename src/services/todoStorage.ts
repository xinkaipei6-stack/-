import { supabase } from './supabase';
import type { Theme, TodoItemData } from '../types/todo';
import type { WeeklyPlanState } from '../hooks/useDailyPlanStore';

const THEME_KEY = 'todo_theme';

// ---------- Theme (still localStorage, not user-specific) ----------
export function loadTheme(): Theme | null {
  const raw = localStorage.getItem(THEME_KEY);
  if (raw === 'light' || raw === 'dark' || raw === 'cartoon') return raw;
  return null;
}

export function saveTheme(theme: Theme): void {
  localStorage.setItem(THEME_KEY, theme);
}

// ---------- Todos (Supabase) ----------
export async function loadTodos(): Promise<TodoItemData[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('user_todos')
    .select('todos')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) {
    console.error('加载待办失败:', error);
    return [];
  }
  return (data?.todos as TodoItemData[]) ?? [];
}

export async function saveTodos(todos: TodoItemData[]): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { error } = await supabase
    .from('user_todos')
    .upsert({ user_id: user.id, todos, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });

  if (error) console.error('保存待办失败:', error);
}

// ---------- Weekly Plans (Supabase) ----------
export async function loadPlans(): Promise<Record<string, WeeklyPlanState>> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return {};

  const { data, error } = await supabase
    .from('user_plans')
    .select('plans')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) {
    console.error('加载周计划失败:', error);
    return {};
  }
  return (data?.plans as Record<string, WeeklyPlanState>) ?? {};
}

export async function savePlans(plans: Record<string, WeeklyPlanState>): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { error } = await supabase
    .from('user_plans')
    .upsert({ user_id: user.id, plans, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });

  if (error) console.error('保存周计划失败:', error);
}
