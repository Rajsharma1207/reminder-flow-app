
import type { SVGProps } from "react";

export function AppIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="none"
      {...props}
    >
        <path d="M12 2L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-3zm-1 6h2v5h3v2h-3v2h-2v-2H8v-2h3V8z" fill="hsl(var(--primary-foreground))" />
        <path d="M12 2L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-3z" fillOpacity="0.1" />
        <path d="M11 8h2v5h3v2h-3v2h-2v-2H8v-2h3V8z" fill="hsl(var(--primary))"/>
    </svg>
  );
}
