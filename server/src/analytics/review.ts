import { db } from "../database/db.js";

export async function getReviewPerformance() {

  const overviewResult = await db.query(`
    SELECT
      AVG(review_score) AS average_score,
      COUNT(*) AS total_reviews,
      COUNT(review_comment_message) AS reviews_with_comments
    FROM reviews;
  `);

  const distributionResult = await db.query(`
    SELECT
      review_score AS score,
      COUNT(*) AS count
    FROM reviews
    GROUP BY review_score
    ORDER BY review_score ASC;
  `);

  const overview = overviewResult.rows[0];

  const totalReviews = Number(overview.total_reviews);
  const reviewsWithComments = Number(
    overview.reviews_with_comments
  );

return {
  averageScore: Number(overview.average_score),
  totalReviews,
  reviewsWithComments,
  commentRate:
    totalReviews === 0
      ? 0
      : (reviewsWithComments / totalReviews) * 100,
  distribution: distributionResult.rows.map((row) => ({
    score: Number(row.score),
    count: Number(row.count),
  })),
};
}