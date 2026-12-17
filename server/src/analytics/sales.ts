import { db } from "../database/db.js";

export async function getSalesOverview( //查询时间段内 总的销售额 订单数和平均订单金额
  startTime: string | null = null,
  endTime: string | null = null
) {
  const result = await db.query(
    `
    SELECT
      COALESCE(SUM(oi.price), 0) AS total_revenue,

      COUNT(DISTINCT o.order_id) AS total_orders,

      COALESCE(
        SUM(oi.price) /
        NULLIF(COUNT(DISTINCT o.order_id), 0),
        0
      ) AS average_order_value

    FROM order_items oi

    JOIN orders o
      ON oi.order_id = o.order_id

    WHERE
      ($1::date IS NULL
        OR o.order_purchase_timestamp >= $1::date)

      AND

      ($2::date IS NULL
        OR o.order_purchase_timestamp < ($2::date + INTERVAL '1 day'))
    `,
    [startTime, endTime]
  );

  return {
    totalRevenue: Number(result.rows[0].total_revenue),
    totalOrders: Number(result.rows[0].total_orders),
    averageOrderValue: Number(result.rows[0].average_order_value),
  };
}


export async function getMonthlySalesTrend( //月度销售趋势 计算每月销售额 订单数 每月一行数据用于折线图或柱状图数据展示
  startTime: string | null = null,
  endTime: string | null = null
) {
  const result = await db.query(
    `
    SELECT
      TO_CHAR(
        o.order_purchase_timestamp,
        'YYYY-MM'
      ) AS month,

      SUM(oi.price) AS revenue,

      COUNT(DISTINCT o.order_id) AS orders

    FROM orders o

    JOIN order_items oi
      ON o.order_id = oi.order_id

    WHERE
      ($1::date IS NULL
        OR o.order_purchase_timestamp >= $1::date)

      AND

      ($2::date IS NULL
        OR o.order_purchase_timestamp < ($2::date + INTERVAL '1 day'))

    GROUP BY TO_CHAR(
      o.order_purchase_timestamp,
      'YYYY-MM'
    )

    ORDER BY month ASC;
    `,
    [startTime, endTime]
  );

  return result.rows.map((row) => ({
    month: row.month,
    revenue: Number(row.revenue),
    orders: Number(row.orders),
  }));
}
