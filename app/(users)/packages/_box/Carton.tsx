import type { ReactNode } from "react";
import { cn } from "cn";
import s from "./box.module.css";

export type CartonState = "closed" | "opening" | "open" | "sealing" | "sealed";

export function Carton({
  state,
  children,
  className,
  bodyClassName,
  ribbon = false,
}: {
  state: CartonState;
  children?: ReactNode;
  className?: string;
  bodyClassName?: string;
  ribbon?: boolean;
}) {
  return (
    <div data-state={state} data-ribbon={ribbon || undefined} className={cn(s.carton, className)}>
      <div className={s.lid} aria-hidden>
        <span className={cn(s.flap, s.flapLeft)} />
        <span className={cn(s.flap, s.flapRight)} />
      </div>
      <div className={cn(s.body, "p-4 sm:p-5", bodyClassName)}>
        <div className="relative">{children}</div>
      </div>
      <span className={cn(s.tape, s.tapeLid)} aria-hidden />
      <span className={cn(s.tape, s.tapeBody)} aria-hidden />
      {ribbon && (
        <svg viewBox="0 0 64 32" className={s.bow} aria-hidden>
          <path d="M32 16C20 2 4 4 8 14c2 8 16 6 24 2Z" />
          <path d="M32 16c12-14 28-12 24-2-2 8-16 6-24 2Z" />
          <path d="M29.5 18 22 31l5-1 4.5-11Z" />
          <path d="M34.5 18 42 31l-5-1-4.5-11Z" />
          <rect x="27.5" y="11.5" width="9" height="9" rx="3" className={s.knot} />
        </svg>
      )}
    </div>
  );
}
