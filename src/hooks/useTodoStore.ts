import { useReducer, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { loadTodos, saveTodos } from '../services/todoStorage';
import type { ImageAttachment, TodoItemData, TodoStats } from '../types/todo';

type StatusFilter = 'all' | 'pending' | 'completed';

type Action =
  | { type: 'init'; payload: { todos: TodoItemData[] } }
  | { type: 'add'; payload: { text: string; category?: string; priority?: 'low' | 'medium' | 'high' } }
  | { type: 'toggle'; payload: { id: string } }
  | { type: 'remove'; payload: { id: string } }
  | { type: 'restore'; payload: { todo: TodoItemData } }
  | { type: 'edit'; payload: { id: string; text: string } }
  | { type: 'updateDescription'; payload: { id: string; description: string } }
  | { type: 'updateProblem'; payload: { id: string; problem: string } }
  | { type: 'updateSolution'; payload: { id: string; solution: string } }
  | { type: 'addImages'; payload: { id: string; images: ImageAttachment[] } }
  | { type: 'removeImage'; payload: { id: string; index: number } }
  | { type: 'updateImageCaption'; payload: { id: string; index: number; caption: string } }
  | { type: 'clearCompleted' }
  | { type: 'setStatusFilter'; payload: { filter: StatusFilter } };

interface State {
  todos: TodoItemData[];
  statusFilter: StatusFilter;
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'init':
      return { ...state, todos: action.payload.todos };

    case 'add': {
      const newTodo: TodoItemData = {
        id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
        title: action.payload.text.trim(),
        completed: false,
        category: action.payload.category || undefined,
        priority: action.payload.priority || undefined,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      return { ...state, todos: [newTodo, ...state.todos] };
    }
    case 'toggle':
      return {
        ...state,
        todos: state.todos.map((t) =>
          t.id === action.payload.id ? { ...t, completed: !t.completed, updatedAt: Date.now() } : t,
        ),
      };
    case 'remove':
      return { ...state, todos: state.todos.filter((t) => t.id !== action.payload.id) };
    case 'restore':
      return { ...state, todos: [action.payload.todo, ...state.todos] };
    case 'edit':
      return {
        ...state,
        todos: state.todos.map((t) =>
          t.id === action.payload.id ? { ...t, title: action.payload.text.trim(), updatedAt: Date.now() } : t,
        ),
      };
    case 'updateDescription':
      return {
        ...state,
        todos: state.todos.map((t) =>
          t.id === action.payload.id ? { ...t, description: action.payload.description, updatedAt: Date.now() } : t,
        ),
      };
    case 'updateProblem':
      return {
        ...state,
        todos: state.todos.map((t) =>
          t.id === action.payload.id ? { ...t, problem: action.payload.problem, updatedAt: Date.now() } : t,
        ),
      };
    case 'updateSolution':
      return {
        ...state,
        todos: state.todos.map((t) =>
          t.id === action.payload.id ? { ...t, solution: action.payload.solution, updatedAt: Date.now() } : t,
        ),
      };
    case 'addImages':
      return {
        ...state,
        todos: state.todos.map((t) =>
          t.id === action.payload.id
            ? { ...t, completionImages: [...(t.completionImages || []), ...action.payload.images], updatedAt: Date.now() }
            : t,
        ),
      };
    case 'removeImage':
      return {
        ...state,
        todos: state.todos.map((t) =>
          t.id === action.payload.id
            ? { ...t, completionImages: (t.completionImages || []).filter((_, i) => i !== action.payload.index), updatedAt: Date.now() }
            : t,
        ),
      };
    case 'updateImageCaption':
      return {
        ...state,
        todos: state.todos.map((t) =>
          t.id === action.payload.id
            ? {
                ...t,
                completionImages: (t.completionImages || []).map((img, i) =>
                  i === action.payload.index ? { ...img, caption: action.payload.caption } : img,
                ),
                updatedAt: Date.now(),
              }
            : t,
        ),
      };
    case 'clearCompleted':
      return { ...state, todos: state.todos.filter((t) => !t.completed) };
    case 'setStatusFilter':
      return { ...state, statusFilter: action.payload.filter };
    default:
      return state;
  }
}

export function useTodoStore() {
  const { user } = useAuth();
  const [state, dispatch] = useReducer(reducer, { todos: [], statusFilter: 'all' });
  const prevTodosRef = useRef<string>('');

  // Load from Supabase when user changes
  useEffect(() => {
    if (!user) {
      dispatch({ type: 'init', payload: { todos: [] } });
      prevTodosRef.current = '';
      return;
    }
    loadTodos().then((todos) => {
      dispatch({ type: 'init', payload: { todos } });
      prevTodosRef.current = JSON.stringify(todos);
    });
  }, [user?.id]);

  // Save to Supabase on changes (debounce-like: only save when todos actually change)
  useEffect(() => {
    if (!user) return;
    const currentJson = JSON.stringify(state.todos);
    if (currentJson === prevTodosRef.current) return;
    prevTodosRef.current = currentJson;
    saveTodos(state.todos);
  }, [state.todos, user]);

  const stats: TodoStats = useMemo(() => {
    const totalCount = state.todos.length;
    const completedCount = state.todos.filter((t) => t.completed).length;
    const pendingCount = totalCount - completedCount;
    const completionRate = totalCount === 0 ? 0 : (completedCount / totalCount) * 100;
    const completionRateText = completionRate.toFixed(1);
    return { totalCount, completedCount, pendingCount, completionRate, completionRateText };
  }, [state.todos]);

  const visibleTodos = useMemo(() => {
    if (state.statusFilter === 'all') return state.todos;
    if (state.statusFilter === 'pending') return state.todos.filter((t) => !t.completed);
    return state.todos.filter((t) => t.completed);
  }, [state.todos, state.statusFilter]);

  const setStatusFilter = (filter: StatusFilter) =>
    dispatch({ type: 'setStatusFilter', payload: { filter } });
  const clearCompleted = () => dispatch({ type: 'clearCompleted' });

  return {
    dispatch,
    stats,
    todos: state.todos,
    visibleTodos,
    statusFilter: state.statusFilter,
    setStatusFilter,
    clearCompleted,
  };
}
