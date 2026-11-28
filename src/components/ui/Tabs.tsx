import Link from "next/link";
import { cn } from "./cn";

export interface TabItem {
  id: string;
  label: string;
  /** If set, the tab renders as a link (URL-driven tabs). */
  href?: string;
}

/** Presentational tabs: either link-based (href) or controlled (onChange). */
export function Tabs({
  items,
  activeId,
  onChange,
  className,
}: {
  items: TabItem[];
  activeId: string;
  onChange?: (id: string) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn("flex gap-1 overflow-x-auto border-b border-border", className)}
    >
      {items.map((item) => {
        const active = item.id === activeId;
        const cls = cn(
          "-mb-px whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium transition-colors",
          active ? "border-primary text-primary" : "border-transparent text-muted hover:text-text",
        );
        return item.href ? (
          <Link key={item.id} href={item.href} role="tab" aria-selected={active} className={cls}>
            {item.label}
          </Link>
        ) : (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            className={cls}
            onClick={() => onChange?.(item.id)}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
