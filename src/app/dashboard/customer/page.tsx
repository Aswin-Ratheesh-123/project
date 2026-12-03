import { redirect } from "next/navigation";
import { db } from "@/db";
import { bookings, complaints } from "@/db/schema";
import { count, desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import CustomerDashboardClient from "@/components/CustomerDashboardClient";

export const dynamic = "force-dynamic";

export default async function CustomerDashboardPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role === "provider") {
    redirect("/dashboard/provider");
  }
  if (user.role === "admin") {
    redirect("/dashboard/admin");
  }

  const [userBookings, [complaintStats]] = await Promise.all([
    db.query.bookings.findMany({
      where: eq(bookings.customerId, user.id),
      with: {
        resource: {
          columns: { id: true, title: true, subcategory: true, priceUnit: true },
        },
        provider: {
          columns: {
            id: true,
            companyName: true,
            contactPhone: true,
            avgRating: true,
          },
        },
        review: {
          columns: { id: true, rating: true, comment: true },
        },
      },
      orderBy: [desc(bookings.createdAt)],
    }),
    db
      .select({ value: count() })
      .from(complaints)
      .where(eq(complaints.customerId, user.id)),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <CustomerDashboardClient
        user={{
          id: user.id,
          name: user.name,
          email: user.email,
          city: user.city,
        }}
        initialBookings={userBookings}
        openComplaintsCount={complaintStats.value}
      />
    </div>
  );
}
