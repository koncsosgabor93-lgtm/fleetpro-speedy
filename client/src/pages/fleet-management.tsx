import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Trash2, Truck, Users, Edit } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { Truck as TruckType, Driver } from "@shared/schema";

export default function FleetManagementPage() {
  const { toast } = useToast();
  const [addTruckOpen, setAddTruckOpen] = useState(false);
  const [addDriverOpen, setAddDriverOpen] = useState(false);
  const [newTruck, setNewTruck] = useState({ licensePlate: "", trailerPlate: "", ownWeight: "", totalWeight: "", lPer100km: "" });
  const [newDriver, setNewDriver] = useState({ name: "", employeeId: "" });

  const { data: trucks, isLoading: trucksLoading } = useQuery<TruckType[]>({ queryKey: ["/api/trucks"] });
  const { data: drivers, isLoading: driversLoading } = useQuery<Driver[]>({ queryKey: ["/api/drivers"] });

  const addTruckMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/trucks", {
        licensePlate: newTruck.licensePlate,
        trailerPlate: newTruck.trailerPlate || null,
        ownWeight: newTruck.ownWeight ? Number(newTruck.ownWeight) : null,
        totalWeight: newTruck.totalWeight ? Number(newTruck.totalWeight) : null,
        lPer100km: newTruck.lPer100km || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trucks"] });
      setAddTruckOpen(false);
      setNewTruck({ licensePlate: "", trailerPlate: "", ownWeight: "", totalWeight: "", lPer100km: "" });
      toast({ title: "Kamion hozzaadva" });
    },
  });

  const addDriverMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/drivers", { name: newDriver.name, employeeId: newDriver.employeeId || null });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drivers"] });
      setAddDriverOpen(false);
      setNewDriver({ name: "", employeeId: "" });
      toast({ title: "Sofor hozzaadva" });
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
            <Dialog open={addTruckOpen} onOpenChange={setAddTruckOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-truck"><Plus className="w-4 h-4 mr-1" /> Uj kamion</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Uj kamion hozzaadasa</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <div><Label>Rendszam</Label><Input value={newTruck.licensePlate} onChange={e => setNewTruck({...newTruck, licensePlate: e.target.value})} data-testid="input-truck-plate" /></div>
                  <div><Label>Potkocsi rendszam</Label><Input value={newTruck.trailerPlate} onChange={e => setNewTruck({...newTruck, trailerPlate: e.target.value})} /></div>
                  <div className="grid grid-cols-3 gap-3">
                    <div><Label>Sajat tomeg (kg)</Label><Input type="number" value={newTruck.ownWeight} onChange={e => setNewTruck({...newTruck, ownWeight: e.target.value})} /></div>
                    <div><Label>Ossz tomeg (kg)</Label><Input type="number" value={newTruck.totalWeight} onChange={e => setNewTruck({...newTruck, totalWeight: e.target.value})} /></div>
                    <div><Label>L/100km</Label><Input value={newTruck.lPer100km} onChange={e => setNewTruck({...newTruck, lPer100km: e.target.value})} /></div>
                  </div>
                </div>
                <Button onClick={() => addTruckMutation.mutate()} disabled={addTruckMutation.isPending || !newTruck.licensePlate} className="mt-2" data-testid="button-save-truck">Mentes</Button>
              </DialogContent>
            </Dialog>
          </div>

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
            <Dialog open={addDriverOpen} onOpenChange={setAddDriverOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-driver"><Plus className="w-4 h-4 mr-1" /> Uj sofor</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Uj sofor hozzaadasa</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <div><Label>Nev</Label><Input value={newDriver.name} onChange={e => setNewDriver({...newDriver, name: e.target.value})} data-testid="input-driver-name" /></div>
                  <div><Label>Alkalmazotti szam</Label><Input value={newDriver.employeeId} onChange={e => setNewDriver({...newDriver, employeeId: e.target.value})} /></div>
                </div>
                <Button onClick={() => addDriverMutation.mutate()} disabled={addDriverMutation.isPending || !newDriver.name} className="mt-2" data-testid="button-save-driver">Mentes</Button>
              </DialogContent>
            </Dialog>
          </div>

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
