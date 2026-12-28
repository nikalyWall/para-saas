"use client";
import GlassTabs from "@/components/liquid-glass/glass-tabs";
import type { Period } from "../lib/plans";
import "./period.css";
export function PeriodSwitch({
  period,
  change,
}: {
  period: Period;
  change: (p: Period) => void;
}) {
  return (
    <GlassTabs<Period>
      className="para-period glass-segments"
      aria-label="Срок подписки"
      value={period}
      onValueChange={change}
      options={[
        { value: "month", label: "Месяц" },
        {
          value: "year",
          label: (
            <>
              Год <b>2 месяца в подарок</b>
            </>
          ),
          "aria-label": "Год",
        },
      ]}
      size="lg"
    />
  );
}
