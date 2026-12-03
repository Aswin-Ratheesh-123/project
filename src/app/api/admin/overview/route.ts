import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  users,
  providerProfiles,
  categories,
  resources,
  bookings,
  reviews,
  complaints,
} from "@/db/schema";
import { asc, desc } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const [
      allUsers,
      allProviders,
      allCategories,
      allResources,
      allBookings,
      allReviews,
      allComplaints,
    ] = await Promise.all([
      db.query.users.findMany({
        columns: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          isActive: true,
          city: true,
          createdAt: true,
        },
        orderBy: [desc(users.createdAt)],
      }),
      db.query.providerProfiles.findMany({
        with: {
          user: {
            columns: { id: true, name: true, email: true, isActive: true },
          },
        },
        orderBy: [desc(providerProfiles.createdAt)],
      }),
      db.query.categories.findMany({
        orderBy: [asc(categories.sortOrder), asc(categories.id)],
      }),
      db.query.resources.findMany({
        with: {
          provider: { columns: { id: true, companyName: true, verificationStatus: true } },
        },
        orderBy: [desc(resources.createdAt)],
      }),
      db.query.bookings.findMany({
        with: {
          customer: { columns: { id: true, name: true, email: true, phone: true } },
          provider: { columns: { id: true, companyName: true } },
          resource: { columns: { id: true, title: true, subcategory: true } },
        },
        orderBy: [desc(bookings.createdAt)],
      }),
      db.query.reviews.findMany({
        with: {
          customer: { columns: { id: true, name: true } },
          provider: { columns: { id: true, companyName: true } },
          resource: { columns: { id: true, title: true } },
        },
        orderBy: [desc(reviews.createdAt)],
      }),
      db.query.complaints.findMany({
        with: {
          customer: { columns: { id: true, name: true, email: true } },
          provider: { columns: { id: true, companyName: true } },
          booking: { columns: { id: true, bookingCode: true } },
        },
        orderBy: [desc(complaints.createdAt)],
      }),
    ]);

    const metrics = {
      totalCustomers: allUsers.filter((u) => u.role === "customer").length,
      totalProviders: allProviders.length,
      pendingVerifications: allProviders.filter(
        (p) => p.verificationStatus === "pending"
      ).length,
      totalResources: allResources.length,
      totalBookings: allBookings.length,
      activeBookings: allBookings.filter((b) =>
        ["pending", "accepted", "in_progress"].includes(b.status)
      ).length,
      completedBookings: allBookings.filter((b) => b.status === "completed").length,
      openComplaints: allComplaints.filter(
        (c) => c.status === "open" || c.status === "in_review"
      ).length,
      totalReviews: allReviews.length,
    };

    return NextResponse.json({
      metrics,
      users: allUsers,
      providers: allProviders,
      categories: allCategories,
      resources: allResources,
      bookings: allBookings,
      reviews: allReviews,
      complaints: allComplaints,
    });
  } catch (error) {
    console.error("GET admin overview error:", error);
    return NextResponse.json(
      { error: "Failed to load admin overview." },
      { status: 500 }
    );
  }
}
