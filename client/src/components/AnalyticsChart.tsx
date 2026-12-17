
import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts";
import type { ChartData } from "../types/chart";

interface Props {
  chart: ChartData;
}

export default function AnalyticsChart({ chart }: Props) {
  const categories = chart.data.map(
    (item) => String(item[chart.xKey] ?? "")
  );

  const option: EChartsOption = {
    tooltip: {
      trigger: "axis",
    },
    legend: {
      show: chart.series.length > 1,
    },
    grid: {
      left: 60,
      right: 30,
      top: 30,
      bottom: 60,
    },
    xAxis: {
      type: "category",
      data: categories,
    },
    yAxis: {
      type: "value",
    },
    series: chart.series.map((series) => ({
      name: series.name,
      type: chart.type,
      smooth: chart.type === "line",
      data: chart.data.map((item) =>
        Number(item[series.dataKey] ?? 0)
      ),
    })),
  };

  return (
    <div className="analytics-chart">
      <h3>{chart.title}</h3>
      <ReactECharts
        option={option}
        style={{ height: 340, width: "100%" }}
      />
    </div>
  );
}
