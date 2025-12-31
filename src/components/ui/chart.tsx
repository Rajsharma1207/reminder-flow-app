
import * as React from "react"

import { cn } from "@/lib/utils"

export interface ChartContainerProps
  extends React.HTMLAttributes<HTMLDivElement> {
  config: Record<string, { label: string; color: string }>
}

export function ChartContainer({
  className,
  config,
  children,
  ...props
}: ChartContainerProps) {
  return (
    <div className={cn("grid w-full gap-4", className)} {...props}>
      {children}
      <div className="flex items-center pt-2 text-sm">
        <span className="mr-2 text-muted-foreground">Legend:</span>
        {Object.entries(config).map(([key, value]) => (
          <div key={key} className="flex items-center mr-4 last:mr-0">
            <span
              className="block w-2 h-2 mr-1 rounded-full"
              style={{ backgroundColor: value.color }}
            />
            <span>{value.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

interface ChartTooltipContentProps {
  payload: any[]
  label: string
  indicator?: "dot" | "square"
}

export function ChartTooltipContent({
  payload,
  label,
  indicator = "dot",
}: ChartTooltipContentProps) {
  if (!payload || payload.length === 0) {
    return null
  }
  return (
    <div className="rounded-md border bg-popover px-3 py-1 text-sm font-medium text-popover-foreground shadow-md">
      <div className="mb-1 flex items-center justify-between space-x-2">
        <p className="font-bold">{label}</p>
      </div>
      <ul className="grid gap-1">
        {payload.map((item, index) => (
          <li key={index} className="flex items-center">
            {indicator === "dot" ? (
              <span
                className="mr-2 h-2 w-2 rounded-full"
                style={{ backgroundColor: item.color }}
              />
            ) : (
              <span
                className="mr-2 h-2 w-2"
                style={{ backgroundColor: item.color }}
              />
            )}
            {item.name}: {item.value}
          </li>
        ))}
      </ul>
    </div>
  )
}

    