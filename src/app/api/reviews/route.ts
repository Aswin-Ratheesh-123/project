import { NextResponse } from "next/server";
import { db } from "@/db";
import { reviews, bookings } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { recalculateProviderRating } from "@/lib/ratings";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const providerId = searchParams.get("providerId");
    const includeHidden = searchParams.get("all") === "true";

    const conditions = [];
    if (!includeHidden) {
      conditions.push(eq(reviews.isVisible, true));
    }
    if (providerId && Number.isInteger(Number(providerId))) {
      conditions.push(eq(reviews.providerId, Number(providerId)));
    }

    const rows = await db.query.reviews.findMany({
      where: conditions.length > 0 ? and(...conditions) : undefined,
      with: {
        customer: { columns: { id: true, name: true, city: true } },
        provider: { columns: { id: true, companyName: true } },
        resource: { columns: { id: true, title: true, subcategory: true } },
        booking: { columns: { id: true, bookingCode: true } },
      },
      orderBy: [desc(reviews.createdAt)],
    });

    return NextResponse.json({ reviews: rows });
  } catch (error) {
    console.error("GET reviews error:", error);
    return NextResponse.json(
      { error: "Failed to load reviews." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const body = await request.json();
    const bookingId = Number(body.bookingId);
    const rating = Number(body.rating);
    const comment = String(body.comment || "").trim();

    if (
      !Number.isInteger(bookingId) ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5 ||
      !comment
    ) {
      return NextResponse.json(
        { error: "Valid booking, rating (1-5), and review comment are required." },
        { status: 400 }
      );
    }

    const booking = await db.query.bookings.findFirst({
      where: eq(bookings.id, bookingId),
    });

    if (!booking || booking.customerId !== user.id) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    if (booking.status !== "completed") {
      return NextResponse.json(
        { error: "You can only rate and review completed services." },
        { status: 400 }
      );
    }

    const existingReview = await db.query.reviews.findFirst({
      where: eq(reviews.bookingId, bookingId),
    });

    if (existingReview) {
      return NextResponse.json(
        { error: "You have already reviewed this booking." },
        { status: 409 }
      );
    }

    const [created] = await db
      .insert(reviews)
      .values({
        bookingId: booking.id,
        customerId: user.id,
        providerId: booking.providerId,
        resourceId: booking.resourceId,
        rating,
        comment,
        isVisible: true,
      })
      .returning();

    await recalculateProviderRating(booking.providerId);

    return NextResponse.json({ review: created }, { status: 201 });
  } catch (error) {
    console.error("POST review error:", error);
    return NextResponse.json(
      { error: "Failed to submit review." },
      { status: 500 }
    );
  }
}
