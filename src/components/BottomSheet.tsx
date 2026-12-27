import { ReactNode, useEffect } from 'react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

/**
 * 60fps Material 3 ModalBottomSheet with smooth scrim fade-in and GPU slide-up.
 * Avoids full-screen backdrop-blur readback so mobile sheet animations stay locked at 60fps.
 */
export function BottomSheet({ open, onClose, title, children }: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="bm-backdrop-in fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="bm-anim-sheet bm-gpu-isolate w-full md:max-w-md rounded-t-[28px] md:rounded-[28px] px-6 pt-3 pb-7 md:pb-6 shadow-2xl max-h-[90vh] overflow-y-auto"
        style={{
          backgroundColor: 'var(--bm-high)',
          color: 'var(--bm-on-surface)',
        }}
      >
        <div
          className="mx-auto mb-4 h-1 w-9 rounded-full md:hidden"
          style={{ backgroundColor: 'var(--bm-outline)' }}
          aria-hidden="true"
        />
        {title && (
          <h2 className="text-[20px] font-medium leading-tight mb-3">{title}</h2>
        )}
        {children}
      </div>
    </div>
  );
}
