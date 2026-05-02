import { useState } from 'react';
import type { ImageAttachment, TodoItemData } from '../../types/todo';
import styles from './TodoList.module.css';

const PRIORITY_LABELS: Record<string, string> = {
  high: '高',
  medium: '中',
  low: '低',
};

interface Props {
  todos: TodoItemData[];
  onToggle: (id: string) => void;
  onDelete: (todo: TodoItemData) => void;
  onEdit: (id: string, newText: string) => void;
  onUpdateDescription: (id: string, description: string) => void;
  onUpdateProblem: (id: string, problem: string) => void;
  onUpdateSolution: (id: string, solution: string) => void;
  onAddImages: (id: string, images: ImageAttachment[]) => void;
  onRemoveImage: (id: string, index: number) => void;
  onUpdateImageCaption: (id: string, index: number, caption: string) => void;
}

export function TodoList({
  todos,
  onToggle,
  onDelete,
  onEdit,
  onUpdateDescription,
  onUpdateProblem,
  onUpdateSolution,
  onAddImages,
  onRemoveImage,
  onUpdateImageCaption,
}: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editTitleText, setEditTitleText] = useState('');
  const [editDescText, setEditDescText] = useState('');
  const [editProblemText, setEditProblemText] = useState('');
  const [editSolutionText, setEditSolutionText] = useState('');

  const toggleExpand = (id: string) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  const saveTitle = (id: string) => {
    const trimmed = editTitleText.trim();
    if (trimmed && trimmed !== todos.find(t => t.id === id)?.title) {
      onEdit(id, trimmed);
    }
  };

  const saveDescription = (id: string) => {
    onUpdateDescription(id, editDescText.trim());
  };

  const saveProblem = (id: string) => {
    onUpdateProblem(id, editProblemText.trim());
  };

  const saveSolution = (id: string) => {
    onUpdateSolution(id, editSolutionText.trim());
  };

  const handleExpand = (todo: TodoItemData) => {
    setEditTitleText(todo.title);
    setEditDescText(todo.description || '');
    setEditProblemText(todo.problem || '');
    setEditSolutionText(todo.solution || '');
    toggleExpand(todo.id);
  };

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>, id: string) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const readers: Promise<ImageAttachment>[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > 2 * 1024 * 1024) {
        alert(`图片 "${file.name}" 超过 2MB 限制`);
        continue;
      }
      readers.push(
        new Promise<ImageAttachment>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve({ data: reader.result as string, caption: '' });
          reader.readAsDataURL(file);
        }),
      );
    }
    Promise.all(readers).then(images => {
      if (images.length > 0) onAddImages(id, images);
    });
    e.target.value = '';
  };

  if (todos.length === 0) {
    return <div className={styles.empty}>✨ 暂无任务，添加一条吧</div>;
  }

  return (
    <ul className={styles.list}>
      {todos.map(todo => (
        <li
          key={todo.id}
          className={`${styles.item} ${todo.completed ? styles.completed : ''} ${expandedId === todo.id ? styles.expanded : ''}`}
        >
          {/* 折叠行 */}
          <div className={styles.row}>
            <input
              type="checkbox"
              checked={todo.completed}
              onChange={() => onToggle(todo.id)}
              className={styles.checkbox}
            />
            <span
              className={styles.title}
              onClick={() => handleExpand(todo)}
              title="点击展开编辑详情"
            >
              {todo.title}
            </span>
            {todo.category && (
              <span className={styles.category}>{todo.category}</span>
            )}
            <span className={`${styles.priority} ${todo.priority ? styles[todo.priority] : ''}`}>
              {todo.priority ? PRIORITY_LABELS[todo.priority] : ''}
            </span>
            <button
              className={styles.expandBtn}
              onClick={() => handleExpand(todo)}
              aria-label={expandedId === todo.id ? '收起' : '展开'}
            >
              {expandedId === todo.id ? '▲' : '▼'}
            </button>
            <button
              className={styles.deleteBtn}
              onClick={() => onDelete(todo)}
              aria-label="删除"
            >
              🗑️
            </button>
          </div>

          {/* 展开面板 */}
          {expandedId === todo.id && (
            <div className={styles.panel}>
              <label className={styles.panelLabel}>任务标题</label>
              <input
                type="text"
                value={editTitleText}
                onChange={e => setEditTitleText(e.target.value)}
                onBlur={() => saveTitle(todo.id)}
                onKeyDown={e => {
                  if (e.key === 'Enter') saveTitle(todo.id);
                }}
                className={styles.panelInput}
                placeholder="输入任务标题"
              />

              <label className={styles.panelLabel}>工作内容</label>
              <textarea
                value={editDescText}
                onChange={e => setEditDescText(e.target.value)}
                onBlur={() => saveDescription(todo.id)}
                rows={3}
                className={styles.panelTextarea}
                placeholder="描述具体工作内容..."
              />

              <label className={styles.panelLabel}>遇到的问题</label>
              <textarea
                value={editProblemText}
                onChange={e => setEditProblemText(e.target.value)}
                onBlur={() => saveProblem(todo.id)}
                rows={2}
                className={styles.panelTextarea}
                placeholder="记录遇到的问题..."
              />

              <label className={styles.panelLabel}>尝试解决方式</label>
              <textarea
                value={editSolutionText}
                onChange={e => setEditSolutionText(e.target.value)}
                onBlur={() => saveSolution(todo.id)}
                rows={2}
                className={styles.panelTextarea}
                placeholder="记录尝试的解决方式..."
              />

              <label className={styles.panelLabel}>图片</label>
              <div className={styles.imageGrid}>
                {(todo.completionImages || []).map((img, idx) => (
                  <div key={idx} className={styles.imageCard}>
                    <div className={styles.imageWrap}>
                      <img src={img.data} alt={img.caption || `附件 ${idx + 1}`} className={styles.image} />
                      <button
                        className={styles.removeImgBtn}
                        onClick={() => onRemoveImage(todo.id, idx)}
                        aria-label="移除图片"
                      >
                        ×
                      </button>
                    </div>
                    <input
                      type="text"
                      value={img.caption}
                      onChange={e => onUpdateImageCaption(todo.id, idx, e.target.value)}
                      placeholder="添加注释..."
                      className={styles.captionInput}
                    />
                  </div>
                ))}
                <button
                  className={styles.addImgBtn}
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = 'image/*';
                    input.multiple = true;
                    input.onchange = (e) => handleFiles(e as unknown as React.ChangeEvent<HTMLInputElement>, todo.id);
                    input.click();
                  }}
                >
                  + 添加图片
                </button>
              </div>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
