import type { ComponentProps, ReactNode } from "react";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-center font-semibold transition-opacity hover:opacity-85 disabled:opacity-50";

export const buttonClass = {
  primary: `${base} bg-text text-paper`,
  secondary: `${base} bg-surface text-text`,
  danger: `${base} border border-danger text-danger`,
};

export const controlClass =
  "block w-full rounded-xl border border-muted/60 bg-paper px-3.5 text-base";

export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="mb-6 font-display text-3xl font-extrabold tracking-tight">
      {children}
    </h1>
  );
}

export function Field({
  label,
  hint,
  name,
  prefix,
  ...input
}: { label: string; hint?: string; name: string; prefix?: string } & Omit<
  ComponentProps<"input">,
  "prefix"
>) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block font-semibold">
        {label}
      </label>
      <div className="flex items-center rounded-xl border border-muted/60 bg-paper focus-within:border-blue focus-within:ring-2 focus-within:ring-blue">
        {prefix && (
          <span aria-hidden className="pl-3.5 text-muted">
            {prefix}
          </span>
        )}
        <input
          id={name}
          name={name}
          aria-describedby={hint ? `${name}-hint` : undefined}
          className={`h-12 w-full min-w-0 rounded-xl bg-transparent pr-3.5 text-base outline-none ${prefix ? "pl-0.5" : "pl-3.5"}`}
          {...input}
        />
      </div>
      {hint && (
        <p id={`${name}-hint`} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function FormError({ children }: { children?: ReactNode }) {
  return (
    <div role="alert">
      {children && (
        <p className="rounded-xl border border-danger px-3.5 py-3 text-danger">
          {children}
        </p>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-md px-5 py-14 text-center">
      <h2 className="font-display text-2xl font-bold text-balance">{title}</h2>
      <p className="mt-2 text-muted text-pretty">{text}</p>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}
