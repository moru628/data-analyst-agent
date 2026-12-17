export interface ChartSeries {
  name: string;
  dataKey: string;
}

export interface ChartData {
  type: "line" | "bar";
  title: string;
  xKey: string;
  series: ChartSeries[];
  data: Record<string, string | number>[];
}

// const chart: ChartData = {
//   type: "bar",
//   title: "商品类别销售额 Top 5",
//   xKey: "category",
//   series: [
//     {
//       name: "销售额",
//       dataKey: "revenue",
//     },
//   ],
//   data: [
//     { category: "Category A", revenue: 125000 },
//     { category: "Category B", revenue: 98000 },
//   ],
// };