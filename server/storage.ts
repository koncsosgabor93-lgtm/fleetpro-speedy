import { db } from "./db";
import { eq, and, desc, sql } from "drizzle-orm";
import {
  users, trucks, drivers, weeklySchedules, tripLogs, partsInventory,
  activityLogs, navInvoices, navInvoiceItems,
  type InsertUser, type User, type InsertTruck, type Truck,
  type InsertDriver, type Driver, type InsertWeeklySchedule, type WeeklySchedule,
  type InsertTripLog, type TripLog, type InsertPartsInventory, type PartsInventory,
  type InsertActivityLog, type ActivityLog,
  type InsertNavInvoice, type NavInvoice, type InsertNavInvoiceItem, type NavInvoiceItem,
} from "@shared/schema";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getUsers(): Promise<User[]>;
  updateUser(id: number, data: Partial<InsertUser>): Promise<User | undefined>;

  getTrucks(): Promise<Truck[]>;
  getTruck(id: number): Promise<Truck | undefined>;
  createTruck(truck: InsertTruck): Promise<Truck>;
  updateTruck(id: number, data: Partial<InsertTruck>): Promise<Truck | undefined>;
  deleteTruck(id: number): Promise<void>;

  getDrivers(): Promise<Driver[]>;
  getDriver(id: number): Promise<Driver | undefined>;
  createDriver(driver: InsertDriver): Promise<Driver>;
  updateDriver(id: number, data: Partial<InsertDriver>): Promise<Driver | undefined>;
  deleteDriver(id: number): Promise<void>;

  getWeeklySchedules(year: number, weekNumber: number): Promise<WeeklySchedule[]>;
  upsertWeeklySchedule(schedule: InsertWeeklySchedule): Promise<WeeklySchedule>;
  updateWeeklySchedule(id: number, data: Partial<InsertWeeklySchedule>): Promise<WeeklySchedule | undefined>;
  deleteWeeklySchedule(id: number): Promise<void>;

  getTripLogs(truckId: number, year: number, month: number): Promise<TripLog[]>;
  upsertTripLog(log: InsertTripLog): Promise<TripLog>;
  syncTripLogFromSchedule(scheduleId: number, log: InsertTripLog): Promise<TripLog>;
  updateTripLog(id: number, data: Partial<InsertTripLog>): Promise<TripLog | undefined>;
  deleteTripLog(id: number): Promise<void>;

  getPartsInventory(truckId: number): Promise<PartsInventory[]>;
  createPartEntry(entry: InsertPartsInventory): Promise<PartsInventory>;
  updatePartEntry(id: number, data: Partial<InsertPartsInventory>): Promise<PartsInventory | undefined>;
  deletePartEntry(id: number): Promise<void>;

  getActivityLogs(limit?: number): Promise<ActivityLog[]>;
  createActivityLog(log: InsertActivityLog): Promise<ActivityLog>;

  getDriverWages(driverId: number, year: number, month: number): Promise<any[]>;

  getNavInvoices(): Promise<NavInvoice[]>;
  getNavInvoice(id: number): Promise<NavInvoice | undefined>;
  createNavInvoice(invoice: InsertNavInvoice): Promise<NavInvoice>;
  deleteNavInvoice(id: number): Promise<void>;

  getNavInvoiceItems(invoiceId: number): Promise<NavInvoiceItem[]>;
  createNavInvoiceItem(item: InsertNavInvoiceItem): Promise<NavInvoiceItem>;
  updateNavInvoiceItem(id: number, data: Partial<InsertNavInvoiceItem>): Promise<NavInvoiceItem | undefined>;
  deleteNavInvoiceItem(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number) {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }
  async getUserByUsername(username: string) {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }
  async createUser(user: InsertUser) {
    const [created] = await db.insert(users).values(user).returning();
    return created;
  }
  async getUsers() {
    return db.select().from(users);
  }
  async updateUser(id: number, data: Partial<InsertUser>) {
    const [updated] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return updated;
  }

  async getTrucks() {
    return db.select().from(trucks);
  }
  async getTruck(id: number) {
    const [truck] = await db.select().from(trucks).where(eq(trucks.id, id));
    return truck;
  }
  async createTruck(truck: InsertTruck) {
    const [created] = await db.insert(trucks).values(truck).returning();
    return created;
  }
  async updateTruck(id: number, data: Partial<InsertTruck>) {
    const [updated] = await db.update(trucks).set(data).where(eq(trucks.id, id)).returning();
    return updated;
  }
  async deleteTruck(id: number) {
    await db.delete(trucks).where(eq(trucks.id, id));
  }

  async getDrivers() {
    return db.select().from(drivers);
  }
  async getDriver(id: number) {
    const [driver] = await db.select().from(drivers).where(eq(drivers.id, id));
    return driver;
  }
  async createDriver(driver: InsertDriver) {
    const [created] = await db.insert(drivers).values(driver).returning();
    return created;
  }
  async updateDriver(id: number, data: Partial<InsertDriver>) {
    const [updated] = await db.update(drivers).set(data).where(eq(drivers.id, id)).returning();
    return updated;
  }
  async deleteDriver(id: number) {
    await db.delete(drivers).where(eq(drivers.id, id));
  }

  async getWeeklySchedules(year: number, weekNumber: number) {
    return db.select().from(weeklySchedules)
      .where(and(eq(weeklySchedules.year, year), eq(weeklySchedules.weekNumber, weekNumber)));
  }
  async upsertWeeklySchedule(schedule: InsertWeeklySchedule) {
    const [created] = await db.insert(weeklySchedules).values(schedule).returning();
    return created;
  }
  async updateWeeklySchedule(id: number, data: Partial<InsertWeeklySchedule>) {
    const [updated] = await db.update(weeklySchedules).set(data).where(eq(weeklySchedules.id, id)).returning();
    return updated;
  }
  async deleteWeeklySchedule(id: number) {
    await db.delete(tripLogs).where(eq(tripLogs.scheduleId, id));
    await db.delete(weeklySchedules).where(eq(weeklySchedules.id, id));
  }

  async getTripLogs(truckId: number, year: number, month: number) {
    return db.select().from(tripLogs)
      .where(and(eq(tripLogs.truckId, truckId), eq(tripLogs.year, year), eq(tripLogs.month, month)));
  }
  async upsertTripLog(log: InsertTripLog) {
    const [created] = await db.insert(tripLogs).values(log).returning();
    return created;
  }
  async syncTripLogFromSchedule(scheduleId: number, log: InsertTripLog) {
    const existing = await db.select().from(tripLogs).where(eq(tripLogs.scheduleId, scheduleId)).limit(1);
    if (existing.length > 0) {
      const [updated] = await db.update(tripLogs).set({
        location: log.location,
        driverName: log.driverName,
        freightCharge: log.freightCharge,
        notes: log.notes,
        day: log.day,
        month: log.month,
        year: log.year,
        truckId: log.truckId,
      }).where(eq(tripLogs.id, existing[0].id)).returning();
      return updated;
    }
    const [created] = await db.insert(tripLogs).values({ ...log, scheduleId }).returning();
    return created;
  }
  async updateTripLog(id: number, data: Partial<InsertTripLog>) {
    const [updated] = await db.update(tripLogs).set(data).where(eq(tripLogs.id, id)).returning();
    return updated;
  }
  async deleteTripLog(id: number) {
    await db.delete(tripLogs).where(eq(tripLogs.id, id));
  }

  async getPartsInventory(truckId: number) {
    return db.select().from(partsInventory).where(eq(partsInventory.truckId, truckId));
  }
  async createPartEntry(entry: InsertPartsInventory) {
    const [created] = await db.insert(partsInventory).values(entry).returning();
    return created;
  }
  async updatePartEntry(id: number, data: Partial<InsertPartsInventory>) {
    const [updated] = await db.update(partsInventory).set(data).where(eq(partsInventory.id, id)).returning();
    return updated;
  }
  async deletePartEntry(id: number) {
    await db.delete(partsInventory).where(eq(partsInventory.id, id));
  }

  async getActivityLogs(limit = 100) {
    return db.select().from(activityLogs).orderBy(desc(activityLogs.createdAt)).limit(limit);
  }
  async createActivityLog(log: InsertActivityLog) {
    const [created] = await db.insert(activityLogs).values(log).returning();
    return created;
  }

  async getDriverWages(driverId: number, year: number, month: number) {
    const driver = await this.getDriver(driverId);
    if (!driver) return [];
    const driverName = driver.name;

    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);
    function getISOWeek(d: Date) {
      const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
      date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
      const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
      return Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
    }
    const startWeek = getISOWeek(firstDay);
    const endWeek = getISOWeek(lastDay);

    const results = await db.select().from(weeklySchedules)
      .where(and(
        eq(weeklySchedules.year, year),
        eq(weeklySchedules.driverName, driverName),
      ));

    return results.filter(s => {
      const w = s.weekNumber;
      if (startWeek <= endWeek) return w >= startWeek && w <= endWeek;
      return w >= startWeek || w <= endWeek;
    });
  }

  async getNavInvoices() {
    return db.select().from(navInvoices).orderBy(desc(navInvoices.createdAt));
  }
  async getNavInvoice(id: number) {
    const [invoice] = await db.select().from(navInvoices).where(eq(navInvoices.id, id));
    return invoice;
  }
  async createNavInvoice(invoice: InsertNavInvoice) {
    const [created] = await db.insert(navInvoices).values(invoice).returning();
    return created;
  }
  async deleteNavInvoice(id: number) {
    await db.delete(navInvoiceItems).where(eq(navInvoiceItems.invoiceId, id));
    await db.delete(navInvoices).where(eq(navInvoices.id, id));
  }

  async getNavInvoiceItems(invoiceId: number) {
    return db.select().from(navInvoiceItems).where(eq(navInvoiceItems.invoiceId, invoiceId));
  }
  async createNavInvoiceItem(item: InsertNavInvoiceItem) {
    const [created] = await db.insert(navInvoiceItems).values(item).returning();
    return created;
  }
  async updateNavInvoiceItem(id: number, data: Partial<InsertNavInvoiceItem>) {
    const [updated] = await db.update(navInvoiceItems).set(data).where(eq(navInvoiceItems.id, id)).returning();
    return updated;
  }
  async deleteNavInvoiceItem(id: number) {
    await db.delete(navInvoiceItems).where(eq(navInvoiceItems.id, id));
  }
}

export const storage = new DatabaseStorage();
