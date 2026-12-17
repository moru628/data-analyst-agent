import { db } from "../database/db.js";

export async function getCategoryPerformance(limit = 10) {
  const result = await db.query(
    `
    SELECT
      pc.product_category_name_english AS category,
      SUM(oi.price) AS revenue,
      COUNT(DISTINCT oi.order_id) AS orders,
      AVG(oi.price) AS average_price

    FROM order_items oi

    JOIN products p
      ON oi.product_id = p.product_id

    JOIN product_categories pc
      ON p.product_category_name = pc.product_category_name

    GROUP BY pc.product_category_name_english

    ORDER BY revenue DESC

    LIMIT $1;
    `,
    [limit]
  );

  return result.rows.map((row) => ({
    category: row.category,
    revenue: Number(row.revenue),
    orders: Number(row.orders),
    averagePrice: Number(row.average_price),
  }));
}