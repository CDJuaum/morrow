import type { ReactNode } from "react";
import type { Account } from "../state/types";

export function IconButton({ label, onClick, children, active, disabled, className = "" }: {
  label: string; onClick?: () => void; children: ReactNode; active?: boolean; disabled?: boolean; className?: string;
}) {
  return (
    <button type="button" className={`icon-btn ${active ? "is-active" : ""} ${className}`} aria-label={label} title={label} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className={`toggle ${checked ? "on" : ""}`} onClick={() => onChange(!checked)}>
      <span />
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string;
}) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} className={value === o.value ? "on" : ""} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const AccountDot = ({ account, size = 8 }: { account?: Account; size?: number }) => (
  <span className="acct-dot" style={{ width: size, height: size, background: account ? `var(--account-${account.colorIndex})` : "var(--text-3)" }} title={account?.name} />
);

export const Row = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
  <div className="set-row">
    <div><div className="set-title">{title}</div>{hint && <div className="set-hint">{hint}</div>}</div>
    <div className="set-control">{children}</div>
  </div>
);
