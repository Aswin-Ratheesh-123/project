import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  doublePrecision,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export type UserRole = "customer" | "provider" | "admin";
export type VerificationStatus = "pending" | "verified" | "rejected";
export type AvailabilityStatus = "available" | "busy" | "unavailable";
export type BookingStatus =
  | "pending"
  | "accepted"
  | "in_progress"
  | "completed"
  | "rejected"
  | "cancelled";
export type ComplaintStatus = "open" | "in_review" | "resolved" | "dismissed";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  phone: text("phone"),
  role: text("role").$type<UserRole>().notNull().default("customer"),
  isActive: boolean("is_active").notNull().default(true),
  city: text("city"),
  address: text("address"),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const providerProfiles = pgTable("provider_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  companyName: text("company_name").notNull(),
  contactName: text("contact_name").notNull(),
  contactPhone: text("contact_phone").notNull(),
  contactEmail: text("contact_email").notNull(),
  address: text("address").notNull(),
  city: text("city").notNull(),
  area: text("area").notNull(),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  bio: text("bio"),
  yearsExperience: integer("years_experience").notNull().default(1),
  verificationStatus: text("verification_status")
    .$type<VerificationStatus>()
    .notNull()
    .default("pending"),
  verificationNotes: text("verification_notes"),
  avgRating: doublePrecision("avg_rating").notNull().default(0),
  totalReviews: integer("total_reviews").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull(),
  subcategories: jsonb("subcategories").$type<string[]>().notNull().default([]),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const resources = pgTable("resources", {
  id: serial("id").primaryKey(),
  providerId: integer("provider_id")
    .notNull()
    .references(() => providerProfiles.id, { onDelete: "cascade" }),
  categoryId: integer("category_id")
    .notNull()
    .references(() => categories.id, { onDelete: "restrict" }),
  categorySlug: text("category_slug").notNull(),
  subcategory: text("subcategory").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  specifications: text("specifications"),
  priceRate: integer("price_rate").notNull(),
  priceUnit: text("price_unit").notNull().default("per day"),
  availabilityStatus: text("availability_status")
    .$type<AvailabilityStatus>()
    .notNull()
    .default("available"),
  city: text("city").notNull(),
  area: text("area").notNull(),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  serviceRadiusKm: integer("service_radius_km").notNull().default(35),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  bookingCode: text("booking_code").notNull().unique(),
  customerId: integer("customer_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  providerId: integer("provider_id")
    .notNull()
    .references(() => providerProfiles.id, { onDelete: "cascade" }),
  resourceId: integer("resource_id")
    .notNull()
    .references(() => resources.id, { onDelete: "cascade" }),
  workLocation: text("work_location").notNull(),
  workCity: text("work_city").notNull(),
  workLatitude: doublePrecision("work_latitude"),
  workLongitude: doublePrecision("work_longitude"),
  scheduledDate: text("scheduled_date").notNull(),
  scheduledTime: text("scheduled_time").notNull(),
  durationUnits: integer("duration_units").notNull().default(1),
  estimatedTotal: integer("estimated_total").notNull(),
  customerNotes: text("customer_notes"),
  providerNotes: text("provider_notes"),
  status: text("status").$type<BookingStatus>().notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  bookingId: integer("booking_id")
    .notNull()
    .unique()
    .references(() => bookings.id, { onDelete: "cascade" }),
  customerId: integer("customer_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  providerId: integer("provider_id")
    .notNull()
    .references(() => providerProfiles.id, { onDelete: "cascade" }),
  resourceId: integer("resource_id")
    .notNull()
    .references(() => resources.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull(),
  isVisible: boolean("is_visible").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const complaints = pgTable("complaints", {
  id: serial("id").primaryKey(),
  complaintCode: text("complaint_code").notNull().unique(),
  customerId: integer("customer_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  bookingId: integer("booking_id").references(() => bookings.id, {
    onDelete: "set null",
  }),
  providerId: integer("provider_id").references(() => providerProfiles.id, {
    onDelete: "set null",
  }),
  category: text("category").notNull(),
  subject: text("subject").notNull(),
  description: text("description").notNull(),
  status: text("status").$type<ComplaintStatus>().notNull().default("open"),
  adminResponse: text("admin_response"),
  resolvedById: integer("resolved_by_id").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ one, many }) => ({
  providerProfile: one(providerProfiles, {
    fields: [users.id],
    references: [providerProfiles.userId],
  }),
  bookings: many(bookings),
  reviews: many(reviews),
  complaints: many(complaints),
}));

export const providerProfilesRelations = relations(
  providerProfiles,
  ({ one, many }) => ({
    user: one(users, {
      fields: [providerProfiles.userId],
      references: [users.id],
    }),
    resources: many(resources),
    bookings: many(bookings),
    reviews: many(reviews),
    complaints: many(complaints),
  })
);

export const categoriesRelations = relations(categories, ({ many }) => ({
  resources: many(resources),
}));

export const resourcesRelations = relations(resources, ({ one, many }) => ({
  provider: one(providerProfiles, {
    fields: [resources.providerId],
    references: [providerProfiles.id],
  }),
  category: one(categories, {
    fields: [resources.categoryId],
    references: [categories.id],
  }),
  bookings: many(bookings),
  reviews: many(reviews),
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
  customer: one(users, {
    fields: [bookings.customerId],
    references: [users.id],
  }),
  provider: one(providerProfiles, {
    fields: [bookings.providerId],
    references: [providerProfiles.id],
  }),
  resource: one(resources, {
    fields: [bookings.resourceId],
    references: [resources.id],
  }),
  review: one(reviews, {
    fields: [bookings.id],
    references: [reviews.bookingId],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  booking: one(bookings, {
    fields: [reviews.bookingId],
    references: [bookings.id],
  }),
  customer: one(users, {
    fields: [reviews.customerId],
    references: [users.id],
  }),
  provider: one(providerProfiles, {
    fields: [reviews.providerId],
    references: [providerProfiles.id],
  }),
  resource: one(resources, {
    fields: [reviews.resourceId],
    references: [resources.id],
  }),
}));

export const complaintsRelations = relations(complaints, ({ one }) => ({
  customer: one(users, {
    fields: [complaints.customerId],
    references: [users.id],
  }),
  booking: one(bookings, {
    fields: [complaints.bookingId],
    references: [bookings.id],
  }),
  provider: one(providerProfiles, {
    fields: [complaints.providerId],
    references: [providerProfiles.id],
  }),
}));
