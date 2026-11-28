import Link from "next/link";
import type { ReactNode } from "react";
import { brand } from "@/lib/config/brand";
import { t } from "@/lib/i18n/tr";

export interface NavItem {
  href: string;
  label: string;
}

function SignOutButton({ action }: { action: () => Promise<void> }) {
  return (
    <form action={action}>
      <button type="submit" className="text-sm text-muted hover:text-text">
        {t.nav.signOut}
      </button>
    </form>
  );
}

/** Teacher layout: left sidebar + top bar (SPEC §12.1). */
export function TeacherShell({
  userName,
  nav,
  signOutAction,
  children,
}: {
  userName: string;
  nav: NavItem[];
  signOutAction: () => Promise<void>;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-border bg-surface md:min-h-screen md:w-60 md:border-r md:border-b-0">
        <div className="px-5 py-4 text-lg font-semibold text-primary">{brand.name}</div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="whitespace-nowrap rounded-control px-3 py-2 text-sm hover:bg-background"
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-end gap-4 border-b border-border bg-surface px-6 py-3">
          <span className="text-sm font-medium">{userName}</span>
          <SignOutButton action={signOutAction} />
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8">{children}</main>
      </div>
    </div>
  );
}

/** Student layout: top bar only (SPEC §12.1). */
export function StudentShell({
  userName,
  nav,
  signOutAction,
  children,
}: {
  userName: string;
  nav: NavItem[];
  signOutAction: () => Promise<void>;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3">
          <Link href="/student" className="text-lg font-semibold text-primary">
            {brand.name}
          </Link>
          <nav className="flex flex-1 gap-1">
            {nav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className="rounded-control px-3 py-2 text-sm hover:bg-background"
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <span className="text-sm font-medium">{userName}</span>
          <SignOutButton action={signOutAction} />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
