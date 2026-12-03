import { NextResponse } from "next/server";
import { db } from "@/db";
import { bookings, resources } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { getCityCoordinates } from "@/lib/geo";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    let whereClause;
    if (user.role === "customer") {
      whereClause = eq(bookings.customerId, user.id);
    } else if (user.role === "provider") {
      if (!user.providerProfile) {
        return NextResponse.json({ bookings: [] });
      }
      whereClause = eq(bookings.providerId, user.providerProfile.id);
    } else {
      whereClause = undefined;
    }

    const rows = await db.query.bookings.findMany({
      where: whereClause,
      with: {
        customer: {
          columns: { id: true, name: true, email: true, phone: true, city: true },
        },
        provider: true,
        resource: true,
        review: true,
      },
      orderBy: [desc(bookings.createdAt)],
    });

    return NextResponse.json({ bookings: rows });
  } catch (error) {
    console.error("GET bookings error:", error);
    return NextResponse.json(
      { error: "Failed to load bookings." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in as a customer to submit a booking request." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const resourceId = Number(body.resourceId);
    const workLocation = String(body.workLocation || "").trim();
    const workCity = String(body.workCity || user.city || "Bengaluru").trim();
    const scheduledDate = String(body.scheduledDate || "").trim();
    const scheduledTime = String(body.scheduledTime || "").trim();
    const durationUnits = Math.max(1, Math.round(Number(body.durationUnits) || 1));
    const customerNotes = body.customerNotes
      ? String(body.customerNotes).trim()
      : null;

    if (!Number.isInteger(resourceId) || !workLocation || !scheduledDate || !scheduledTime) {
      return NextResponse.json(
        {
          error:
            "Resource, work location, scheduled date, and preferred time are required.",
        },
        { status: 400 }
      );
    }

    const resource = await db.query.resources.findFirst({
      where: eq(resources.id, resourceId),
    });

    if (!resource || !resource.isActive) {
      return NextResponse.json(
        { error: "Selected resource is not available." },
        { status: 404 }
      );
    }

    const fallbackCoords = getCityCoordinates(workCity);
    const workLatitude =
      typeof body.workLatitude === "number"
        ? body.workLatitude
        : fallbackCoords.latitude;
    const workLongitude =
      typeof body.workLongitude === "number"
        ? body.workLongitude
        : fallbackCoords.longitude;

    const estimatedTotal = resource.priceRate * durationUnits;
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const bookingCode = `WM-${randomSuffix}`;

    const [created] = await db
      .insert(bookings)
      .values({
        bookingCode,
        customerId: user.id,
        providerId: resource.providerId,
        resourceId: resource.id,
        workLocation,
        workCity,
        workLatitude,
        workLongitude,
        scheduledDate,
        scheduledTime,
        durationUnits,
        estimatedTotal,
        customerNotes,
        status: "pending",
      })
      .returning();

    return NextResponse.json({ booking: created }, { status: 201 });
  } catch (error) {
    console.error("POST booking error:", error);
    return NextResponse.json(
      { error: "Failed to submit booking request." },
      { status: 500 }
    );
  }
}
