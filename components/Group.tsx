"use client";
import { useRef, useSyncExternalStore } from "react";

const PHONE = "(max-width:860px)";
const watch = (cb: () => void) => {
  const m = matchMedia(PHONE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
export const usePhone = () => useSyncExternalStore(watch, () => matchMedia(PHONE).matches, () => false);

/** A titled list. With onToggle it folds, so long lists stay short on a phone. */
export default function Group({ title, count, hint, open = true, onToggle, children }: {
  title: string;
  count: number;
  hint?: string;
  open?: boolean;
  onToggle?: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const label = <><span>{title}</span><span>{count} เครื่อง</span></>;
  function toggle() {
    onToggle?.();
    // Opening one group folds another above it; bring this one back into view.
    if (!open) requestAnimationFrame(() => ref.current?.scrollIntoView({ block: "start" }));
  }
  return (
    <section ref={ref} className={onToggle ? "fold" : ""}>
      <h2>{onToggle ? <button aria-expanded={open} onClick={toggle}>{label}</button> : label}</h2>
      {open && hint && <p className="foot">{hint}</p>}
      {open && <div className="list">{children}</div>}
    </section>
  );
}
