
import { buildChartData } from "./services/chartService.js";

const toolName = "get_monthly_sales_trend";

const toolData = [
  {
    month: "2018-01",
    revenue: 950030.36,
    orders: 7220,
  },
  {
    month: "2018-02",
    revenue: 844178.71,
    orders: 6694,
  },
  {
    month: "2018-03",
    revenue: 983213.44,
    orders: 7188,
  },
];

const chart = buildChartData(toolName, toolData);

console.log(
  "CHART DATA:",
  JSON.stringify(chart, null, 2)
);
