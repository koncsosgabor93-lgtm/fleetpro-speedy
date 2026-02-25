import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, FileText, ChevronLeft, ChevronRight, Pencil, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import type { Truck, TripLog } from "@shared/schema";

const MONTHS = ["Januar", "Februar", "Marcius", "Aprilis", "Majus", "Junius", "Julius", "Augusztus", "Szeptember", "Oktober", "November", "December"];

const emptyLog = {
  day: "", tripSheetNumber: "", cmrNumber: "", km: "", location: "",
  freightCharge: "", refuelAmount: "", refuelKm: "", driverName: "",
  washCost: "", otherCost: "", notes: "", roadToll: "",
};

export default function TripLogsPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [selectedTruckId, setSelectedTruckId] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<TripLog | null>(null);
  const [form, setForm] = useState(emptyLog);
  const [sortCol, setSortCol] = useState<string>("day");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const { toast } = useToast();

  const toggleSort = (col: string) => {
    if (sortCol === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(col);
      setSortDir("asc");
    }
  };

  const { data: trucks } = useQuery<Truck[]>({ queryKey: ["/api/trucks"] });
  const truckId = selectedTruckId ? Number(selectedTruckId) : (trucks?.[0]?.id || 0);

  const { data: logs, isLoading } = useQuery<TripLog[]>({
    queryKey: [`/api/trip-logs?truckId=${truckId}&year=${year}&month=${month}`],
    enabled: truckId > 0,
  });

  const selectedTruck = trucks?.find(t => t.id === truckId);

  const openDialog = (log?: TripLog) => {
    if (log) {
      setEditingLog(log);
      setForm({
        day: String(log.day),
        tripSheetNumber: log.tripSheetNumber || "",
        cmrNumber: log.cmrNumber || "",
        km: log.km ? String(log.km) : "",
        location: log.location || "",
        freightCharge: log.freightCharge ? String(log.freightCharge) : "",
        refuelAmount: log.refuelAmount ? String(log.refuelAmount) : "",
        refuelKm: log.refuelKm ? String(log.refuelKm) : "",
        driverName: log.driverName || "",
        washCost: log.washCost ? String(log.washCost) : "",
        otherCost: log.otherCost ? String(log.otherCost) : "",
        notes: log.notes || "",
        roadToll: log.roadToll ? String(log.roadToll) : "",
      });
    } else {
      setEditingLog(null);
      setForm(emptyLog);
    }
    setDialogOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const body = {
        truckId,
        year,
        month,
        day: Number(form.day),
        tripSheetNumber: form.tripSheetNumber || null,
        cmrNumber: form.cmrNumber || null,
        km: form.km ? Number(form.km) : null,
        location: form.location || null,
        freightCharge: form.freightCharge ? Number(form.freightCharge) : null,
        refuelAmount: form.refuelAmount ? Number(form.refuelAmount) : null,
        refuelKm: form.refuelKm ? Number(form.refuelKm) : null,
        driverName: form.driverName || null,
        washCost: form.washCost ? Number(form.washCost) : null,
        otherCost: form.otherCost ? Number(form.otherCost) : null,
        notes: form.notes || null,
        roadToll: form.roadToll ? Number(form.roadToll) : null,
      };
      if (editingLog) {
        await apiRequest("PATCH", `/api/trip-logs/${editingLog.id}`, body);
      } else {
        await apiRequest("POST", "/api/trip-logs", body);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ predicate: (query) => String(query.queryKey[0]).startsWith("/api/trip-logs") });
      setDialogOpen(false);
      toast({ title: editingLog ? "Menetlevel modositva" : "Menetlevel hozzaadva" });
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
          <Button onClick={() => openDialog()} data-testid="button-add-triplog" disabled={!truckId}>
            <Plus className="w-4 h-4 mr-1" /> Uj bejegyzes
          </Button>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingLog ? "Menetlevel szerkesztese" : "Uj menetlevel bejegyzes"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Nap</Label><Input data-testid="input-day" type="number" value={form.day} onChange={e => setForm({...form, day: e.target.value})} /></div>
            <div><Label>Menetlevel sz.</Label><Input value={form.tripSheetNumber} onChange={e => setForm({...form, tripSheetNumber: e.target.value})} /></div>
            <div><Label>CMR sz.</Label><Input value={form.cmrNumber} onChange={e => setForm({...form, cmrNumber: e.target.value})} /></div>
            <div><Label>KM</Label><Input type="number" value={form.km} onChange={e => setForm({...form, km: e.target.value})} /></div>
            <div><Label>Helyseg</Label><Input value={form.location} onChange={e => setForm({...form, location: e.target.value})} /></div>
            <div><Label>Fuvardij (Ft)</Label><Input type="number" value={form.freightCharge} onChange={e => setForm({...form, freightCharge: e.target.value})} /></div>
            <div><Label>Tankolas (L)</Label><Input type="number" value={form.refuelAmount} onChange={e => setForm({...form, refuelAmount: e.target.value})} /></div>
            <div><Label>Tank. km</Label><Input type="number" value={form.refuelKm} onChange={e => setForm({...form, refuelKm: e.target.value})} /></div>
            <div><Label>Sofor</Label><Input value={form.driverName} onChange={e => setForm({...form, driverName: e.target.value})} /></div>
            <div><Label>Mosas (Ft)</Label><Input type="number" value={form.washCost} onChange={e => setForm({...form, washCost: e.target.value})} /></div>
            <div><Label>Egyeb (Ft)</Label><Input type="number" value={form.otherCost} onChange={e => setForm({...form, otherCost: e.target.value})} /></div>
            <div><Label>Utdij (Ft)</Label><Input type="number" value={form.roadToll} onChange={e => setForm({...form, roadToll: e.target.value})} /></div>
            <div className="col-span-2"><Label>Megjegyzes</Label><Input value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} /></div>
          </div>
          <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || !form.day} data-testid="button-save-triplog" className="mt-2">
            {saveMutation.isPending ? "Mentes..." : "Mentes"}
          </Button>
        </DialogContent>
      </Dialog>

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
                {[
                  { label: "Nap", key: "day" },
                  { label: "ML sz.", key: "tripSheetNumber" },
                  { label: "CMR", key: "cmrNumber" },
                  { label: "KM", key: "km" },
                  { label: "Helyseg", key: "location" },
                  { label: "Fuvardij", key: "freightCharge" },
                  { label: "Tank.", key: "refuelAmount" },
                  { label: "Tank.km", key: "refuelKm" },
                  { label: "Sofor", key: "driverName" },
                  { label: "Mosas", key: "washCost" },
                  { label: "Egyeb", key: "otherCost" },
                  { label: "Utdij", key: "roadToll" },
                  { label: "Megj.", key: "notes" },
                  { label: "", key: "" },
                ].map((h, i) => (
                  <th
                    key={i}
                    className={`px-2 py-2 text-left font-semibold border border-border whitespace-nowrap text-xs ${h.key ? "cursor-pointer hover:bg-muted/80 select-none" : ""}`}
                    onClick={() => h.key && toggleSort(h.key)}
                  >
                    <span className="inline-flex items-center gap-1">
                      {h.label}
                      {h.key && sortCol === h.key && (
                        sortDir === "asc" ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                      )}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {logs && logs.length > 0 ? [...logs].sort((a, b) => {
                const valA = (a as any)[sortCol];
                const valB = (b as any)[sortCol];
                if (valA == null && valB == null) return 0;
                if (valA == null) return 1;
                if (valB == null) return -1;
                const cmp = typeof valA === "string" ? valA.localeCompare(valB) : valA - valB;
                return sortDir === "asc" ? cmp : -cmp;
              }).map((log) => (
                <tr key={log.id} className="group hover:bg-muted/30" data-testid={`row-triplog-${log.id}`}>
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
                    <div className="flex items-center gap-0.5">
                      <Button size="icon" variant="ghost" onClick={() => openDialog(log)} data-testid={`button-edit-log-${log.id}`} className="h-7 w-7">
                        <Pencil className="w-3 h-3" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(log.id)} data-testid={`button-delete-log-${log.id}`} className="h-7 w-7">
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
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
