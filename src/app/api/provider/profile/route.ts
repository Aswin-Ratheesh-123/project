import { NextResponse } from "next/server";
import { db } from "@/db";
import { providerProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { getCityCoordinates } from "@/lib/geo";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "provider" || !user.providerProfile) {
    return NextResponse.json({ error: "Provider access required." }, { status: 403 });
  }
  return NextResponse.json({ profile: user.providerProfile });
}

export async function PATCH(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "provider" || !user.providerProfile) {
      return NextResponse.json({ error: "Provider access required." }, { status: 403 });
    }

    const body = await request.json();
    const updates: Partial<typeof providerProfiles.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (typeof body.companyName === "string" && body.companyName.trim()) {
      updates.companyName = body.companyName.trim();
    }
    if (typeof body.contactName === "string" && body.contactName.trim()) {
      updates.contactName = body.contactName.trim();
    }
    if (typeof body.contactPhone === "string" && body.contactPhone.trim()) {
      updates.contactPhone = body.contactPhone.trim();
    }
    if (typeof body.contactEmail === "string" && body.contactEmail.trim()) {
      updates.contactEmail = body.contactEmail.trim();
    }
    if (typeof body.address === "string" && body.address.trim()) {
      updates.address = body.address.trim();
    }
    if (typeof body.city === "string" && body.city.trim()) {
      const cityVal = body.city.trim();
      updates.city = cityVal;
      const coords = getCityCoordinates(cityVal);
      updates.latitude =
        typeof body.latitude === "number" ? body.latitude : coords.latitude;
      updates.longitude =
        typeof body.longitude === "number" ? body.longitude : coords.longitude;
    }
    if (typeof body.area === "string" && body.area.trim()) {
      updates.area = body.area.trim();
    }
    if (typeof body.latitude === "number") {
      updates.latitude = body.latitude;
    }
    if (typeof body.longitude === "number") {
      updates.longitude = body.longitude;
    }
    if (typeof body.bio === "string") {
      updates.bio = body.bio.trim();
    }
    if (typeof body.yearsExperience === "number" && body.yearsExperience >= 0) {
      updates.yearsExperience = Math.round(body.yearsExperience);
    }

    const [updated] = await db
      .update(providerProfiles)
      .set(updates)
      .where(eq(providerProfiles.id, user.providerProfile.id))
      .returning();

    return NextResponse.json({ profile: updated });
  } catch (error) {
    console.error("PATCH provider profile error:", error);
    return NextResponse.json(
      { error: "Failed to update provider profile." },
      { status: 500 }
    );
  }
}
