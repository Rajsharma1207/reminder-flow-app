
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
      <path d="M12 2L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5L12 2z" fill="hsl(var(--primary))"/>
      <path d="M12 11.5c-1 0-2.3.4-3.5 1.2V10l3.5-2 3.5 2v2.7c-1.2-.8-2.5-1.2-3.5-1.2z" fill="hsl(var(--primary-foreground))" fillOpacity="0.5"/>
      <text x="12" y="16.5" textAnchor="middle" fontSize="6" fontWeight="bold" fill="hsl(var(--primary-foreground))">R</text>
    </svg>
  );
}
