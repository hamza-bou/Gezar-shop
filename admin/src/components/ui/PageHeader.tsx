import type { ReactNode } from "react";

export function PageHeader({
  title,
  eyebrow = "Shop management",
  action,
}: {
  title: string;
  eyebrow?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
          {eyebrow}
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
          {title}
        </h1>
      </div>
      {action}
    </div>
  );
}
