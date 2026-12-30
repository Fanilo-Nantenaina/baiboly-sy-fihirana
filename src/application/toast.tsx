import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

const VISIBLE_MS = 2200;
/** De quoi lire un message plus long qu’un mot ou deux. */
const PER_LETTER_MS = 70;

type Notify = (message: string) => void;

const ToastContext = createContext<Notify>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState("");
  const [visible, setVisible] = useState(false);
  const timer = useRef(0);
  const notify = useCallback((next: string) => {
    clearTimeout(timer.current);
    setMessage(next);
    setVisible(true);
    timer.current = window.setTimeout(
      () => setVisible(false),
      Math.max(VISIBLE_MS, next.length * PER_LETTER_MS),
    );
  }, []);
  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toast" role="status" data-visible={visible}>
        {message}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): Notify {
  return useContext(ToastContext);
}
