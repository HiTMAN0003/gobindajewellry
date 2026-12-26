import { useLayoutEffect, useRef } from "react";
export function useModal(visible = true) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !visible) return;
    const opener = document.activeElement,
      overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!el.open) el.showModal();
    return () => {
      el.close();
      document.body.style.overflow = overflow;
      if (
        opener instanceof HTMLElement &&
        opener.isConnected &&
        document.activeElement === document.body
      )
        opener.focus({ preventScroll: true });
    };
  }, [visible]);
  return ref;
}
