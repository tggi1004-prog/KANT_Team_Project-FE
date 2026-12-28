export const RECOMMEND = {
  points: { rating: 45, reviews: 30, likes: 15, video: 10 },
  ratingFloor: 4,
  ratingPriorReviews: 50,
  likesHalf: 10,
} as const;

const ON_SALE = "p.sale_status = 'on_sale'";

const ratedReviews = (t: string) =>
  `(CASE WHEN ${t}.rating IS NULL THEN 0 ELSE COALESCE(${t}.review_count, 0) END)`;

const meanRating = `COALESCE((SELECT avg(p.rating) FROM public.products p WHERE ${ON_SALE} AND p.rating IS NOT NULL AND p.review_count > 0), 0)`;

const adjustedRating = (t: string) =>
  `((${ratedReviews(t)} * COALESCE(${t}.rating, 0) + ${RECOMMEND.ratingPriorReviews} * ${meanRating}) / (${ratedReviews(t)} + ${RECOMMEND.ratingPriorReviews}))`;

export const productLikeCount = (t: string) =>
  `(SELECT count(*)::int FROM public.likes l WHERE l.product_id = ${t}.id)`;

const { points } = RECOMMEND;

export const RECOMMEND_PARTS = {
  rating: `LEAST(${points.rating}, GREATEST(0, ${points.rating} * (${adjustedRating("products")} - ${RECOMMEND.ratingFloor})))`,
  reviews: `${points.reviews} * COALESCE(ln(1 + COALESCE(products.review_count, 0)) / NULLIF(ln(1 + (SELECT max(p.review_count) FROM public.products p WHERE ${ON_SALE})), 0), 0)`,
  likes: `${points.likes} * ${productLikeCount("products")}::numeric / (${productLikeCount("products")} + ${RECOMMEND.likesHalf})`,
  video: `(CASE WHEN products.recommend_videos @> '[{}]'::jsonb THEN ${points.video} ELSE 0 END)`,
};

export const RECOMMEND_SCORE = Object.values(RECOMMEND_PARTS).join(" + ");

export const RECOMMEND_ORDER = `(products.stock = 0), (${RECOMMEND_SCORE}) DESC, products.id DESC`;
