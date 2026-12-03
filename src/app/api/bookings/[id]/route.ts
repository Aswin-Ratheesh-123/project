import { NextResponse } from "next/server";
import { db } from "@/db";
import { bookings, type BookingStatus } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

const VALID_STATUSES: BookingStatus[] = [
  "pending",
  "accepted",
  "in_progress",
  "completed",
  "rejected",
  "cancelled",
];

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const { id } = await context.params;
    const bookingId = Number(id);
    if (!Number.isInteger(bookingId)) {
      return NextResponse.json({ error: "Invalid booking ID." }, { status: 400 });
    }

    const existing = await db.query.bookings.findFirst({
      where: eq(bookings.id, bookingId),
    });

    if (!existing) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    const body = await request.json();
    const nextStatus = body.status as BookingStatus | undefined;

    if (nextStatus && !VALID_STATUSES.includes(nextStatus)) {
      return NextResponse.json({ error: "Invalid booking status." }, { status: 400 });
    }

    if (user.role === "customer") {
      if (existing.customerId !== user.id) {
        return NextResponse.json({ error: "Forbidden." }, { status: 403 });
      }
      if (nextStatus !== "cancelled") {
        return NextResponse.json(
          { error: "Customers can only cancel pending or accepted bookings." },
          { status: 403 }
        );
      }
      if (existing.status !== "pending" && existing.status !== "accepted") {
        return NextResponse.json(
          { error: "Only pending or accepted bookings can be cancelled." },
          { status: 400 }
        );
      }
    } else if (user.role === "provider") {
      if (existing.providerId !== user.providerProfile?.id) {
        return NextResponse.json({ error: "Forbidden." }, { status: 403 });
      }
      if (
        nextStatus &&
        !["accepted", "rejected", "in_progress", "completed"].includes(nextStatus)
      ) {
        return NextResponse.json(
          { error: "Invalid status update for provider." },
          { status: 400 }
        );
      }
    } else if (user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const updates: Partial<typeof bookings.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (nextStatus) {
      updates.status = nextStatus;
    }
    if (typeof body.providerNotes === "string") {
      updates.providerNotes = body.providerNotes.trim();
    }

    const [updated] = await db
      .update(bookings)
      .set(updates)
      .where(eq(bookings.id, bookingId))
      .returning();

    return NextResponse.json({ booking: updated });
  } catch (error) {
    console.error("PATCH booking error:", error);
    return NextResponse.json(
      { error: "Failed to update booking." },
      { status: 500 }
    );
  }
}
