import { redirect } from "next/navigation";
import { db } from "@/db";
import { bookings, categories, resources, reviews } from "@/db/schema";
import { asc, desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import ProviderDashboardClient from "@/components/ProviderDashboardClient";

export const dynamic = "force-dynamic";

export default async function ProviderDashboardPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role === "customer") {
    redirect("/dashboard/customer");
  }
  if (user.role === "admin") {
    redirect("/dashboard/admin");
  }
  if (!user.providerProfile) {
    redirect("/");
  }

  const providerId = user.providerProfile.id;

  const [categoryList, providerResources, providerBookings, providerReviews] =
    await Promise.all([
      db.query.categories.findMany({
        where: eq(categories.isActive, true),
        orderBy: [asc(categories.sortOrder)],
      }),
      db.query.resources.findMany({
        where: eq(resources.providerId, providerId),
        orderBy: [desc(resources.createdAt)],
      }),
      db.query.bookings.findMany({
        where: eq(bookings.providerId, providerId),
        with: {
          customer: {
            columns: { id: true, name: true, email: true, phone: true },
          },
          resource: {
            columns: {
              id: true,
              title: true,
              subcategory: true,
              priceUnit: true,
            },
          },
        },
        orderBy: [desc(bookings.createdAt)],
      }),
      db.query.reviews.findMany({
        where: eq(reviews.providerId, providerId),
        with: {
          customer: { columns: { id: true, name: true } },
          resource: { columns: { id: true, title: true } },
        },
        orderBy: [desc(reviews.createdAt)],
      }),
    ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <ProviderDashboardClient
        initialProfile={user.providerProfile}
        initialResources={providerResources}
        initialBookings={providerBookings}
        initialReviews={providerReviews}
        categories={categoryList}
      />
    </div>
  );
}
