import { NextResponse } from "next/server";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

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
    const categoryId = Number(id);
    if (!Number.isInteger(categoryId)) {
      return NextResponse.json({ error: "Invalid category ID." }, { status: 400 });
    }

    const body = await request.json();
    const updates: Partial<typeof categories.$inferInsert> = {};

    if (typeof body.name === "string" && body.name.trim()) {
      updates.name = body.name.trim();
    }
    if (typeof body.description === "string" && body.description.trim()) {
      updates.description = body.description.trim();
    }
    if (Array.isArray(body.subcategories)) {
      updates.subcategories = body.subcategories
        .map((s: unknown) => String(s).trim())
        .filter(Boolean);
    }
    if (typeof body.isActive === "boolean") {
      updates.isActive = body.isActive;
    }

    const [updated] = await db
      .update(categories)
      .set(updates)
      .where(eq(categories.id, categoryId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Category not found." }, { status: 404 });
    }

    return NextResponse.json({ category: updated });
  } catch (error) {
    console.error("PATCH category error:", error);
    return NextResponse.json(
      { error: "Failed to update category." },
      { status: 500 }
    );
  }
}
