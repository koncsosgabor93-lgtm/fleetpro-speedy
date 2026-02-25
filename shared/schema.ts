import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, numeric, serial, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  displayName: text("display_name").notNull(),
  role: text("role").notNull().default("dispatcher"),
  active: boolean("active").notNull().default(true),
});

export const trucks = pgTable("trucks", {
  id: serial("id").primaryKey(),
  licensePlate: text("license_plate").notNull().unique(),
  trailerPlate: text("trailer_plate"),
  ownWeight: integer("own_weight"),
  totalWeight: integer("total_weight"),
  fuelMultiplier: numeric("fuel_multiplier"),
  performanceMultiplier: numeric("performance_multiplier"),
  lPer100km: numeric("l_per_100km"),
  weeklyNotes: text("weekly_notes"),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
});

export const drivers = pgTable("drivers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  employeeId: text("employee_id"),
  washPrice: integer("wash_price").notNull().default(6000),
  active: boolean("active").notNull().default(true),
});

export const weeklySchedules = pgTable("weekly_schedules", {
  id: serial("id").primaryKey(),
  year: integer("year").notNull(),
  weekNumber: integer("week_number").notNull(),
  truckId: integer("truck_id").notNull(),
  dayOfWeek: integer("day_of_week").notNull(),
  rowIndex: integer("row_index").notNull().default(0),
  driverName: text("driver_name"),
  destination: text("destination"),
  freightPrice: numeric("freight_price"),
  currency: text("currency").default("EUR"),
  notes: text("notes"),
  sentNumber: text("sent_number"),
  cellColor: text("cell_color"),
  driverWage: integer("driver_wage"),
  washCount: integer("wash_count"),
  isVacation: boolean("is_vacation").default(false),
  isSick: boolean("is_sick").default(false),
});

export const tripLogs = pgTable("trip_logs", {
  id: serial("id").primaryKey(),
  truckId: integer("truck_id").notNull(),
  year: integer("year").notNull(),
  month: integer("month").notNull(),
  day: integer("day").notNull(),
  scheduleId: integer("schedule_id"),
  tripSheetNumber: text("trip_sheet_number"),
  cmrNumber: text("cmr_number"),
  km: integer("km"),
  location: text("location"),
  freightCharge: integer("freight_charge"),
  refuelAmount: integer("refuel_amount"),
  refuelKm: integer("refuel_km"),
  driverName: text("driver_name"),
  washCost: integer("wash_cost"),
  otherCost: integer("other_cost"),
  norm: numeric("norm"),
  savings: numeric("savings"),
  wage: integer("wage"),
  notes: text("notes"),
  roadToll: integer("road_toll"),
});

export const partsInventory = pgTable("parts_inventory", {
  id: serial("id").primaryKey(),
  truckId: integer("truck_id").notNull(),
  partName: text("part_name").notNull(),
  kmReading: integer("km_reading"),
  warranty: text("warranty"),
  usageDesc: text("usage_desc"),
  netPrice: integer("net_price"),
  dateAdded: date("date_added").defaultNow(),
});

export const activityLogs = pgTable("activity_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  username: text("username").notNull(),
  action: text("action").notNull(),
  entityType: text("entity_type"),
  entityId: text("entity_id"),
  details: text("details"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const navInvoices = pgTable("nav_invoices", {
  id: serial("id").primaryKey(),
  invoiceNumber: text("invoice_number").notNull(),
  supplierName: text("supplier_name"),
  invoiceDate: date("invoice_date"),
  totalNet: integer("total_net"),
  totalGross: integer("total_gross"),
  uploadedBy: integer("uploaded_by"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const navInvoiceItems = pgTable("nav_invoice_items", {
  id: serial("id").primaryKey(),
  invoiceId: integer("invoice_id").notNull(),
  itemName: text("item_name").notNull(),
  quantity: numeric("quantity"),
  unitPrice: integer("unit_price"),
  netAmount: integer("net_amount"),
  vatAmount: integer("vat_amount"),
  truckLicensePlate: text("truck_license_plate"),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertTruckSchema = createInsertSchema(trucks).omit({ id: true });
export const insertDriverSchema = createInsertSchema(drivers).omit({ id: true });
export const insertWeeklyScheduleSchema = createInsertSchema(weeklySchedules).omit({ id: true });
export const insertTripLogSchema = createInsertSchema(tripLogs).omit({ id: true });
export const insertPartsInventorySchema = createInsertSchema(partsInventory).omit({ id: true });
export const insertActivityLogSchema = createInsertSchema(activityLogs).omit({ id: true, createdAt: true });
export const insertNavInvoiceSchema = createInsertSchema(navInvoices).omit({ id: true, createdAt: true });
export const insertNavInvoiceItemSchema = createInsertSchema(navInvoiceItems).omit({ id: true });

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertTruck = z.infer<typeof insertTruckSchema>;
export type Truck = typeof trucks.$inferSelect;
export type InsertDriver = z.infer<typeof insertDriverSchema>;
export type Driver = typeof drivers.$inferSelect;
export type InsertWeeklySchedule = z.infer<typeof insertWeeklyScheduleSchema>;
export type WeeklySchedule = typeof weeklySchedules.$inferSelect;
export type InsertTripLog = z.infer<typeof insertTripLogSchema>;
export type TripLog = typeof tripLogs.$inferSelect;
export type InsertPartsInventory = z.infer<typeof insertPartsInventorySchema>;
export type PartsInventory = typeof partsInventory.$inferSelect;
export type InsertActivityLog = z.infer<typeof insertActivityLogSchema>;
export type ActivityLog = typeof activityLogs.$inferSelect;
export type InsertNavInvoice = z.infer<typeof insertNavInvoiceSchema>;
export type NavInvoice = typeof navInvoices.$inferSelect;
export type InsertNavInvoiceItem = z.infer<typeof insertNavInvoiceItemSchema>;
export type NavInvoiceItem = typeof navInvoiceItems.$inferSelect;
