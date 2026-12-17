import { db } from "../database/db.js";

export async function getRegionalPerformance(limit = 10) {
  const result = await db.query(
    `
    SELECT
      c.customer_state AS state,
      c.customer_city AS city,
      SUM(oi.price) AS revenue,
      COUNT(DISTINCT o.order_id) AS orders,
      COUNT(DISTINCT c.customer_unique_id) AS customers

    FROM customers c

    JOIN orders o
      ON c.customer_id = o.customer_id

    JOIN order_items oi
      ON o.order_id = oi.order_id

    GROUP BY
      c.customer_state,
      c.customer_city

    ORDER BY revenue DESC

    LIMIT $1;
    `,
    [limit]
  );

  return result.rows.map((row) => ({
    state: row.state,
    city: row.city,
    revenue: Number(row.revenue),
    orders: Number(row.orders),
    customers: Number(row.customers),
  }));
}