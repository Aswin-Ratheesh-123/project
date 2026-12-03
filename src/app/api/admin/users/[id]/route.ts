import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getSessionUser();
    if (!admin || admin.role !== "admin") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const { id } = await context.params;
    const userId = Number(id);
    if (!Number.isInteger(userId)) {
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
    }

    if (userId === admin.id) {
      return NextResponse.json(
        { error: "You cannot suspend your own admin account." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const [updated] = await db
      .update(users)
      .set({ isActive: Boolean(body.isActive) })
      .where(eq(users.id, userId))
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        isActive: users.isActive,
      });

    if (!updated) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("PATCH admin user error:", error);
    return NextResponse.json(
      { error: "Failed to update user status." },
      { status: 500 }
    );
  }
}
