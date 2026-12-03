import { db } from "@/db";
import { reviews, providerProfiles } from "@/db/schema";
import { and, eq } from "drizzle-orm";

export async function recalculateProviderRating(providerId: number) {
  const visibleReviews = await db.query.reviews.findMany({
    where: and(eq(reviews.providerId, providerId), eq(reviews.isVisible, true)),
    columns: { rating: true },
  });

  const totalReviews = visibleReviews.length;
  const avgRating =
    totalReviews > 0
      ? Math.round(
          (visibleReviews.reduce((acc, r) => acc + r.rating, 0) / totalReviews) *
            10
        ) / 10
      : 0;

  await db
    .update(providerProfiles)
    .set({ avgRating, totalReviews, updatedAt: new Date() })
    .where(eq(providerProfiles.id, providerId));
}
