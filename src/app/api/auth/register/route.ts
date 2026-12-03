import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, providerProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";
import { getCityCoordinates } from "@/lib/geo";

export async function POST(request: Request) {
  try {
    await ensureSeeded();
    const body = await request.json();

    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const phone = String(body.phone || "").trim();
    const role = body.role === "provider" ? "provider" : "customer";
    const city = String(body.city || "Bengaluru").trim();
    const address = String(body.address || "").trim();

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        { error: "Name, valid email, and password (min 6 chars) are required." },
        { status: 400 }
      );
    }

    const existing = await db.query.users.findFirst({
      where: eq(users.email, email),
    });

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const coords = getCityCoordinates(city);
    const lat =
      typeof body.latitude === "number" ? body.latitude : coords.latitude;
    const lng =
      typeof body.longitude === "number" ? body.longitude : coords.longitude;

    const passwordHash = await hashPassword(password);

    const [createdUser] = await db
      .insert(users)
      .values({
        name,
        email,
        passwordHash,
        phone: phone || null,
        role,
        isActive: true,
        city,
        address: address || null,
        latitude: lat,
        longitude: lng,
      })
      .returning();

    if (role === "provider") {
      const companyName = String(body.companyName || `${name} Services`).trim();
      const area = String(body.area || city).trim();
      await db.insert(providerProfiles).values({
        userId: createdUser.id,
        companyName,
        contactName: name,
        contactPhone: phone || "+91 90000 00000",
        contactEmail: email,
        address: address || `${area}, ${city}`,
        city,
        area,
        latitude: lat,
        longitude: lng,
        bio: String(body.bio || "Registered construction service provider on WorkMate.").trim(),
        yearsExperience: Number(body.yearsExperience) || 2,
        verificationStatus: "pending",
      });
    }

    await setSessionCookie({
      userId: createdUser.id,
      email: createdUser.email,
      name: createdUser.name,
      role: createdUser.role,
    });

    return NextResponse.json(
      {
        user: {
          id: createdUser.id,
          name: createdUser.name,
          email: createdUser.email,
          role: createdUser.role,
          city: createdUser.city,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Failed to register account." },
      { status: 500 }
    );
  }
}
