import { useEffect, useMemo, useRef, useState } from 'react';
import { ToastUndo } from './components/ToastUndo/ToastUndo';
import { StatsPanel, type PeriodStats } from './components/StatsPanel/StatsPanel';
import { TaskOverview, type PriorityFilter, type PriorityCounts } from './components/TaskOverview/TaskOverview';
import { TodoList } from './components/TodoList/TodoList.tsx';
import { Calendar } from './components/Calendar/Calendar';
import { WeeklyPlan } from './components/WeeklyPlan/WeeklyPlan';
import { AuthPage } from './components/Auth/AuthPage';
import { useAuth } from './contexts/AuthContext';
import { useTodoStore } from './hooks/useTodoStore';
import { usePlanSync } from './hooks/usePlanSync';
import { useDailyPlanStore } from './hooks/useDailyPlanStore';
import { useStore } from 'zustand';
import { downloadWeeklyReport } from './services/weeklyReportService';
import { loadTheme, saveTheme } from './services/todoStorage';
import type { User } from '@supabase/supabase-js';
import type { Theme, TodoItemData } from './types/todo';
import { getPeriodRangeUTC, getDayRangeUTC, type Period } from './utils/periodRange';
import './App.css';

const getInitialTheme = (): Theme => {
  const fromStorage = loadTheme();
  if (fromStorage) return fromStorage;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const CATEGORIES = ['工作', '个人', '学习', '健康', '其他'];
const PRIORITIES: { value: 'high' | 'medium' | 'low'; label: string }[] = [
  { value: 'high', label: '高' },
  { value: 'medium', label: '中' },
  { value: 'low', label: '低' },
];

function App() {
  const { user, loading: authLoading, signOut } = useAuth();
  usePlanSync();

  if (authLoading) {
    return <div className="auth-loading">加载中...</div>;
  }
  if (!user) {
    return <AuthPage />;
  }

  return <AuthenticatedApp user={user} onSignOut={signOut} />;
}

function AuthenticatedApp({ user, onSignOut }: { user: User; onSignOut: () => void }) {
  const { dispatch, todos, visibleTodos } = useTodoStore();
  const [newTodoText, setNewTodoText] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newPriority, setNewPriority] = useState<'high' | 'medium' | 'low' | ''>('');
  const [period, setPeriod] = useState<Period>('today');
  const [selectedDateMs, setSelectedDateMs] = useState<number | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [toastVisible, setToastVisible] = useState(false);
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [searchText, setSearchText] = useState('');
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const deletedTodoRef = useRef<TodoItemData | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const plans = useStore(useDailyPlanStore, (s) => s.plans);

  const getWeeklyPlanItems = () => {
    const now = new Date();
    const day = now.getDay();
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (day === 0 ? 6 : day - 1));
    monday.setDate(monday.getDate() + 7);
    const weekKey = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;
    const plan = plans[weekKey];
    return plan?.items ?? [];
  };

  const getDefaultWeekDates = () => {
    const now = new Date();
    const day = now.getDay();
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (day === 0 ? 6 : day - 1));
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { start: fmt(monday), end: fmt(sunday) };
  };

  const handleGenerateReport = () => {
    const { start, end } = getDefaultWeekDates();
    setReportStartDate(start);
    setReportEndDate(end);
    setShowReportModal(true);
  };

  const handleConfirmReport = () => {
    if (!reportStartDate || !reportEndDate) return;
    const startMs = new Date(reportStartDate + 'T00:00:00').getTime();
    const endMs = new Date(reportEndDate + 'T23:59:59.999').getTime();
    if (isNaN(startMs) || isNaN(endMs)) return;
    downloadWeeklyReport(todos, getWeeklyPlanItems(), startMs, endMs);
    setShowReportModal(false);
  };

  const nowMs = Date.now();

  const periodStats: PeriodStats = useMemo(() => {
    const { startMs, endMs } = selectedDateMs
      ? getDayRangeUTC(selectedDateMs)
      : getPeriodRangeUTC(period, nowMs);
    const periodTodos = todos.filter((todo) => todo.createdAt >= startMs && todo.createdAt < endMs);
    const totalCount = periodTodos.length;
    const completedCount = periodTodos.filter((todo) => todo.completed).length;
    const pendingCount = totalCount - completedCount;
    const completionRate = totalCount === 0 ? 0 : (completedCount / totalCount) * 100;
    const completionRateText = completionRate.toFixed(1);
    return { totalCount, completedCount, pendingCount, completionRateText };
  }, [period, todos, nowMs, selectedDateMs]);

  const priorityCounts: PriorityCounts = useMemo(() => {
    const { startMs, endMs } = selectedDateMs
      ? getDayRangeUTC(selectedDateMs)
      : getPeriodRangeUTC(period, nowMs);
    const rangeTodos = todos.filter((todo) => todo.createdAt >= startMs && todo.createdAt < endMs);
    return {
      high: rangeTodos.filter((t) => t.priority === 'high').length,
      medium: rangeTodos.filter((t) => t.priority === 'medium').length,
      low: rangeTodos.filter((t) => t.priority === 'low').length,
      completed: rangeTodos.filter((t) => t.completed).length,
      total: rangeTodos.length,
    };
  }, [period, todos, nowMs, selectedDateMs]);

  const filteredTodos = useMemo(() => {
    let base = visibleTodos;
    if (selectedDateMs) {
      const { startMs, endMs } = getDayRangeUTC(selectedDateMs);
      base = base.filter((todo) => todo.createdAt >= startMs && todo.createdAt < endMs);
    }
    if (priorityFilter === 'completed') {
      base = base.filter((t) => t.completed);
    } else if (priorityFilter === 'high' || priorityFilter === 'medium' || priorityFilter === 'low') {
      base = base.filter((t) => t.priority === priorityFilter);
    }
    if (!searchText.trim()) return base;
    const keyword = searchText.trim().toLowerCase();
    return base.filter(
      t =>
        t.title.toLowerCase().includes(keyword) ||
        (t.category && t.category.toLowerCase().includes(keyword)),
    );
  }, [visibleTodos, searchText, selectedDateMs, priorityFilter]);

  useEffect(() => {
    document.body.dataset.theme = theme;
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    inputRef.current?.focus();
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const addTodo = () => {
    const value = newTodoText.trim();
    if (!value) {
      alert('任务内容不能为空');
      return;
    }
    dispatch({
      type: 'add',
      payload: {
        text: value,
        category: newCategory,
        priority: newPriority || undefined,
      },
    });
    setNewTodoText('');
    setNewCategory('');
    setNewPriority('');
    inputRef.current?.focus();
  };

  const handleDelete = (todo: TodoItemData) => {
    dispatch({ type: 'remove', payload: { id: todo.id } });
    deletedTodoRef.current = todo;
    setToastVisible(true);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      deletedTodoRef.current = null;
      setToastVisible(false);
    }, 5000);
  };

  const handlePeriodChange = (p: Period) => {
    setPeriod(p);
    setSelectedDateMs(null);
  };

  const handleSelectDate = (dateMs: number | null) => {
    setSelectedDateMs(dateMs);
    if (dateMs === null) {
      setPeriod('today');
    }
  };

  const undoDelete = () => {
    if (deletedTodoRef.current) {
      dispatch({ type: 'restore', payload: { todo: deletedTodoRef.current } });
      deletedTodoRef.current = null;
      setToastVisible(false);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    }
  };

  return (
    <main className="app-shell">
      <header className="app-header">
        <h1 className="app-title">
          <span className="app-title-zh">待办事项</span>
          <span className="app-title-en">To-Do List</span>
        </h1>
        <div className="header-controls">
          <span className="user-email">{user.email}</span>
          <button className="report-btn" onClick={handleGenerateReport}>
            生成周报
          </button>
          <select
            value={theme}
            onChange={(event) => setTheme(event.target.value as Theme)}
            aria-label="主题切换"
          >
            <option value="light">亮色</option>
            <option value="dark">暗色</option>
            <option value="cartoon">水豚噜噜</option>
          </select>
          <button className="logout-btn" onClick={() => onSignOut()}>
            退出
          </button>
        </div>
      </header>

      <section className="app-grid">
        <aside className="app-grid__left">
          <StatsPanel period={period} onPeriodChange={handlePeriodChange} periodStats={periodStats} hasDateSelected={selectedDateMs !== null} />
          <Calendar selectedDateMs={selectedDateMs} onSelectDate={handleSelectDate} />
          <WeeklyPlan />
        </aside>

        <div className="app-grid__right">
          <section className="todo-input-card">
            <input
              ref={inputRef}
              value={newTodoText}
              maxLength={200}
              onChange={(e) => setNewTodoText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addTodo();
              }}
              placeholder="今天要做些什么呀 ~"
            />
            <select
              value={newCategory}
              onChange={e => setNewCategory(e.target.value)}
              className="category-select"
            >
              <option value="">分类</option>
              {CATEGORIES.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={newPriority}
              onChange={e => setNewPriority(e.target.value as 'high' | 'medium' | 'low' | '')}
              className="priority-select"
            >
              <option value="">优先级</option>
              {PRIORITIES.map(p => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
            <button onClick={addTodo}>添加</button>
          </section>

          <TaskOverview
            activeFilter={priorityFilter}
            onFilterChange={setPriorityFilter}
            priorityCounts={priorityCounts}
            searchText={searchText}
            onSearchChange={setSearchText}
          />

          <TodoList
            todos={filteredTodos}
            onToggle={(id) => dispatch({ type: 'toggle', payload: { id } })}
            onDelete={handleDelete}
            onEdit={(id, text) => dispatch({ type: 'edit', payload: { id, text } })}
            onUpdateDescription={(id, description) =>
              dispatch({ type: 'updateDescription', payload: { id, description } })
            }
            onUpdateProblem={(id, problem) =>
              dispatch({ type: 'updateProblem', payload: { id, problem } })
            }
            onUpdateSolution={(id, solution) =>
              dispatch({ type: 'updateSolution', payload: { id, solution } })
            }
            onAddImages={(id, images) =>
              dispatch({ type: 'addImages', payload: { id, images } })
            }
            onRemoveImage={(id, index) =>
              dispatch({ type: 'removeImage', payload: { id, index } })
            }
            onUpdateImageCaption={(id, index, caption) =>
              dispatch({ type: 'updateImageCaption', payload: { id, index, caption } })
            }
          />
        </div>
      </section>

      <ToastUndo message="任务已删除" visible={toastVisible} onUndo={undoDelete} />

      {showReportModal && (
        <div className="modal-overlay" onClick={() => setShowReportModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>选择周报日期范围</h3>
            <div className="modal-date-row">
              <label>
                起始日期：
                <input
                  type="date"
                  value={reportStartDate}
                  onChange={(e) => setReportStartDate(e.target.value)}
                />
              </label>
              <label>
                结束日期：
                <input
                  type="date"
                  value={reportEndDate}
                  onChange={(e) => setReportEndDate(e.target.value)}
                />
              </label>
            </div>
            <div className="modal-actions">
              <button className="modal-btn cancel" onClick={() => setShowReportModal(false)}>
                取消
              </button>
              <button className="modal-btn confirm" onClick={handleConfirmReport}>
                生成报告
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default App;
