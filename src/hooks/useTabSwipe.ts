import { useCallback, useEffect, useRef, type RefObject, type TouchEvent } from 'react';

interface UseTabSwipeOptions {
  /** Ref to the element that tracks the finger with GPU translate3d during swipe */
  contentRef: RefObject<HTMLElement | null>;
  /** Disable gesture handling (e.g. while modals/sheets are open) */
  disabled?: boolean;
  /** Whether swiping past the left/right edges should rubber-band */
  canSwipePrev: boolean;
  canSwipeNext: boolean;
  /** Lower motion travel / instant snap for LITE_MOTION devices */
  liteMotion?: boolean;
  onSwipePrev: () => void;
  onSwipeNext: () => void;
}

const INTERACTIVE_SELECTOR =
  'input, textarea, select, [contenteditable="true"], [role="slider"], [data-no-swipe]';

function hasScrollableHorizontalAncestor(target: HTMLElement | null, boundary: HTMLElement): boolean {
  let node = target;
  while (node && node !== boundary) {
    const style = window.getComputedStyle(node);
    const ox = style.overflowX;
    if ((ox === 'auto' || ox === 'scroll') && node.scrollWidth > node.clientWidth + 2) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

/**
 * 60fps touch swipe gesture hook for tab-by-tab navigation.
 * Updates DOM transform directly via rAF (zero React re-renders during drag),
 * respects vertical scrolling via axis locking, ignores inputs/horizontal scrollers,
 * and adds rubber-band edge resistance when swiping past the first/last tab.
 */
export function useTabSwipe({
  contentRef,
  disabled = false,
  canSwipePrev,
  canSwipeNext,
  liteMotion = false,
  onSwipePrev,
  onSwipeNext,
}: UseTabSwipeOptions) {
  const stateRef = useRef({
    active: false,
    axis: 'none' as 'none' | 'x' | 'y',
    startX: 0,
    startY: 0,
    startTime: 0,
    lastX: 0,
    rafId: 0,
  });

  const snapTimerRef = useRef<number | null>(null);

  const resetInlineStyle = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    el.style.transform = '';
    el.style.opacity = '';
    el.style.transition = '';
    el.style.willChange = '';
  }, []);

  const snapBack = useCallback(
    (el: HTMLElement | null) => {
      if (!el) return;
      if (liteMotion) {
        resetInlineStyle(el);
        return;
      }
      el.style.transition =
        'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease';
      el.style.transform = 'translate3d(0, 0, 0)';
      el.style.opacity = '1';
      if (snapTimerRef.current !== null) window.clearTimeout(snapTimerRef.current);
      snapTimerRef.current = window.setTimeout(() => {
        resetInlineStyle(el);
        snapTimerRef.current = null;
      }, 240);
    },
    [liteMotion, resetInlineStyle]
  );

  useEffect(() => {
    return () => {
      if (snapTimerRef.current !== null) window.clearTimeout(snapTimerRef.current);
      if (stateRef.current.rafId) window.cancelAnimationFrame(stateRef.current.rafId);
    };
  }, []);

  const onTouchStart = useCallback(
    (e: TouchEvent<HTMLElement>) => {
      if (disabled || e.touches.length !== 1) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest(INTERACTIVE_SELECTOR)) return;
      if (hasScrollableHorizontalAncestor(target, e.currentTarget)) return;

      if (snapTimerRef.current !== null) {
        window.clearTimeout(snapTimerRef.current);
        snapTimerRef.current = null;
      }

      const touch = e.touches[0];
      stateRef.current = {
        active: true,
        axis: 'none',
        startX: touch.clientX,
        startY: touch.clientY,
        startTime: performance.now(),
        lastX: touch.clientX,
        rafId: 0,
      };
    },
    [disabled]
  );

  const onTouchMove = useCallback(
    (e: TouchEvent<HTMLElement>) => {
      const s = stateRef.current;
      if (!s.active || disabled || e.touches.length !== 1) return;

      const touch = e.touches[0];
      const dx = touch.clientX - s.startX;
      const dy = touch.clientY - s.startY;
      s.lastX = touch.clientX;

      if (s.axis === 'none') {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        if (Math.abs(dy) > Math.abs(dx) * 1.1) {
          s.axis = 'y';
          s.active = false;
          return;
        }
        if (Math.abs(dx) > Math.abs(dy) * 1.2) {
          s.axis = 'x';
          const el = contentRef.current;
          if (el) {
            el.style.transition = 'none';
            el.style.willChange = 'transform, opacity';
          }
        } else {
          return;
        }
      }

      if (s.axis !== 'x' || liteMotion) return;

      const el = contentRef.current;
      if (!el) return;

      const atBlockedEdge = (dx > 0 && !canSwipePrev) || (dx < 0 && !canSwipeNext);
      const offset = atBlockedEdge ? dx * 0.24 : Math.max(-135, Math.min(135, dx * 0.62));
      const fade = atBlockedEdge
        ? 1
        : Math.max(0.76, 1 - Math.abs(dx) / 520);

      if (s.rafId) window.cancelAnimationFrame(s.rafId);
      s.rafId = window.requestAnimationFrame(() => {
        el.style.transform = `translate3d(${offset.toFixed(1)}px, 0, 0)`;
        el.style.opacity = fade.toFixed(3);
      });
    },
    [disabled, liteMotion, canSwipePrev, canSwipeNext, contentRef]
  );

  const finishGesture = useCallback(
    (cancelled: boolean) => {
      const s = stateRef.current;
      if (!s.active) return;
      s.active = false;

      if (s.rafId) {
        window.cancelAnimationFrame(s.rafId);
        s.rafId = 0;
      }

      const el = contentRef.current;
      if (cancelled || s.axis !== 'x') {
        if (s.axis === 'x') snapBack(el);
        return;
      }

      const dx = s.lastX - s.startX;
      const dt = Math.max(performance.now() - s.startTime, 1);
      const velocity = dx / dt; // px/ms

      const goNext = canSwipeNext && (dx < -64 || (velocity < -0.45 && dx < -28));
      const goPrev = canSwipePrev && (dx > 64 || (velocity > 0.45 && dx > 28));

      if (goNext) {
        resetInlineStyle(el);
        onSwipeNext();
      } else if (goPrev) {
        resetInlineStyle(el);
        onSwipePrev();
      } else {
        snapBack(el);
      }
    },
    [canSwipeNext, canSwipePrev, contentRef, onSwipeNext, onSwipePrev, resetInlineStyle, snapBack]
  );

  const onTouchEnd = useCallback(() => finishGesture(false), [finishGesture]);
  const onTouchCancel = useCallback(() => finishGesture(true), [finishGesture]);

  return {
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    onTouchCancel,
  };
}
