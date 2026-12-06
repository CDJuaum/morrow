import { useEffect, type ReactNode } from "react";

export interface MenuItem { label: string; icon: ReactNode; onSelect: () => void; danger?: boolean; separatorBefore?: boolean }

export function ContextMenu({ x, y, items, onClose }: { x: number; y: number; items: MenuItem[]; onClose: () => void }) {
  useEffect(() => {
    const close = () => onClose();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("click", close); window.addEventListener("blur", close); window.addEventListener("keydown", key);
    return () => { window.removeEventListener("click", close); window.removeEventListener("blur", close); window.removeEventListener("keydown", key); };
  }, [onClose]);
  const left = Math.min(x, window.innerWidth - 220), top = Math.min(y, window.innerHeight - items.length * 34 - 16);
  return (
    <div className="menu" role="menu" style={{ left, top }} onContextMenu={(e) => e.preventDefault()}>
      {items.map((it) => (
        <div key={it.label}>
          {it.separatorBefore && <hr />}
          <button type="button" role="menuitem" className={it.danger ? "danger" : ""} onClick={() => { it.onSelect(); onClose(); }}>{it.icon}{it.label}</button>
        </div>
      ))}
    </div>
  );
}
