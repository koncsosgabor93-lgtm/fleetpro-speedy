import { storage } from "./storage";
import { hashPassword } from "./auth";
import { db } from "./db";
import { users, trucks, drivers } from "@shared/schema";

export async function seedDatabase() {
  const existingUsers = await storage.getUsers();
  if (existingUsers.length > 0) return;

  const adminPass = await hashPassword("admin123");
  const dispatcherPass = await hashPassword("dispatch123");

  await storage.createUser({ username: "admin", password: adminPass, displayName: "Rendszergazda", role: "admin", active: true });
  await storage.createUser({ username: "diszpecser1", password: dispatcherPass, displayName: "Kovacs Peter", role: "dispatcher", active: true });
  await storage.createUser({ username: "diszpecser2", password: dispatcherPass, displayName: "Nagy Anna", role: "dispatcher", active: true });

  const truckData = [
    { licensePlate: "NRV-663", trailerPlate: "WCG-252", ownWeight: 11500, totalWeight: 26000, lPer100km: "43.6" },
    { licensePlate: "NRV-662", trailerPlate: "WFH-426", ownWeight: 11500, totalWeight: 26000, lPer100km: "44.0" },
    { licensePlate: "MZZ-591", trailerPlate: "WEW-534", ownWeight: 11500, totalWeight: 26000, lPer100km: "43.6" },
    { licensePlate: "WEW-558", trailerPlate: null, ownWeight: 11000, totalWeight: 24000, lPer100km: "42.0" },
    { licensePlate: "AEDN-721", trailerPlate: "L4BH", ownWeight: 12000, totalWeight: 40000, lPer100km: "33.0" },
    { licensePlate: "AEKM-949", trailerPlate: "L4BH", ownWeight: 12000, totalWeight: 40000, lPer100km: "34.0" },
    { licensePlate: "AIFZ-771", trailerPlate: null, ownWeight: 12000, totalWeight: 40000, lPer100km: "35.0" },
  ];

  for (const t of truckData) {
    await storage.createTruck(t);
  }

  const driverData = [
    { name: "Szmolka", employeeId: "902000" },
    { name: "Pasztor Gy.", employeeId: "903000" },
    { name: "Szilagyi", employeeId: "904000" },
    { name: "Potor J.", employeeId: "905000" },
    { name: "Simai I.", employeeId: "877000" },
    { name: "Donka", employeeId: "906000" },
    { name: "Belus", employeeId: "907000" },
  ];

  for (const d of driverData) {
    await storage.createDriver(d);
  }

  console.log("Database seeded successfully");
}
