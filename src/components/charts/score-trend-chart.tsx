"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getDomainById } from "@/config/domains";
import { formatLocalizedDate, formatLocalizedNumber } from "@/lib/i18n";
import type { Locale, SeniorityLevel } from "@/types";

export interface ScoreTrendPoint {
  sessionId: string;
  date: string;
  domain: string;
  score: number;
  assessedLevel: SeniorityLevel;
}

export function ScoreTrendChart({
  data,
  locale,
}: {
  data: ScoreTrendPoint[];
  locale: Locale;
}) {
  const chartData = data.map((point, idx) => ({
    label: formatLocalizedDate(point.date, locale, {
      month: "short",
      day: "numeric",
    }),
    score: point.score,
    domain: getDomainById(point.domain).shortName[locale],
    idx: idx + 1,
  }));

  return (
    <div dir="ltr" className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={chartData}
          margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
        >
          <defs>
            <linearGradient id="emeraldTrendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--border-default)"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            stroke="var(--text-muted)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            domain={[0, 100]}
            stroke="var(--text-muted)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-default)",
              borderRadius: "12px",
              fontSize: "12px",
              color: "var(--text-primary)",
            }}
            formatter={(value) => [
              `${formatLocalizedNumber(Number(value ?? 0), locale)} / ${formatLocalizedNumber(100, locale)}`,
              locale === "fa" ? "امتیاز" : "Score",
            ]}
          />
          <Area
            type="monotone"
            dataKey="score"
            stroke="#10B981"
            strokeWidth={2.5}
            fill="url(#emeraldTrendFill)"
            activeDot={{ r: 5, fill: "#10B981", stroke: "#ffffff", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
