import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

export type ToastTone = 'success' | 'notice' | 'warning' | 'error';

export interface ToastItem {
  id: number;
  tone: ToastTone;
  text: string;
  highlight?: string;
}

interface ToastContextValue {
  notify: (tone: ToastTone, text: string, highlight?: string) => void;
}

const TOAST_STYLE: Record<ToastTone, { cls: string; icon: string }> = {
  success: { cls: 'toast-info', icon: 'fa-check' },
  notice: { cls: 'toast-warning', icon: 'fa-exclamation-triangle' },
  warning: { cls: 'toast-warning', icon: 'fa-exclamation-triangle' },
  error: { cls: 'toast-danger', icon: 'fa-ban' }
};

const ToastContext = createContext<ToastContextValue | null>(null);
let nextToastId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((tone: ToastTone, text: string, highlight?: string) => {
    const id = nextToastId++;
    setToasts(prev => [...prev, { id, tone, text, highlight }]);
    const duration = tone === 'error' ? 7000 : 4000;
    window.setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);
  }, []);

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div id="toastContainer" className="toast-container">
        {toasts.map(item => {
          const cfg = TOAST_STYLE[item.tone];
          return (
            <div key={item.id} className={`toast ${cfg.cls}`}>
              <i className={`fa ${cfg.icon}`} />
              <div>
                {item.highlight ? <b>{item.highlight} </b> : null}
                {item.text}
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
