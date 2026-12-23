import React, { useState, useCallback, useRef } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info } from 'lucide-react';

const TOAST_STYLES = {
  success: { bg: '#16a34a', icon: CheckCircle2 },
  error: { bg: '#dc2626', icon: AlertCircle },
  warning: { bg: '#d97706', icon: AlertTriangle },
  info: { bg: 'var(--primary-blue)', icon: Info },
};

export const useToast = () => {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const showToast = useCallback((message, type = 'success', duration = 3500) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ message, type });
    timerRef.current = setTimeout(() => setToast(null), duration);
  }, []);

  return { toast, showToast };
};

const Toast = ({ toast }) => {
  if (!toast?.message) return null;
  const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
  const Icon = style.icon;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 9999,
        backgroundColor: style.bg,
        color: '#ffffff',
        padding: '12px 20px',
        borderRadius: 'var(--radius-md)',
        boxShadow: 'var(--shadow-lg)',
        fontWeight: 600,
        fontSize: '0.9rem',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        maxWidth: 440,
        animation: 'fadeSlideUp 0.25s ease-out',
      }}
    >
      <Icon size={18} style={{ flexShrink: 0 }} />
      <span>{toast.message}</span>
    </div>
  );
};

export default Toast;
