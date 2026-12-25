import type { ReactNode } from "react";

type Recharts = typeof import("recharts");

export const withFixedSizeChart = (recharts: Recharts) => ({
  ...recharts,
  ResponsiveContainer: ({ children }: { children: ReactNode }) => (
    <recharts.ResponsiveContainer width={400} aspect={1}>
      {children}
    </recharts.ResponsiveContainer>
  ),
});
