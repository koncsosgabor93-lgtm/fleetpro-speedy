import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, FileText, ChevronLeft, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import type { Truck, TripLog } from "@shared/schema";

const MONTHS = ["Januar", "Februar", "Marcius", "Aprilis", "Majus", "Junius", "Julius", "Augusztus", "Szeptember", "Oktober", "November", "December"];

export default function TripLogsPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [selectedTruckId, setSelectedTruckId] = useState<string>("");
  const [addOpen, setAddOpen] = useState(false);
  const [newLog, setNewLog] = useState({
    day: "", tripSheetNumber: "", cmrNumber: "", km: "", location: "",
    freightCharge: "", refuelAmount: "", refuelKm: "", driverName: "",
    washCost: "", otherCost: "", notes: "", roadToll: "",
  });
  const { toast } = useToast();

  const { data: trucks } = useQuery<Truck[]>({ queryKey: ["/api/trucks"] });
  const truckId = selectedTruckId ? Number(selectedTruckId) : (trucks?.[0]?.id || 0);

  const { data: logs, isLoading } = useQuery<TripLog[]>({
    queryKey: [`/api/trip-logs?truckId=${truckId}&year=${year}&month=${month}`],
    enabled: truckId > 0,
  });

  const selectedTruck = trucks?.find(t => t.id === truckId);

  const addMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/trip-logs", {
        truckId,
        year,
        month,
        day: Number(newLog.day),
        tripSheetNumber: newLog.tripSheetNumber || null,
        cmrNumber: newLog.cmrNumber || null,
        km: newLog.km ? Number(newLog.km) : null,
        location: newLog.location || null,
        freightCharge: newLog.freightCharge ? Number(newLog.freightCharge) : null,
        refuelAmount: newLog.refuelAmount ? Number(newLog.refuelAmount) : null,
        refuelKm: newLog.refuelKm ? Number(newLog.refuelKm) : null,
        driverName: newLog.driverName || null,
        washCost: newLog.washCost ? Number(newLog.washCost) : null,
        otherCost: newLog.otherCost ? Number(newLog.otherCost) : null,
        notes: newLog.notes || null,
        roadToll: newLog.roadToll ? Number(newLog.roadToll) : null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ predicate: (query) => String(query.queryKey[0]).startsWith("/api/trip-logs") });
      setAddOpen(false);
      setNewLog({ day: "", tripSheetNumber: "", cmrNumber: "", km: "", location: "", freightCharge: "", refuelAmount: "", refuelKm: "", driverName: "", washCost: "", otherCost: "", notes: "", roadToll: "" });
      toast({ title: "Hozzaadva", description: "Menetlevel sikeresen rogzitve." });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/trip-logs/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ predicate: (query) => String(query.queryKey[0]).startsWith("/api/trip-logs") });
      toast({ title: "Torolve" });
    },
  });

  const totalKm = logs?.reduce((sum, l) => sum + (l.km || 0), 0) || 0;
  const totalFreight = logs?.reduce((sum, l) => sum + (l.freightCharge || 0), 0) || 0;
  const totalRefuel = logs?.reduce((sum, l) => sum + (l.refuelAmount || 0), 0) || 0;
  const totalOther = logs?.reduce((sum, l) => sum + (l.otherCost || 0), 0) || 0;
  const totalWash = logs?.reduce((sum, l) => sum + (l.washCost || 0), 0) || 0;
  const totalToll = logs?.reduce((sum, l) => sum + (l.roadToll || 0), 0) || 0;

  const prevMonth = () => {
    if (month === 1) { setYear(y => y - 1); setMonth(12); }
    else setMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (month === 12) { setYear(y => y + 1); setMonth(1); }
    else setMonth(m => m + 1);
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-triplog-title">Menetlevelek</h1>
          <p className="text-muted-foreground text-sm">Havi koltseg es menetlevel nyilvantartas</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={String(truckId)} onValueChange={(v) => setSelectedTruckId(v)}>
            <SelectTrigger className="w-[160px]" data-testid="select-truck">
              <SelectValue placeholder="Kamion valasztas" />
            </SelectTrigger>
            <SelectContent>
              {trucks?.map(t => (
                <SelectItem key={t.id} value={String(t.id)}>{t.licensePlate}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-1">
            <Button size="icon" variant="outline" onClick={prevMonth} data-testid="button-prev-month">
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <div className="px-3 py-1 rounded-md bg-muted text-sm font-medium min-w-[140px] text-center">
              {year}. {MONTHS[month - 1]}
            </div>
            <Button size="icon" variant="outline" onClick={nextMonth} data-testid="button-next-month">
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-triplog" disabled={!truckId}>
                <Plus className="w-4 h-4 mr-1" /> Uj bejegyzes
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Uj menetlevel bejegyzes</DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Nap</Label><Input data-testid="input-day" type="number" value={newLog.day} onChange={e => setNewLog({...newLog, day: e.target.value})} /></div>
                <div><Label>Menetlevel sz.</Label><Input value={newLog.tripSheetNumber} onChange={e => setNewLog({...newLog, tripSheetNumber: e.target.value})} /></div>
                <div><Label>CMR sz.</Label><Input value={newLog.cmrNumber} onChange={e => setNewLog({...newLog, cmrNumber: e.target.value})} /></div>
                <div><Label>KM</Label><Input type="number" value={newLog.km} onChange={e => setNewLog({...newLog, km: e.target.value})} /></div>
                <div><Label>Helyseg</Label><Input value={newLog.location} onChange={e => setNewLog({...newLog, location: e.target.value})} /></div>
                <div><Label>Fuvardij (Ft)</Label><Input type="number" value={newLog.freightCharge} onChange={e => setNewLog({...newLog, freightCharge: e.target.value})} /></div>
                <div><Label>Tankolas (L)</Label><Input type="number" value={newLog.refuelAmount} onChange={e => setNewLog({...newLog, refuelAmount: e.target.value})} /></div>
                <div><Label>Tank. km</Label><Input type="number" value={newLog.refuelKm} onChange={e => setNewLog({...newLog, refuelKm: e.target.value})} /></div>
                <div><Label>Sofor</Label><Input value={newLog.driverName} onChange={e => setNewLog({...newLog, driverName: e.target.value})} /></div>
                <div><Label>Mosas (Ft)</Label><Input type="number" value={newLog.washCost} onChange={e => setNewLog({...newLog, washCost: e.target.value})} /></div>
                <div><Label>Egyeb (Ft)</Label><Input type="number" value={newLog.otherCost} onChange={e => setNewLog({...newLog, otherCost: e.target.value})} /></div>
                <div><Label>Utdij (Ft)</Label><Input type="number" value={newLog.roadToll} onChange={e => setNewLog({...newLog, roadToll: e.target.value})} /></div>
                <div className="col-span-2"><Label>Megjegyzes</Label><Input value={newLog.notes} onChange={e => setNewLog({...newLog, notes: e.target.value})} /></div>
              </div>
              <Button onClick={() => addMutation.mutate()} disabled={addMutation.isPending || !newLog.day} data-testid="button-save-triplog" className="mt-2">
                Mentes
              </Button>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {selectedTruck && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: "Ossz. KM", value: totalKm.toLocaleString("hu-HU") },
            { label: "Fuvardij", value: `${totalFreight.toLocaleString("hu-HU")} Ft` },
            { label: "Tankolas", value: `${totalRefuel.toLocaleString("hu-HU")} L` },
            { label: "Mosas", value: `${totalWash.toLocaleString("hu-HU")} Ft` },
            { label: "Egyeb", value: `${totalOther.toLocaleString("hu-HU")} Ft` },
            { label: "Utdij", value: `${totalToll.toLocaleString("hu-HU")} Ft` },
          ].map((s, i) => (
            <Card key={i}>
              <CardContent className="p-3">
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="text-lg font-bold" data-testid={`text-total-${i}`}>{s.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-12 w-full" />)}</div>
      ) : !truckId ? (
        <Card><CardContent className="p-8 text-center text-muted-foreground">
          <FileText className="w-10 h-10 mx-auto mb-3 opacity-50" />
          <p>Valasszon kamion a menetlevelek megtekintegesehez</p>
        </CardContent></Card>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm" data-testid="table-trip-logs">
            <thead>
              <tr className="bg-muted">
                {["Nap", "ML sz.", "CMR", "KM", "Helyseg", "Fuvardij", "Tank.", "Tank.km", "Sofor", "Mosas", "Egyeb", "Utdij", "Megj.", ""].map((h, i) => (
                  <th key={i} className="px-2 py-2 text-left font-semibold border border-border whitespace-nowrap text-xs">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {logs && logs.length > 0 ? logs.sort((a, b) => a.day - b.day).map((log) => (
                <tr key={log.id} className="group" data-testid={`row-triplog-${log.id}`}>
                  <td className="px-2 py-1.5 border border-border font-medium">{log.day}</td>
                  <td className="px-2 py-1.5 border border-border">{log.tripSheetNumber}</td>
                  <td className="px-2 py-1.5 border border-border">{log.cmrNumber}</td>
                  <td className="px-2 py-1.5 border border-border text-right">{log.km?.toLocaleString("hu-HU")}</td>
                  <td className="px-2 py-1.5 border border-border">{log.location}</td>
                  <td className="px-2 py-1.5 border border-border text-right">{log.freightCharge?.toLocaleString("hu-HU")}</td>
                  <td className="px-2 py-1.5 border border-border text-right">{log.refuelAmount}</td>
                  <td className="px-2 py-1.5 border border-border text-right">{log.refuelKm?.toLocaleString("hu-HU")}</td>
                  <td className="px-2 py-1.5 border border-border">{log.driverName}</td>
                  <td className="px-2 py-1.5 border border-border text-right">{log.washCost}</td>
                  <td className="px-2 py-1.5 border border-border text-right">{log.otherCost}</td>
                  <td className="px-2 py-1.5 border border-border text-right">{log.roadToll}</td>
                  <td className="px-2 py-1.5 border border-border text-xs text-muted-foreground">{log.notes}</td>
                  <td className="px-1 py-1.5 border border-border">
                    <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(log.id)} data-testid={`button-delete-log-${log.id}`}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={14} className="px-4 py-8 text-center text-muted-foreground border border-border">
                    Nincs bejegyzes ebben a honapban
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
