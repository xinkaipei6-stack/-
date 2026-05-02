export type Theme = 'light' | 'dark' | 'cartoon';

export interface ImageAttachment {
  data: string;     // base64 data URL
  caption: string;  // 图片注释
}

export interface TodoItemData {
  id: string;
  title: string;
  description?: string;
  problem?: string;         // 遇到的问题
  solution?: string;        // 尝试解决方式
  completed: boolean;       // 是否完成
  priority?: 'low' | 'medium' | 'high';
  category?: string;
  dueDate?: string;
  completionNote?: string;
  completionImages?: ImageAttachment[];
  createdAt: number;        // 毫秒时间戳
  updatedAt: number;        // 最后更新时间戳
}

export interface PlanItem {
  id: string;
  content: string;
  done: boolean;
}

export interface WeeklyPlan {
  weekKey: string;
  items: PlanItem[];
}

// Store 统计信息
export interface TodoStats {
  totalCount: number;
  completedCount: number;
  pendingCount: number;
  completionRate: number;
  completionRateText: string;
}
