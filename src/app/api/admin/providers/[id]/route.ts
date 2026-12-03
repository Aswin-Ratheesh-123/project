import { NextResponse } from "next/server";
import { db } from "@/db";
import { providerProfiles, type VerificationStatus } from "@/db/schema";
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
    const providerId = Number(id);
    if (!Number.isInteger(providerId)) {
      return NextResponse.json({ error: "Invalid provider ID." }, { status: 400 });
    }

    const body = await request.json();
    const status = body.verificationStatus as VerificationStatus;
    if (!["pending", "verified", "rejected"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid verification status." },
        { status: 400 }
      );
    }

    const [updated] = await db
      .update(providerProfiles)
      .set({
        verificationStatus: status,
        verificationNotes:
          typeof body.verificationNotes === "string"
            ? body.verificationNotes.trim()
            : undefined,
        updatedAt: new Date(),
      })
      .where(eq(providerProfiles.id, providerId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Provider not found." }, { status: 404 });
    }

    return NextResponse.json({ provider: updated });
  } catch (error) {
    console.error("PATCH admin provider error:", error);
    return NextResponse.json(
      { error: "Failed to update provider verification." },
      { status: 500 }
    );
  }
}
