import { useRef, type MouseEvent, type PointerEvent } from "react";
import { prefersStillness } from "./appearance/reveal";

const LOCK_PX = 12;
const TRIGGER_RATIO = 0.22;
const FLICK_PX_PER_MS = 0.5;
const RESISTANCE = 0.25;

interface SwipeOptions {
  onPrevious?: () => void;
  onNext?: () => void;
}

interface Gesture {
  id: number;
  x: number;
  y: number;
  time: number;
  locked: boolean;
}

export function useSwipe({ onPrevious, onNext }: SwipeOptions) {
  const gesture = useRef<Gesture | null>(null);
  const swiped = useRef(false);

  const settle = (element: HTMLElement, from: number) => {
    element.style.transform = "";
    if (prefersStillness()) return;
    element.animate([{ transform: `translateX(${from}px)` }, { transform: "none" }], {
      duration: 260,
      easing: "cubic-bezier(0.2, 0.9, 0.3, 1)",
    });
  };

  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (!event.isPrimary) {
        // Un second doigt agrandit le texte.
        if (gesture.current?.locked) settle(event.currentTarget, 0);
        gesture.current = null;
        return;
      }
      swiped.current = false;
      if (event.pointerType === "mouse") return;
      const { pointerId: id, clientX: x, clientY: y } = event;
      gesture.current = { id, x, y, time: event.timeStamp, locked: false };
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const current = gesture.current;
      if (!current || current.id !== event.pointerId) return;
      const dx = event.clientX - current.x;
      const dy = event.clientY - current.y;
      if (!current.locked) {
        if (Math.abs(dy) > LOCK_PX && Math.abs(dy) > Math.abs(dx)) gesture.current = null;
        if (Math.abs(dx) < LOCK_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        current.locked = true;
        swiped.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      const allowed = dx > 0 ? onPrevious : onNext;
      event.currentTarget.style.transform = `translateX(${allowed ? dx : dx * RESISTANCE}px)`;
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      const current = gesture.current;
      gesture.current = null;
      if (!current?.locked) return;
      const element = event.currentTarget;
      const dx = event.clientX - current.x;
      const speed = Math.abs(dx) / Math.max(1, event.timeStamp - current.time);
      const enough = Math.abs(dx) > element.clientWidth * TRIGGER_RATIO || speed > FLICK_PX_PER_MS;
      const action = dx > 0 ? onPrevious : onNext;
      if (enough && action) {
        element.style.transform = "";
        action();
      } else {
        settle(element, action ? dx : dx * RESISTANCE);
      }
    },
    onPointerCancel: (event: PointerEvent<HTMLElement>) => {
      if (gesture.current?.locked) settle(event.currentTarget, 0);
      gesture.current = null;
    },
    onClickCapture: (event: MouseEvent<HTMLElement>) => {
      if (swiped.current) event.stopPropagation();
      swiped.current = false;
    },
  };
}
