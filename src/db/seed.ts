import { db } from "@/db";
import {
  users,
  providerProfiles,
  categories,
  resources,
  bookings,
  reviews,
  complaints,
} from "@/db/schema";
import { count, sql } from "drizzle-orm";
import bcrypt from "bcryptjs";

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (seedPromise) {
    return seedPromise;
  }
  seedPromise = runSeed().catch((err) => {
    seedPromise = null;
    throw err;
  });
  return seedPromise;
}

async function runSeed(): Promise<void> {
  const [{ value: initialCatCount }] = await db
    .select({ value: count() })
    .from(categories);

  if (initialCatCount > 0) {
    return;
  }

  await db.execute(sql`SELECT pg_advisory_lock(982341)`);
  try {
    const [{ value: catCount }] = await db
      .select({ value: count() })
      .from(categories);

    if (catCount > 0) {
      return;
    }

    await performSeedInsert();
  } finally {
    await db.execute(sql`SELECT pg_advisory_unlock(982341)`).catch(() => {});
  }
}

async function performSeedInsert(): Promise<void> {

  const demoPasswordHash = await bcrypt.hash("workmate123", 10);

  // 1. Seed Categories
  const insertedCategories = await db
    .insert(categories)
    .values([
      {
        slug: "vehicles",
        name: "Vehicles & Machinery",
        description:
          "Heavy earthmovers, excavators, cranes, tipper lorries, and construction tractors ready for site dispatch.",
        icon: "Truck",
        subcategories: [
          "JCB",
          "Hitachi Machine",
          "Crane",
          "Lorry",
          "Tractor",
          "Concrete Mixer Truck",
        ],
        isActive: true,
        sortOrder: 1,
      },
      {
        slug: "workers",
        name: "Workers",
        description:
          "Certified and experienced plumbers, electricians, masons, painters, carpenters, and site crews.",
        icon: "HardHat",
        subcategories: [
          "Plumber",
          "Electrician",
          "Mason",
          "Painter",
          "Carpenter",
          "Welder",
          "Tile Setter",
        ],
        isActive: true,
        sortOrder: 2,
      },
      {
        slug: "tools",
        name: "Tools & Equipment",
        description:
          "Industrial drilling machines, wood-cutting saws, electric screwdrivers, welding machines, and site gear.",
        icon: "Wrench",
        subcategories: [
          "Drilling Machine",
          "Wood-Cutting Machine",
          "Screwdriver Kit",
          "Welding Machine",
          "Angle Grinder",
          "Scaffolding Set",
        ],
        isActive: true,
        sortOrder: 3,
      },
    ])
    .returning();

  const catMap = new Map(insertedCategories.map((c) => [c.slug, c.id]));

  // 2. Seed Users (Admin, Customers, Providers)
  const insertedUsers = await db
    .insert(users)
    .values([
      {
        name: "WorkMate Admin",
        email: "admin@workmate.in",
        passwordHash: demoPasswordHash,
        phone: "+91 98000 00001",
        role: "admin",
        isActive: true,
        city: "Bengaluru",
        address: "WorkMate HQ, Indiranagar",
        latitude: 12.9784,
        longitude: 77.6408,
      },
      {
        name: "Arjun Nair",
        email: "customer@workmate.in",
        passwordHash: demoPasswordHash,
        phone: "+91 98450 11223",
        role: "customer",
        isActive: true,
        city: "Bengaluru",
        address: "Plot 42, Whitefield Main Rd",
        latitude: 12.9698,
        longitude: 77.75,
      },
      {
        name: "Priya Menon",
        email: "priya.customer@workmate.in",
        passwordHash: demoPasswordHash,
        phone: "+91 98401 55667",
        role: "customer",
        isActive: true,
        city: "Chennai",
        address: "18 OMR Road, Sholinganallur",
        latitude: 12.901,
        longitude: 80.2279,
      },
      {
        name: "Raghavendra Earthmovers",
        email: "provider@workmate.in",
        passwordHash: demoPasswordHash,
        phone: "+91 99001 23456",
        role: "provider",
        isActive: true,
        city: "Bengaluru",
        address: "Survey 14, Hoodi Industrial Area, Whitefield",
        latitude: 12.9915,
        longitude: 77.7159,
      },
      {
        name: "Kaveri Skilled Crew & Civil Works",
        email: "kaveri.workers@workmate.in",
        passwordHash: demoPasswordHash,
        phone: "+91 99002 34567",
        role: "provider",
        isActive: true,
        city: "Bengaluru",
        address: "29 Outer Ring Road, Bellandur",
        latitude: 12.9279,
        longitude: 77.6762,
      },
      {
        name: "Apex Power Tools & Rentals",
        email: "apex.tools@workmate.in",
        passwordHash: demoPasswordHash,
        phone: "+91 99003 45678",
        role: "provider",
        isActive: true,
        city: "Bengaluru",
        address: "88 Hosur Main Rd, Electronic City",
        latitude: 12.8452,
        longitude: 77.6602,
      },
      {
        name: "Coromandel Heavy Fleet",
        email: "coromandel.fleet@workmate.in",
        passwordHash: demoPasswordHash,
        phone: "+91 98409 87654",
        role: "provider",
        isActive: true,
        city: "Chennai",
        address: "45 Industrial Estate, Ambattur",
        latitude: 13.1143,
        longitude: 80.1548,
      },
      {
        name: "Deccan Infra Services",
        email: "deccan.pending@workmate.in",
        passwordHash: demoPasswordHash,
        phone: "+91 97001 65432",
        role: "provider",
        isActive: true,
        city: "Hyderabad",
        address: "12 Madhapur Main Rd, HITEC City",
        latitude: 17.4435,
        longitude: 78.3772,
      },
    ])
    .returning();

  const userByEmail = new Map(insertedUsers.map((u) => [u.email, u]));

  // 3. Seed Provider Profiles
  const insertedProviders = await db
    .insert(providerProfiles)
    .values([
      {
        userId: userByEmail.get("provider@workmate.in")!.id,
        companyName: "Raghavendra Earthmovers & Fleet",
        contactName: "Raghavendra Rao",
        contactPhone: "+91 99001 23456",
        contactEmail: "provider@workmate.in",
        address: "Survey 14, Hoodi Industrial Area, Whitefield",
        city: "Bengaluru",
        area: "Whitefield",
        latitude: 12.9915,
        longitude: 77.7159,
        bio: "12+ years supplying JCBs, Hitachi excavators, cranes, tipper lorries, and tractors across Bengaluru residential and commercial sites.",
        yearsExperience: 12,
        verificationStatus: "verified",
        verificationNotes: "RC books, operator licenses, and GST verified.",
        avgRating: 4.8,
        totalReviews: 2,
      },
      {
        userId: userByEmail.get("kaveri.workers@workmate.in")!.id,
        companyName: "Kaveri Skilled Crew & Civil Works",
        contactName: "Suresh Gowda",
        contactPhone: "+91 99002 34567",
        contactEmail: "kaveri.workers@workmate.in",
        address: "29 Outer Ring Road, Bellandur",
        city: "Bengaluru",
        area: "Bellandur",
        latitude: 12.9279,
        longitude: 77.6762,
        bio: "Verified team of licensed plumbers, electricians, master masons, painters, and finish carpenters for residential and commercial builds.",
        yearsExperience: 9,
        verificationStatus: "verified",
        verificationNotes: "Trade certifications and ID proofs verified.",
        avgRating: 4.9,
        totalReviews: 1,
      },
      {
        userId: userByEmail.get("apex.tools@workmate.in")!.id,
        companyName: "Apex Power Tools & Rentals",
        contactName: "Karthik Subramanian",
        contactPhone: "+91 99003 45678",
        contactEmail: "apex.tools@workmate.in",
        address: "88 Hosur Main Rd, Electronic City",
        city: "Bengaluru",
        area: "Electronic City",
        latitude: 12.8452,
        longitude: 77.6602,
        bio: "Commercial-grade Bosch, Makita, and ESAB power tools inspected after every rental — drills, wood cutters, screwdrivers, and welding sets.",
        yearsExperience: 7,
        verificationStatus: "verified",
        verificationNotes: "Equipment safety calibration verified.",
        avgRating: 4.5,
        totalReviews: 1,
      },
      {
        userId: userByEmail.get("coromandel.fleet@workmate.in")!.id,
        companyName: "Coromandel Heavy Fleet & Crew",
        contactName: "Velmurugan S",
        contactPhone: "+91 98409 87654",
        contactEmail: "coromandel.fleet@workmate.in",
        address: "45 Industrial Estate, Ambattur",
        city: "Chennai",
        area: "Ambattur",
        latitude: 13.1143,
        longitude: 80.1548,
        bio: "Serving Chennai & OMR corridors with hydraulic cranes, tipper lorries, and certified site crews.",
        yearsExperience: 10,
        verificationStatus: "verified",
        verificationNotes: "Fleet permits verified.",
        avgRating: 4.7,
        totalReviews: 0,
      },
      {
        userId: userByEmail.get("deccan.pending@workmate.in")!.id,
        companyName: "Deccan Infra Services",
        contactName: "Mahesh Reddy",
        contactPhone: "+91 97001 65432",
        contactEmail: "deccan.pending@workmate.in",
        address: "12 Madhapur Main Rd, HITEC City",
        city: "Hyderabad",
        area: "HITEC City",
        latitude: 17.4435,
        longitude: 78.3772,
        bio: "Earthmoving machinery and MEP technicians serving West Hyderabad.",
        yearsExperience: 4,
        verificationStatus: "pending",
        verificationNotes: "Awaiting admin verification of insurance certificates.",
        avgRating: 0,
        totalReviews: 0,
      },
    ])
    .returning();

  const provByEmail = new Map(
    insertedProviders.map((p) => [p.contactEmail, p])
  );

  const raghav = provByEmail.get("provider@workmate.in")!;
  const kaveri = provByEmail.get("kaveri.workers@workmate.in")!;
  const apex = provByEmail.get("apex.tools@workmate.in")!;
  const coromandel = provByEmail.get("coromandel.fleet@workmate.in")!;
  const deccan = provByEmail.get("deccan.pending@workmate.in")!;

  // 4. Seed Resources across all 3 categories
  const insertedResources = await db
    .insert(resources)
    .values([
      // Vehicles & Machinery
      {
        providerId: raghav.id,
        categoryId: catMap.get("vehicles")!,
        categorySlug: "vehicles",
        subcategory: "JCB",
        title: "JCB 3DX Super Backhoe Loader (With Operator)",
        description:
          "Ideal for foundation trenching, site clearing, basement excavation, and loading debris. Includes certified operator and standard diesel allowance.",
        specifications: "76 HP • 1.1 cu.m Front Bucket • 4.77m Dig Depth",
        priceRate: 1450,
        priceUnit: "per hour",
        availabilityStatus: "available",
        city: "Bengaluru",
        area: "Whitefield",
        latitude: 12.9915,
        longitude: 77.7159,
        serviceRadiusKm: 40,
      },
      {
        providerId: raghav.id,
        categoryId: catMap.get("vehicles")!,
        categorySlug: "vehicles",
        subcategory: "Hitachi Machine",
        title: "Tata Hitachi EX200LC Hydraulic Excavator",
        description:
          "Heavy-duty crawler excavator for deep commercial foundation digging, rock breaking, and large-scale earthmoving projects.",
        specifications: "20 Ton Class • 0.9 cu.m Bucket • Breaker Attachment Ready",
        priceRate: 2400,
        priceUnit: "per hour",
        availabilityStatus: "available",
        city: "Bengaluru",
        area: "Whitefield",
        latitude: 12.9915,
        longitude: 77.7159,
        serviceRadiusKm: 50,
      },
      {
        providerId: raghav.id,
        categoryId: catMap.get("vehicles")!,
        categorySlug: "vehicles",
        subcategory: "Lorry",
        title: "10-Wheeler Hydraulic Tipper Lorry (18 Ton)",
        description:
          "Reliable sand, aggregate, M-sand, and debris transport lorry with hydraulic tipper body and experienced driver.",
        specifications: "18 Ton Payload • 16 cu.m Box • GPS Tracked",
        priceRate: 5200,
        priceUnit: "per day",
        availabilityStatus: "available",
        city: "Bengaluru",
        area: "Whitefield",
        latitude: 12.982,
        longitude: 77.728,
        serviceRadiusKm: 60,
      },
      {
        providerId: raghav.id,
        categoryId: catMap.get("vehicles")!,
        categorySlug: "vehicles",
        subcategory: "Tractor",
        title: "Mahindra 575 DI Construction Tractor & Trailer",
        description:
          "Compact site tractor with tipping trailer for narrow-lane material shifting, brick delivery, and site leveling.",
        specifications: "45 HP • 4 Ton Hydraulic Trailer • Tight Turning Radius",
        priceRate: 2600,
        priceUnit: "per day",
        availabilityStatus: "busy",
        city: "Bengaluru",
        area: "Marathahalli",
        latitude: 12.9592,
        longitude: 77.6974,
        serviceRadiusKm: 30,
      },
      {
        providerId: coromandel.id,
        categoryId: catMap.get("vehicles")!,
        categorySlug: "vehicles",
        subcategory: "Crane",
        title: "ACE 15XW Mobile Pick & Carry Hydraulic Crane",
        description:
          "15-ton capacity mobile crane for steel girder erection, precast slab lifting, and heavy machinery placement.",
        specifications: "15 Ton Max Lift • 18m Boom Height • Certified Rigger",
        priceRate: 1850,
        priceUnit: "per hour",
        availabilityStatus: "available",
        city: "Chennai",
        area: "Ambattur",
        latitude: 13.1143,
        longitude: 80.1548,
        serviceRadiusKm: 45,
      },

      // Workers
      {
        providerId: kaveri.id,
        categoryId: catMap.get("workers")!,
        categorySlug: "workers",
        subcategory: "Plumber",
        title: "Master Site Plumber (CPVC, UPVC & Sump Piping)",
        description:
          "Licensed plumbing specialist for new residential piping, concealed bathroom fittings, pressure testing, and drainage layouts.",
        specifications: "8+ Yrs Exp • Pressure Test Pump Included • Residential & Commercial",
        priceRate: 1100,
        priceUnit: "per day",
        availabilityStatus: "available",
        city: "Bengaluru",
        area: "Bellandur",
        latitude: 12.9279,
        longitude: 77.6762,
        serviceRadiusKm: 30,
      },
      {
        providerId: kaveri.id,
        categoryId: catMap.get("workers")!,
        categorySlug: "workers",
        subcategory: "Electrician",
        title: "3-Phase Licensed Industrial & Home Electrician",
        description:
          "Complete concealed wiring, DB board installation, earthing, inverter backup setup, and commercial load balancing.",
        specifications: "Class-A Wireman License • Megger & Clamp Meter Equipped",
        priceRate: 1200,
        priceUnit: "per day",
        availabilityStatus: "available",
        city: "Bengaluru",
        area: "Bellandur",
        latitude: 12.9279,
        longitude: 77.6762,
        serviceRadiusKm: 30,
      },
      {
        providerId: kaveri.id,
        categoryId: catMap.get("workers")!,
        categorySlug: "workers",
        subcategory: "Mason",
        title: "Senior Civil Mason Team (Brickwork & Plastering)",
        description:
          "Precision brickwork, AAC block laying, lintel casting, and smooth laser-plumbed wall plastering.",
        specifications: "10+ Yrs Exp • Plumb & Spirit Level Accuracy • Full Tool Kit",
        priceRate: 1050,
        priceUnit: "per day",
        availabilityStatus: "available",
        city: "Bengaluru",
        area: "HSR Layout",
        latitude: 12.9121,
        longitude: 77.6446,
        serviceRadiusKm: 25,
      },
      {
        providerId: kaveri.id,
        categoryId: catMap.get("workers")!,
        categorySlug: "workers",
        subcategory: "Painter",
        title: "Interior & Exterior Texture Painter",
        description:
          "Putty, primer, weatherproof exterior emulsion, and waterproofing coatings for villas and apartments.",
        specifications: "7+ Yrs Exp • Asian Paints Certified • Roller & Spray Finish",
        priceRate: 950,
        priceUnit: "per day",
        availabilityStatus: "available",
        city: "Bengaluru",
        area: "Bellandur",
        latitude: 12.931,
        longitude: 77.681,
        serviceRadiusKm: 25,
      },
      {
        providerId: kaveri.id,
        categoryId: catMap.get("workers")!,
        categorySlug: "workers",
        subcategory: "Carpenter",
        title: "Shuttering & Architectural Woodwork Carpenter",
        description:
          "Experienced in formwork shuttering, door frames, modular kitchen carcasses, and custom timber roofing.",
        specifications: "9+ Yrs Exp • Door & Formwork Specialist • Power Tools Ready",
        priceRate: 1150,
        priceUnit: "per day",
        availabilityStatus: "available",
        city: "Bengaluru",
        area: "Koramangala",
        latitude: 12.9352,
        longitude: 77.6245,
        serviceRadiusKm: 25,
      },

      // Tools & Equipment
      {
        providerId: apex.id,
        categoryId: catMap.get("tools")!,
        categorySlug: "tools",
        subcategory: "Drilling Machine",
        title: "Bosch GBH 2-26 Heavy Rotary Hammer Drill Set",
        description:
          "SDS-plus rotary hammer drill with concrete core bits (6mm–24mm) for anchor bolting and masonry chiseling.",
        specifications: "800W Motor • 2.7J Impact Energy • SDS-Plus Bit Case",
        priceRate: 450,
        priceUnit: "per day",
        availabilityStatus: "available",
        city: "Bengaluru",
        area: "Electronic City",
        latitude: 12.8452,
        longitude: 77.6602,
        serviceRadiusKm: 35,
      },
      {
        providerId: apex.id,
        categoryId: catMap.get("tools")!,
        categorySlug: "tools",
        subcategory: "Wood-Cutting Machine",
        title: "Makita 7-Inch Circular Wood-Cutting Saw",
        description:
          "High-torque circular saw with tungsten carbide blade for clean bevel and rip cuts in plywood and structural timber.",
        specifications: "1800W • 185mm Blade • 65mm Max Cut Depth",
        priceRate: 500,
        priceUnit: "per day",
        availabilityStatus: "available",
        city: "Bengaluru",
        area: "Electronic City",
        latitude: 12.8452,
        longitude: 77.6602,
        serviceRadiusKm: 35,
      },
      {
        providerId: apex.id,
        categoryId: catMap.get("tools")!,
        categorySlug: "tools",
        subcategory: "Screwdriver Kit",
        title: "DeWalt 18V Cordless Impact Screwdriver & Bit Kit",
        description:
          "Brushless cordless impact driver with 2x 4.0Ah lithium batteries, rapid charger, and 40-piece magnetic bit set.",
        specifications: "18V Brushless • 205 Nm Torque • Dual Battery Pack",
        priceRate: 380,
        priceUnit: "per day",
        availabilityStatus: "available",
        city: "Bengaluru",
        area: "Electronic City",
        latitude: 12.8452,
        longitude: 77.6602,
        serviceRadiusKm: 35,
      },
      {
        providerId: apex.id,
        categoryId: catMap.get("tools")!,
        categorySlug: "tools",
        subcategory: "Welding Machine",
        title: "ESAB Arc 250i Inverter Welding Machine + Helmet",
        description:
          "Portable single/two-phase IGBT inverter arc welder for gate fabrication, truss welding, and rebar joints.",
        specifications: "250A Output • 60% Duty Cycle • Auto-Darkening Helmet",
        priceRate: 650,
        priceUnit: "per day",
        availabilityStatus: "available",
        city: "Bengaluru",
        area: "Bommanahalli",
        latitude: 12.903,
        longitude: 77.6249,
        serviceRadiusKm: 35,
      },
      {
        providerId: deccan.id,
        categoryId: catMap.get("vehicles")!,
        categorySlug: "vehicles",
        subcategory: "JCB",
        title: "JCB 3DX Plus Site Excavator",
        description:
          "Well-maintained backhoe loader for foundation work in HITEC City and Gachibowli.",
        specifications: "76 HP • Operator Included",
        priceRate: 1400,
        priceUnit: "per hour",
        availabilityStatus: "available",
        city: "Hyderabad",
        area: "HITEC City",
        latitude: 17.4435,
        longitude: 78.3772,
        serviceRadiusKm: 35,
      },
    ])
    .returning();

  const arjun = userByEmail.get("customer@workmate.in")!;
  const priya = userByEmail.get("priya.customer@workmate.in")!;

  const jcbResource = insertedResources[0];
  const hitachiResource = insertedResources[1];
  const plumberResource = insertedResources[5];
  const drillResource = insertedResources[10];
  const welderResource = insertedResources[13];

  // 5. Seed Bookings
  const insertedBookings = await db
    .insert(bookings)
    .values([
      {
        bookingCode: "WM-2601",
        customerId: arjun.id,
        providerId: raghav.id,
        resourceId: jcbResource.id,
        workLocation: "Plot 42, Whitefield Main Rd, Near ITPL Gate 2",
        workCity: "Bengaluru",
        workLatitude: 12.9698,
        workLongitude: 77.75,
        scheduledDate: "2026-11-22",
        scheduledTime: "08:30",
        durationUnits: 6,
        estimatedTotal: jcbResource.priceRate * 6,
        customerNotes: "Need foundation trenching 5ft deep for compound wall.",
        providerNotes: "Operator Suresh assigned. Reached site on schedule.",
        status: "completed",
      },
      {
        bookingCode: "WM-2602",
        customerId: arjun.id,
        providerId: kaveri.id,
        resourceId: plumberResource.id,
        workLocation: "Villa 14, Varthur Kodi, Whitefield",
        workCity: "Bengaluru",
        workLatitude: 12.952,
        workLongitude: 77.741,
        scheduledDate: "2026-11-28",
        scheduledTime: "09:30",
        durationUnits: 2,
        estimatedTotal: plumberResource.priceRate * 2,
        customerNotes: "Master bathroom concealed CPVC line & pressure test.",
        providerNotes: "Completed pressure testing at 6 bar with zero leaks.",
        status: "completed",
      },
      {
        bookingCode: "WM-2603",
        customerId: arjun.id,
        providerId: apex.id,
        resourceId: drillResource.id,
        workLocation: "Plot 42, Whitefield Main Rd, Near ITPL Gate 2",
        workCity: "Bengaluru",
        workLatitude: 12.9698,
        workLongitude: 77.75,
        scheduledDate: "2026-12-01",
        scheduledTime: "10:00",
        durationUnits: 3,
        estimatedTotal: drillResource.priceRate * 3,
        customerNotes: "Need 12mm and 16mm SDS concrete bits included.",
        providerNotes: "Dispatched kit #4 with full SDS bit tray.",
        status: "completed",
      },
      {
        bookingCode: "WM-2604",
        customerId: arjun.id,
        providerId: raghav.id,
        resourceId: hitachiResource.id,
        workLocation: "Sector 3 Commercial Site, Sarjapur Road",
        workCity: "Bengaluru",
        workLatitude: 12.9102,
        workLongitude: 77.685,
        scheduledDate: "2026-12-04",
        scheduledTime: "07:30",
        durationUnits: 8,
        estimatedTotal: hitachiResource.priceRate * 8,
        customerNotes: "Basement excavation — clear access for 20-ton crawler.",
        providerNotes: "Low-bed trailer confirmed for 7:00 AM dispatch.",
        status: "accepted",
      },
      {
        bookingCode: "WM-2605",
        customerId: priya.id,
        providerId: apex.id,
        resourceId: welderResource.id,
        workLocation: "18 OMR Road, Sholinganallur",
        workCity: "Bengaluru",
        workLatitude: 12.901,
        workLongitude: 80.2279,
        scheduledDate: "2026-12-05",
        scheduledTime: "11:00",
        durationUnits: 2,
        estimatedTotal: welderResource.priceRate * 2,
        customerNotes: "Gate truss fabrication welding.",
        status: "pending",
      },
    ])
    .returning();

  // 6. Seed Reviews
  await db.insert(reviews).values([
    {
      bookingId: insertedBookings[0].id,
      customerId: arjun.id,
      providerId: raghav.id,
      resourceId: jcbResource.id,
      rating: 5,
      comment:
        "Machine arrived 10 minutes early. Operator finished the entire 90ft perimeter trench cleanly before sunset.",
      isVisible: true,
    },
    {
      bookingId: insertedBookings[1].id,
      customerId: arjun.id,
      providerId: kaveri.id,
      resourceId: plumberResource.id,
      rating: 5,
      comment:
        "Very neat CPVC layout and did a proper pressure gauge test before closing the chase.",
      isVisible: true,
    },
    {
      bookingId: insertedBookings[2].id,
      customerId: arjun.id,
      providerId: apex.id,
      resourceId: drillResource.id,
      rating: 4,
      comment:
        "Bosch drill worked great, though one 16mm bit was slightly worn. Replacement was sent quickly.",
      isVisible: true,
    },
  ]);

  // 7. Seed Complaints
  await db.insert(complaints).values([
    {
      complaintCode: "CMP-401",
      customerId: arjun.id,
      bookingId: insertedBookings[2].id,
      providerId: apex.id,
      category: "Equipment Condition",
      subject: "16mm concrete drill bit arrived dull",
      description:
        "The rotary hammer machine itself was in good condition, but the 16mm masonry bit in the case was worn down and slowed drilling until a spare was delivered.",
      status: "resolved",
      adminResponse:
        "Verified with Apex Power Tools. Provider replaced the bit tray and issued a 15% rental credit on the order.",
      resolvedById: userByEmail.get("admin@workmate.in")!.id,
    },
    {
      complaintCode: "CMP-402",
      customerId: priya.id,
      bookingId: insertedBookings[4].id,
      providerId: apex.id,
      category: "Delay / No-Show",
      subject: "Need confirmation on delivery slot window",
      description:
        "Requested early morning slot confirmation for welding machine delivery; awaiting provider callback.",
      status: "open",
    },
  ]);
}
