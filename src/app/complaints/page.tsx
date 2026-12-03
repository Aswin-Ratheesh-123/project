import { db } from "@/db";
import { bookings, complaints } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";
import ComplaintBoxClient from "@/components/ComplaintBoxClient";

export const dynamic = "force-dynamic";

export default async function ComplaintsPage({
  searchParams,
}: PageProps<"/complaints">) {
  const params = await searchParams;
  const preselectedBookingId =
    typeof params.bookingId === "string" ? Number(params.bookingId) : undefined;

  let user: Awaited<ReturnType<typeof getSessionUser>> = null;
  try {
    await ensureSeeded();
    user = await getSessionUser();
  } catch (err) {
    console.error("ComplaintsPage DB error:", err);
  }

  let bookingOptions: {
    id: number;
    bookingCode: string;
    providerId: number;
    resourceTitle: string;
    providerName: string;
  }[] = [];

  let complaintRows: {
    id: number;
    complaintCode: string;
    category: string;
    subject: string;
    description: string;
    status: string;
    adminResponse: string | null;
    createdAt: Date;
    provider: { id: number; companyName: string } | null;
    booking: { id: number; bookingCode: string } | null;
  }[] = [];

  if (user) {
    if (user.role === "customer") {
      const userBookings = await db.query.bookings.findMany({
        where: eq(bookings.customerId, user.id),
        with: {
          resource: { columns: { title: true } },
          provider: { columns: { companyName: true } },
        },
        orderBy: [desc(bookings.createdAt)],
      });
      bookingOptions = userBookings.map((b) => ({
        id: b.id,
        bookingCode: b.bookingCode,
        providerId: b.providerId,
        resourceTitle: b.resource?.title || "Service",
        providerName: b.provider?.companyName || "Provider",
      }));
    }

    complaintRows = await db.query.complaints.findMany({
      where:
        user.role === "admin"
          ? undefined
          : user.role === "provider" && user.providerProfile
          ? eq(complaints.providerId, user.providerProfile.id)
          : eq(complaints.customerId, user.id),
      with: {
        provider: { columns: { id: true, companyName: true } },
        booking: { columns: { id: true, bookingCode: true } },
      },
      orderBy: [desc(complaints.createdAt)],
    });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
          Service Quality &amp; Support
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
          WorkMate Complaint Box
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-2xl">
          Report delays, equipment condition issues, pricing discrepancies, or
          service quality concerns. Every ticket is tracked and reviewed by
          WorkMate administrators.
        </p>
      </div>

      <ComplaintBoxClient
        user={
          user
            ? { id: user.id, name: user.name, role: user.role }
            : null
        }
        bookings={bookingOptions}
        initialComplaints={complaintRows}
        preselectedBookingId={preselectedBookingId}
      />
    </div>
  );
}
