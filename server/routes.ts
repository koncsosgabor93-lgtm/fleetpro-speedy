import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, requireAuth, hashPassword } from "./auth";
import {
  insertTruckSchema, insertDriverSchema, insertWeeklyScheduleSchema,
  insertTripLogSchema, insertPartsInventorySchema, insertNavInvoiceSchema,
  insertNavInvoiceItemSchema,
} from "@shared/schema";

function getDateFromWeek(year: number, week: number, dayOfWeek: number): Date {
  const jan4 = new Date(year, 0, 4);
  const jan4Day = jan4.getDay() || 7;
  const mondayOfWeek1 = new Date(jan4);
  mondayOfWeek1.setDate(jan4.getDate() - jan4Day + 1);
  const target = new Date(mondayOfWeek1);
  target.setDate(mondayOfWeek1.getDate() + (week - 1) * 7 + dayOfWeek);
  return target;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  setupAuth(app);

  app.get("/api/trucks", requireAuth, async (_req, res) => {
    const trucks = await storage.getTrucks();
    res.json(trucks);
  });
  app.post("/api/trucks", requireAuth, async (req, res) => {
    const data = insertTruckSchema.parse(req.body);
    const truck = await storage.createTruck(data);
    const user = req.user as any;
    await storage.createActivityLog({ userId: user.id, username: user.username, action: "Kamion hozzaadva", entityType: "truck", entityId: String(truck.id), details: truck.licensePlate });
    res.json(truck);
  });
  app.patch("/api/trucks/:id", requireAuth, async (req, res) => {
    const truck = await storage.updateTruck(Number(req.params.id), req.body);
    if (!truck) return res.status(404).json({ message: "Nem talalhato" });
    const user = req.user as any;
    await storage.createActivityLog({ userId: user.id, username: user.username, action: "Kamion modositva", entityType: "truck", entityId: String(truck.id), details: truck.licensePlate });
    res.json(truck);
  });
  app.delete("/api/trucks/:id", requireAuth, async (req, res) => {
    await storage.deleteTruck(Number(req.params.id));
    const user = req.user as any;
    await storage.createActivityLog({ userId: user.id, username: user.username, action: "Kamion torolve", entityType: "truck", entityId: req.params.id });
    res.json({ success: true });
  });

  app.post("/api/trucks/reorder", requireAuth, async (req, res) => {
    const { order } = req.body as { order: number[] };
    if (!Array.isArray(order)) return res.status(400).json({ message: "order array required" });
    for (let i = 0; i < order.length; i++) {
      await storage.updateTruck(order[i], { sortOrder: i });
    }
    res.json({ success: true });
  });

  app.get("/api/drivers", requireAuth, async (_req, res) => {
    const drivers = await storage.getDrivers();
    res.json(drivers);
  });
  app.post("/api/drivers", requireAuth, async (req, res) => {
    const data = insertDriverSchema.parse(req.body);
    const driver = await storage.createDriver(data);
    const user = req.user as any;
    await storage.createActivityLog({ userId: user.id, username: user.username, action: "Sofor hozzaadva", entityType: "driver", entityId: String(driver.id), details: driver.name });
    res.json(driver);
  });
  app.patch("/api/drivers/:id", requireAuth, async (req, res) => {
    const driver = await storage.updateDriver(Number(req.params.id), req.body);
    if (!driver) return res.status(404).json({ message: "Nem talalhato" });
    res.json(driver);
  });
  app.delete("/api/drivers/:id", requireAuth, async (req, res) => {
    await storage.deleteDriver(Number(req.params.id));
    res.json({ success: true });
  });

  app.get("/api/drivers/:id/wages", requireAuth, async (req, res) => {
    const driverId = Number(req.params.id);
    const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();
    const month = req.query.month ? Number(req.query.month) : (new Date().getMonth() + 1);
    const wages = await storage.getDriverWages(driverId, year, month);
    res.json(wages);
  });

  app.get("/api/weekly-schedules", requireAuth, async (req, res) => {
    const year = Number(req.query.year);
    const week = Number(req.query.week);
    if (!year || !week) return res.status(400).json({ message: "Ev es het szukseges" });
    const schedules = await storage.getWeeklySchedules(year, week);
    res.json(schedules);
  });
  app.post("/api/weekly-schedules", requireAuth, async (req, res) => {
    const data = insertWeeklyScheduleSchema.parse(req.body);
    const schedule = await storage.upsertWeeklySchedule(data);
    const user = req.user as any;
    await storage.createActivityLog({ userId: user.id, username: user.username, action: "Heti beosztás módosítva", entityType: "schedule", entityId: String(schedule.id) });
    res.json(schedule);
  });
  app.post("/api/weekly-schedules/batch", requireAuth, async (req, res) => {
    const items = req.body.items as any[];
    const deleteIds = req.body.deleteIds as number[] | undefined;
    const results = [];

    if (deleteIds && deleteIds.length > 0) {
      for (const id of deleteIds) {
        await storage.deleteWeeklySchedule(id);
      }
    }

    for (const item of items) {
      const data = insertWeeklyScheduleSchema.parse(item);
      if (item.existingId) {
        const updated = await storage.updateWeeklySchedule(item.existingId, data);
        if (updated) results.push(updated);
      } else {
        results.push(await storage.upsertWeeklySchedule(data));
      }
    }

    const user = req.user as any;
    await storage.createActivityLog({ userId: user.id, username: user.username, action: "Heti beosztás módosítva (batch)", entityType: "schedule", details: `${items.length} bejegyzes` });

    const trucks = await storage.getTrucks();
    for (const schedule of results) {
      if (!schedule.destination && !schedule.driverName) continue;
      const truck = trucks.find(t => t.id === schedule.truckId);
      if (!truck) continue;

      const dateOfEntry = getDateFromWeek(schedule.year, schedule.weekNumber, schedule.dayOfWeek);
      const month = dateOfEntry.getMonth() + 1;
      const day = dateOfEntry.getDate();

      await storage.syncTripLogFromSchedule(schedule.id, {
        truckId: schedule.truckId,
        year: schedule.year,
        month,
        day,
        location: schedule.destination || null,
        driverName: schedule.driverName || null,
        freightCharge: schedule.freightPrice ? Math.round(Number(schedule.freightPrice)) : null,
        notes: schedule.notes || null,
      });
    }

    res.json(results);
  });

  app.patch("/api/weekly-schedules/:id", requireAuth, async (req, res) => {
    const updated = await storage.updateWeeklySchedule(Number(req.params.id), req.body);
    if (!updated) return res.status(404).json({ message: "Nem talalhato" });
    res.json(updated);
  });

  app.delete("/api/weekly-schedules/:id", requireAuth, async (req, res) => {
    await storage.deleteWeeklySchedule(Number(req.params.id));
    res.json({ success: true });
  });

  app.get("/api/trip-logs", requireAuth, async (req, res) => {
    const truckId = Number(req.query.truckId);
    const year = Number(req.query.year);
    const month = Number(req.query.month);
    if (!truckId || !year || !month) return res.status(400).json({ message: "truckId, year es month szukseges" });
    const logs = await storage.getTripLogs(truckId, year, month);
    res.json(logs);
  });
  app.post("/api/trip-logs", requireAuth, async (req, res) => {
    const data = insertTripLogSchema.parse(req.body);
    const log = await storage.upsertTripLog(data);
    const user = req.user as any;
    await storage.createActivityLog({ userId: user.id, username: user.username, action: "Menetlevel rogzitve", entityType: "triplog", entityId: String(log.id) });
    res.json(log);
  });
  app.patch("/api/trip-logs/:id", requireAuth, async (req, res) => {
    const log = await storage.updateTripLog(Number(req.params.id), req.body);
    if (!log) return res.status(404).json({ message: "Nem talalhato" });
    res.json(log);
  });
  app.delete("/api/trip-logs/:id", requireAuth, async (req, res) => {
    await storage.deleteTripLog(Number(req.params.id));
    res.json({ success: true });
  });

  app.get("/api/parts", requireAuth, async (req, res) => {
    const truckId = Number(req.query.truckId);
    if (!truckId) return res.status(400).json({ message: "truckId szukseges" });
    const parts = await storage.getPartsInventory(truckId);
    res.json(parts);
  });
  app.post("/api/parts", requireAuth, async (req, res) => {
    const data = insertPartsInventorySchema.parse(req.body);
    const part = await storage.createPartEntry(data);
    const user = req.user as any;
    await storage.createActivityLog({ userId: user.id, username: user.username, action: "Alkatresz hozzaadva", entityType: "parts", entityId: String(part.id), details: part.partName });
    res.json(part);
  });
  app.patch("/api/parts/:id", requireAuth, async (req, res) => {
    const part = await storage.updatePartEntry(Number(req.params.id), req.body);
    if (!part) return res.status(404).json({ message: "Nem talalhato" });
    res.json(part);
  });
  app.delete("/api/parts/:id", requireAuth, async (req, res) => {
    await storage.deletePartEntry(Number(req.params.id));
    res.json({ success: true });
  });

  app.get("/api/activity-logs", requireAuth, async (req, res) => {
    const limit = Number(req.query.limit) || 100;
    const logs = await storage.getActivityLogs(limit);
    res.json(logs);
  });

  app.get("/api/nav-invoices", requireAuth, async (_req, res) => {
    const invoices = await storage.getNavInvoices();
    res.json(invoices);
  });
  app.get("/api/nav-invoices/:id", requireAuth, async (req, res) => {
    const invoice = await storage.getNavInvoice(Number(req.params.id));
    if (!invoice) return res.status(404).json({ message: "Nem talalhato" });
    const items = await storage.getNavInvoiceItems(invoice.id);
    res.json({ ...invoice, items });
  });
  app.post("/api/nav-invoices", requireAuth, async (req, res) => {
    const data = insertNavInvoiceSchema.parse(req.body);
    const user = req.user as any;
    data.uploadedBy = user.id;
    const invoice = await storage.createNavInvoice(data);
    await storage.createActivityLog({ userId: user.id, username: user.username, action: "Szamla feltoltve", entityType: "invoice", entityId: String(invoice.id), details: invoice.invoiceNumber });
    res.json(invoice);
  });
  app.delete("/api/nav-invoices/:id", requireAuth, async (req, res) => {
    await storage.deleteNavInvoice(Number(req.params.id));
    res.json({ success: true });
  });

  app.post("/api/nav-invoice-items", requireAuth, async (req, res) => {
    const data = insertNavInvoiceItemSchema.parse(req.body);
    const item = await storage.createNavInvoiceItem(data);
    res.json(item);
  });
  app.patch("/api/nav-invoice-items/:id", requireAuth, async (req, res) => {
    const item = await storage.updateNavInvoiceItem(Number(req.params.id), req.body);
    if (!item) return res.status(404).json({ message: "Nem talalhato" });
    res.json(item);
  });
  app.delete("/api/nav-invoice-items/:id", requireAuth, async (req, res) => {
    await storage.deleteNavInvoiceItem(Number(req.params.id));
    res.json({ success: true });
  });

  app.get("/api/users", requireAuth, async (req, res) => {
    const user = req.user as any;
    if (user.role !== "admin") return res.status(403).json({ message: "Nincs jogosultsag" });
    const allUsers = await storage.getUsers();
    res.json(allUsers.map(({ password, ...u }) => u));
  });
  app.post("/api/users", requireAuth, async (req, res) => {
    const user = req.user as any;
    if (user.role !== "admin") return res.status(403).json({ message: "Nincs jogosultsag" });
    const { username, password, displayName, role } = req.body;
    const hashed = await hashPassword(password);
    const created = await storage.createUser({ username, password: hashed, displayName, role: role || "dispatcher", active: true });
    await storage.createActivityLog({ userId: user.id, username: user.username, action: "Felhasznalo letrehozva", entityType: "user", entityId: String(created.id), details: created.username });
    const { password: _, ...safeUser } = created;
    res.json(safeUser);
  });
  app.patch("/api/users/:id", requireAuth, async (req, res) => {
    const user = req.user as any;
    if (user.role !== "admin") return res.status(403).json({ message: "Nincs jogosultsag" });
    const data = { ...req.body };
    if (data.password) {
      data.password = await hashPassword(data.password);
    }
    const updated = await storage.updateUser(Number(req.params.id), data);
    if (!updated) return res.status(404).json({ message: "Nem talalhato" });
    const { password: _, ...safeUser } = updated;
    res.json(safeUser);
  });

  return httpServer;
}
