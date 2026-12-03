import { NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, bookings } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    let whereClause;
    if (user.role === "customer") {
      whereClause = eq(complaints.customerId, user.id);
    } else if (user.role === "provider") {
      if (!user.providerProfile) {
        return NextResponse.json({ complaints: [] });
      }
      whereClause = eq(complaints.providerId, user.providerProfile.id);
    } else {
      whereClause = undefined;
    }

    const rows = await db.query.complaints.findMany({
      where: whereClause,
      with: {
        customer: { columns: { id: true, name: true, email: true, phone: true } },
        provider: { columns: { id: true, companyName: true } },
        booking: { columns: { id: true, bookingCode: true, scheduledDate: true } },
      },
      orderBy: [desc(complaints.createdAt)],
    });

    return NextResponse.json({ complaints: rows });
  } catch (error) {
    console.error("GET complaints error:", error);
    return NextResponse.json(
      { error: "Failed to load complaints." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to submit a complaint." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const category = String(body.category || "Service Quality").trim();
    const subject = String(body.subject || "").trim();
    const description = String(body.description || "").trim();
    const bookingId = body.bookingId ? Number(body.bookingId) : null;
    let providerId = body.providerId ? Number(body.providerId) : null;

    if (!subject || !description) {
      return NextResponse.json(
        { error: "Subject and detailed description are required." },
        { status: 400 }
      );
    }

    if (bookingId && Number.isInteger(bookingId)) {
      const booking = await db.query.bookings.findFirst({
        where: eq(bookings.id, bookingId),
      });
      if (booking && booking.customerId === user.id && !providerId) {
        providerId = booking.providerId;
      }
    }

    const randomCode = Math.floor(100 + Math.random() * 900);
    const complaintCode = `CMP-${randomCode}`;

    const [created] = await db
      .insert(complaints)
      .values({
        complaintCode,
        customerId: user.id,
        bookingId: bookingId && Number.isInteger(bookingId) ? bookingId : null,
        providerId: providerId && Number.isInteger(providerId) ? providerId : null,
        category,
        subject,
        description,
        status: "open",
      })
      .returning();

    return NextResponse.json({ complaint: created }, { status: 201 });
  } catch (error) {
    console.error("POST complaint error:", error);
    return NextResponse.json(
      { error: "Failed to submit complaint." },
      { status: 500 }
    );
  }
}
