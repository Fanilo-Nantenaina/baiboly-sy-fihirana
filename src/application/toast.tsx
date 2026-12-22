import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

const VISIBLE_MS = 2200;

type Notify = (message: string) => void;

const ToastContext = createContext<Notify>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState("");
  const timer = useRef(0);
  const notify = useCallback((next: string) => {
    clearTimeout(timer.current);
    setMessage(next);
    timer.current = window.setTimeout(() => setMessage(""), VISIBLE_MS);
  }, []);
  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toast" role="status" data-visible={message !== ""}>
        {message}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): Notify {
  return useContext(ToastContext);
}
