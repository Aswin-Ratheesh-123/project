import { NextResponse } from "next/server";
import { db } from "@/db";
import { resources, reviews } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureSeeded();
    const { id } = await context.params;
    const resourceId = Number(id);
    if (!Number.isInteger(resourceId)) {
      return NextResponse.json({ error: "Invalid resource ID." }, { status: 400 });
    }

    const resource = await db.query.resources.findFirst({
      where: eq(resources.id, resourceId),
      with: {
        provider: true,
        category: true,
      },
    });

    if (!resource) {
      return NextResponse.json({ error: "Resource not found." }, { status: 404 });
    }

    const providerReviews = await db.query.reviews.findMany({
      where: and(
        eq(reviews.providerId, resource.providerId),
        eq(reviews.isVisible, true)
      ),
      with: {
        customer: {
          columns: { id: true, name: true, city: true },
        },
        resource: {
          columns: { id: true, title: true, subcategory: true },
        },
      },
      orderBy: [desc(reviews.createdAt)],
      limit: 20,
    });

    return NextResponse.json({ resource, reviews: providerReviews });
  } catch (error) {
    console.error("GET resource detail error:", error);
    return NextResponse.json(
      { error: "Failed to load resource." },
      { status: 500 }
    );
  }
}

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
    const resourceId = Number(id);
    if (!Number.isInteger(resourceId)) {
      return NextResponse.json({ error: "Invalid resource ID." }, { status: 400 });
    }

    const existing = await db.query.resources.findFirst({
      where: eq(resources.id, resourceId),
    });
    if (!existing) {
      return NextResponse.json({ error: "Resource not found." }, { status: 404 });
    }

    const isOwner =
      user.role === "provider" && user.providerProfile?.id === existing.providerId;
    if (!isOwner && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const body = await request.json();
    const updates: Partial<typeof resources.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (typeof body.title === "string" && body.title.trim()) {
      updates.title = body.title.trim();
    }
    if (typeof body.description === "string" && body.description.trim()) {
      updates.description = body.description.trim();
    }
    if (typeof body.specifications === "string") {
      updates.specifications = body.specifications.trim();
    }
    if (typeof body.subcategory === "string" && body.subcategory.trim()) {
      updates.subcategory = body.subcategory.trim();
    }
    if (typeof body.priceRate === "number" && body.priceRate > 0) {
      updates.priceRate = Math.round(body.priceRate);
    }
    if (typeof body.priceUnit === "string" && body.priceUnit.trim()) {
      updates.priceUnit = body.priceUnit.trim();
    }
    if (
      body.availabilityStatus === "available" ||
      body.availabilityStatus === "busy" ||
      body.availabilityStatus === "unavailable"
    ) {
      updates.availabilityStatus = body.availabilityStatus;
    }
    if (typeof body.city === "string" && body.city.trim()) {
      updates.city = body.city.trim();
    }
    if (typeof body.area === "string" && body.area.trim()) {
      updates.area = body.area.trim();
    }
    if (typeof body.serviceRadiusKm === "number" && body.serviceRadiusKm > 0) {
      updates.serviceRadiusKm = Math.round(body.serviceRadiusKm);
    }
    if (typeof body.isActive === "boolean") {
      updates.isActive = body.isActive;
    }

    const [updated] = await db
      .update(resources)
      .set(updates)
      .where(eq(resources.id, resourceId))
      .returning();

    return NextResponse.json({ resource: updated });
  } catch (error) {
    console.error("PATCH resource error:", error);
    return NextResponse.json(
      { error: "Failed to update resource." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const { id } = await context.params;
    const resourceId = Number(id);
    if (!Number.isInteger(resourceId)) {
      return NextResponse.json({ error: "Invalid resource ID." }, { status: 400 });
    }

    const existing = await db.query.resources.findFirst({
      where: eq(resources.id, resourceId),
    });
    if (!existing) {
      return NextResponse.json({ error: "Resource not found." }, { status: 404 });
    }

    const isOwner =
      user.role === "provider" && user.providerProfile?.id === existing.providerId;
    if (!isOwner && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    await db.delete(resources).where(eq(resources.id, resourceId));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE resource error:", error);
    return NextResponse.json(
      { error: "Failed to delete resource." },
      { status: 500 }
    );
  }
}
