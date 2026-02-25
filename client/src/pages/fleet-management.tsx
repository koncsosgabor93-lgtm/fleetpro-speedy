import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Trash2, Truck, Users, Pencil, Wallet } from "lucide-react";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { Truck as TruckType, Driver } from "@shared/schema";

export default function FleetManagementPage() {
  const { toast } = useToast();
  const [truckDialogOpen, setTruckDialogOpen] = useState(false);
  const [driverDialogOpen, setDriverDialogOpen] = useState(false);
  const [editingTruck, setEditingTruck] = useState<TruckType | null>(null);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [truckForm, setTruckForm] = useState({ licensePlate: "", trailerPlate: "", ownWeight: "", totalWeight: "", lPer100km: "" });
  const [driverForm, setDriverForm] = useState({ name: "", employeeId: "" });

  const { data: trucks, isLoading: trucksLoading } = useQuery<TruckType[]>({ queryKey: ["/api/trucks"] });
  const { data: drivers, isLoading: driversLoading } = useQuery<Driver[]>({ queryKey: ["/api/drivers"] });

  const openTruckDialog = (truck?: TruckType) => {
    if (truck) {
      setEditingTruck(truck);
      setTruckForm({
        licensePlate: truck.licensePlate,
        trailerPlate: truck.trailerPlate || "",
        ownWeight: truck.ownWeight ? String(truck.ownWeight) : "",
        totalWeight: truck.totalWeight ? String(truck.totalWeight) : "",
        lPer100km: truck.lPer100km || "",
      });
    } else {
      setEditingTruck(null);
      setTruckForm({ licensePlate: "", trailerPlate: "", ownWeight: "", totalWeight: "", lPer100km: "" });
    }
    setTruckDialogOpen(true);
  };

  const openDriverDialog = (driver?: Driver) => {
    if (driver) {
      setEditingDriver(driver);
      setDriverForm({ name: driver.name, employeeId: driver.employeeId || "" });
    } else {
      setEditingDriver(null);
      setDriverForm({ name: "", employeeId: "" });
    }
    setDriverDialogOpen(true);
  };

  const saveTruckMutation = useMutation({
    mutationFn: async () => {
      const body = {
        licensePlate: truckForm.licensePlate,
        trailerPlate: truckForm.trailerPlate || null,
        ownWeight: truckForm.ownWeight ? Number(truckForm.ownWeight) : null,
        totalWeight: truckForm.totalWeight ? Number(truckForm.totalWeight) : null,
        lPer100km: truckForm.lPer100km || null,
      };
      if (editingTruck) {
        await apiRequest("PATCH", `/api/trucks/${editingTruck.id}`, body);
      } else {
        await apiRequest("POST", "/api/trucks", body);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trucks"] });
      setTruckDialogOpen(false);
      setEditingTruck(null);
      setTruckForm({ licensePlate: "", trailerPlate: "", ownWeight: "", totalWeight: "", lPer100km: "" });
      toast({ title: editingTruck ? "Kamion modositva" : "Kamion hozzaadva" });
    },
    onError: (error: Error) => {
      const msg = error.message?.includes("unique") ? "Ez a rendszam mar letezik!" : "Hiba tortent a mentes soran";
      toast({ title: msg, variant: "destructive" });
    },
  });

  const saveDriverMutation = useMutation({
    mutationFn: async () => {
      const body = { name: driverForm.name, employeeId: driverForm.employeeId || null };
      if (editingDriver) {
        await apiRequest("PATCH", `/api/drivers/${editingDriver.id}`, body);
      } else {
        await apiRequest("POST", "/api/drivers", body);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drivers"] });
      setDriverDialogOpen(false);
      setEditingDriver(null);
      setDriverForm({ name: "", employeeId: "" });
      toast({ title: editingDriver ? "Sofor modositva" : "Sofor hozzaadva" });
    },
    onError: (error: Error) => {
      toast({ title: "Hiba tortent a mentes soran", variant: "destructive" });
    },
  });

  const toggleTruckMutation = useMutation({
    mutationFn: async ({ id, active }: { id: number; active: boolean }) => {
      await apiRequest("PATCH", `/api/trucks/${id}`, { active });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/trucks"] }),
  });

  const toggleDriverMutation = useMutation({
    mutationFn: async ({ id, active }: { id: number; active: boolean }) => {
      await apiRequest("PATCH", `/api/drivers/${id}`, { active });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/drivers"] }),
  });

  const deleteTruckMutation = useMutation({
    mutationFn: async (id: number) => { await apiRequest("DELETE", `/api/trucks/${id}`); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/trucks"] }); toast({ title: "Torolve" }); },
  });

  const deleteDriverMutation = useMutation({
    mutationFn: async (id: number) => { await apiRequest("DELETE", `/api/drivers/${id}`); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/drivers"] }); toast({ title: "Torolve" }); },
  });

  return (
    <div className="p-4 space-y-4 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-fleet-title">Kamionok es Soforok</h1>
        <p className="text-muted-foreground text-sm">Jarmuvek es soforok kezelese</p>
      </div>

      <Tabs defaultValue="trucks">
        <TabsList>
          <TabsTrigger value="trucks" data-testid="tab-trucks"><Truck className="w-4 h-4 mr-1" /> Kamionok</TabsTrigger>
          <TabsTrigger value="drivers" data-testid="tab-drivers"><Users className="w-4 h-4 mr-1" /> Soforok</TabsTrigger>
        </TabsList>

        <TabsContent value="trucks" className="space-y-3 mt-4">
          <div className="flex justify-end">
            <Button onClick={() => openTruckDialog()} data-testid="button-add-truck"><Plus className="w-4 h-4 mr-1" /> Uj kamion</Button>
          </div>

          <Dialog open={truckDialogOpen} onOpenChange={(open) => {
              setTruckDialogOpen(open);
              if (!open) { setEditingTruck(null); setTruckForm({ licensePlate: "", trailerPlate: "", ownWeight: "", totalWeight: "", lPer100km: "" }); }
            }}>
            <DialogContent>
              <DialogHeader><DialogTitle>{editingTruck ? "Kamion szerkesztese" : "Uj kamion hozzaadasa"}</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div><Label>Rendszam</Label><Input value={truckForm.licensePlate} onChange={e => setTruckForm({...truckForm, licensePlate: e.target.value})} data-testid="input-truck-plate" /></div>
                <div><Label>Potkocsi rendszam</Label><Input value={truckForm.trailerPlate} onChange={e => setTruckForm({...truckForm, trailerPlate: e.target.value})} /></div>
                <div className="grid grid-cols-3 gap-3">
                  <div><Label>Sajat tomeg (kg)</Label><Input type="number" value={truckForm.ownWeight} onChange={e => setTruckForm({...truckForm, ownWeight: e.target.value})} /></div>
                  <div><Label>Ossz tomeg (kg)</Label><Input type="number" value={truckForm.totalWeight} onChange={e => setTruckForm({...truckForm, totalWeight: e.target.value})} /></div>
                  <div><Label>L/100km</Label><Input value={truckForm.lPer100km} onChange={e => setTruckForm({...truckForm, lPer100km: e.target.value})} /></div>
                </div>
              </div>
              <Button onClick={() => saveTruckMutation.mutate()} disabled={saveTruckMutation.isPending || !truckForm.licensePlate} className="mt-2" data-testid="button-save-truck">
                {saveTruckMutation.isPending ? "Mentes..." : "Mentes"}
              </Button>
            </DialogContent>
          </Dialog>

          {trucksLoading ? (
            <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full" />)}</div>
          ) : (
            <div className="space-y-2">
              {trucks?.map((truck) => (
                <Card key={truck.id} data-testid={`card-fleet-truck-${truck.id}`}>
                  <CardContent className="p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${truck.active ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                      <div>
                        <div className="font-mono font-bold">{truck.licensePlate}</div>
                        <div className="text-xs text-muted-foreground flex items-center gap-2 flex-wrap">
                          {truck.trailerPlate && <span>Potkocsi: {truck.trailerPlate}</span>}
                          {truck.ownWeight && <span>{truck.ownWeight} kg</span>}
                          {truck.lPer100km && <span>{truck.lPer100km} L/100km</span>}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="icon" variant="ghost" onClick={() => openTruckDialog(truck)} data-testid={`button-edit-truck-${truck.id}`}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Switch checked={truck.active} onCheckedChange={(c) => toggleTruckMutation.mutate({ id: truck.id, active: c })} />
                      <Button size="icon" variant="ghost" onClick={() => deleteTruckMutation.mutate(truck.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="drivers" className="space-y-3 mt-4">
          <div className="flex justify-end">
            <Button onClick={() => openDriverDialog()} data-testid="button-add-driver"><Plus className="w-4 h-4 mr-1" /> Uj sofor</Button>
          </div>

          <Dialog open={driverDialogOpen} onOpenChange={(open) => {
              setDriverDialogOpen(open);
              if (!open) { setEditingDriver(null); setDriverForm({ name: "", employeeId: "" }); }
            }}>
            <DialogContent>
              <DialogHeader><DialogTitle>{editingDriver ? "Sofor szerkesztese" : "Uj sofor hozzaadasa"}</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div><Label>Nev</Label><Input value={driverForm.name} onChange={e => setDriverForm({...driverForm, name: e.target.value})} data-testid="input-driver-name" /></div>
                <div><Label>Alkalmazotti szam</Label><Input value={driverForm.employeeId} onChange={e => setDriverForm({...driverForm, employeeId: e.target.value})} /></div>
              </div>
              <Button onClick={() => saveDriverMutation.mutate()} disabled={saveDriverMutation.isPending || !driverForm.name} className="mt-2" data-testid="button-save-driver">
                {saveDriverMutation.isPending ? "Mentes..." : "Mentes"}
              </Button>
            </DialogContent>
          </Dialog>

          {driversLoading ? (
            <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : (
            <div className="space-y-2">
              {drivers?.map((driver) => (
                <Card key={driver.id} data-testid={`card-fleet-driver-${driver.id}`}>
                  <CardContent className="p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-2.5 h-2.5 rounded-full ${driver.active ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                      <div>
                        <div className="font-semibold">{driver.name}</div>
                        {driver.employeeId && <div className="text-xs text-muted-foreground">ID: {driver.employeeId}</div>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link href={`/drivers/${driver.id}`}>
                        <Button size="icon" variant="ghost" title="Fizetes összesito" data-testid={`button-driver-wages-${driver.id}`}>
                          <Wallet className="w-4 h-4" />
                        </Button>
                      </Link>
                      <Button size="icon" variant="ghost" onClick={() => openDriverDialog(driver)} data-testid={`button-edit-driver-${driver.id}`}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Switch checked={driver.active} onCheckedChange={(c) => toggleDriverMutation.mutate({ id: driver.id, active: c })} />
                      <Button size="icon" variant="ghost" onClick={() => deleteDriverMutation.mutate(driver.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
