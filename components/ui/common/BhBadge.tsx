import type { HTMLAttributes } from "react";

type Tone = "default" | "primary" | "secondary" | "destructive";

const tones: Record<Tone, string> = {
  default: "bg-muted text-muted-foreground",
  primary: "bg-primary text-primary-foreground",
  secondary: "bg-secondary text-secondary-foreground",
  destructive: "bg-destructive text-destructive-foreground",
};

type BadgeProps = HTMLAttributes<HTMLSpanElement> & { tone?: Tone };

export default function BhBadge({
  tone = "default",
  className = "",
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]} ${className}`.trim()}
      {...props}
    />
  );
}
