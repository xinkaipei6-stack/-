import { useEffect } from 'react';
import styles from './ToastUndo.module.css';

interface Props {
  message: string;
  visible: boolean;
  onUndo: () => void;
}

export function ToastUndo({ message, visible, onUndo }: Props) {
  useEffect(() => {
    if (visible) {
      const timer = setTimeout(() => {
        // 自动消失逻辑已由父组件处理，这里只做额外保险
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <div className={styles.toast}>
      <span>{message}</span>
      <button onClick={onUndo} className={styles.undoBtn}>
        撤销
      </button>
    </div>
  );
}