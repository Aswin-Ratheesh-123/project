import { NextResponse } from "next/server";
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { recalculateProviderRating } from "@/lib/ratings";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const { id } = await context.params;
    const reviewId = Number(id);
    if (!Number.isInteger(reviewId)) {
      return NextResponse.json({ error: "Invalid review ID." }, { status: 400 });
    }

    const body = await request.json();
    const [updated] = await db
      .update(reviews)
      .set({ isVisible: Boolean(body.isVisible) })
      .where(eq(reviews.id, reviewId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Review not found." }, { status: 404 });
    }

    await recalculateProviderRating(updated.providerId);
    return NextResponse.json({ review: updated });
  } catch (error) {
    console.error("PATCH review error:", error);
    return NextResponse.json(
      { error: "Failed to moderate review." },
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
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const { id } = await context.params;
    const reviewId = Number(id);
    if (!Number.isInteger(reviewId)) {
      return NextResponse.json({ error: "Invalid review ID." }, { status: 400 });
    }

    const [deleted] = await db
      .delete(reviews)
      .where(eq(reviews.id, reviewId))
      .returning();

    if (!deleted) {
      return NextResponse.json({ error: "Review not found." }, { status: 404 });
    }

    await recalculateProviderRating(deleted.providerId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE review error:", error);
    return NextResponse.json(
      { error: "Failed to delete review." },
      { status: 500 }
    );
  }
}
