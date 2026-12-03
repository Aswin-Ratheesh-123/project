import { NextResponse } from "next/server";
import { db } from "@/db";
import { complaints, type ComplaintStatus } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

const VALID_COMPLAINT_STATUSES: ComplaintStatus[] = [
  "open",
  "in_review",
  "resolved",
  "dismissed",
];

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
    const complaintId = Number(id);
    if (!Number.isInteger(complaintId)) {
      return NextResponse.json({ error: "Invalid complaint ID." }, { status: 400 });
    }

    const body = await request.json();
    const updates: Partial<typeof complaints.$inferInsert> = {
      updatedAt: new Date(),
      resolvedById: user.id,
    };

    if (
      typeof body.status === "string" &&
      VALID_COMPLAINT_STATUSES.includes(body.status as ComplaintStatus)
    ) {
      updates.status = body.status as ComplaintStatus;
    }

    if (typeof body.adminResponse === "string") {
      updates.adminResponse = body.adminResponse.trim();
    }

    const [updated] = await db
      .update(complaints)
      .set(updates)
      .where(eq(complaints.id, complaintId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Complaint not found." }, { status: 404 });
    }

    return NextResponse.json({ complaint: updated });
  } catch (error) {
    console.error("PATCH complaint error:", error);
    return NextResponse.json(
      { error: "Failed to update complaint." },
      { status: 500 }
    );
  }
}
