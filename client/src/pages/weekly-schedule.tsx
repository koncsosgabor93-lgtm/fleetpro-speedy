import { useState, useCallback, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronLeft, ChevronRight, Save, Plus, X, CalendarDays } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import type { Truck, WeeklySchedule } from "@shared/schema";

const DAYS = ["Hetfo", "Kedd", "Szerda", "Csutortok", "Pentek", "Szombat", "Vasarnap"];

function getWeekNumber(d: Date): number {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

interface RowEntry {
  rowIndex: number;
  driverName: string;
  destination: string;
  freightPrice: string;
  currency: string;
  notes: string;
  sentNumber: string;
  isVacation: boolean;
  isSick: boolean;
  existingId?: number;
  isNew?: boolean;
  dirty?: boolean;
}

function emptyRow(rowIndex: number): RowEntry {
  return {
    rowIndex,
    driverName: "",
    destination: "",
    freightPrice: "",
    currency: "EUR",
    notes: "",
    sentNumber: "",
    isVacation: false,
    isSick: false,
    isNew: true,
    dirty: false,
  };
}

export default function WeeklySchedulePage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [week, setWeek] = useState(getWeekNumber(now));
  const { toast } = useToast();

  const { data: trucks, isLoading: trucksLoading } = useQuery<Truck[]>({ queryKey: ["/api/trucks"] });
  const { data: schedules, isLoading: schedulesLoading } = useQuery<WeeklySchedule[]>({
    queryKey: [`/api/weekly-schedules?year=${year}&week=${week}`],
  });

  const [localEdits, setLocalEdits] = useState<Record<string, RowEntry[]>>({});
  const [deletedIds, setDeletedIds] = useState<number[]>([]);

  const cellKey = (truckId: number, day: number) => `${truckId}-${day}`;

  const getRows = useCallback((truckId: number, day: number): RowEntry[] => {
    const key = cellKey(truckId, day);
    if (localEdits[key]) return localEdits[key];

    const existing = (schedules || [])
      .filter((s) => s.truckId === truckId && s.dayOfWeek === day)
      .sort((a, b) => (a.rowIndex ?? 0) - (b.rowIndex ?? 0));

    if (existing.length === 0) {
      return [emptyRow(0)];
    }

    return existing.map((s) => ({
      rowIndex: s.rowIndex ?? 0,
      driverName: s.driverName || "",
      destination: s.destination || "",
      freightPrice: s.freightPrice || "",
      currency: s.currency || "EUR",
      notes: s.notes || "",
      sentNumber: s.sentNumber || "",
      isVacation: s.isVacation || false,
      isSick: s.isSick || false,
      existingId: s.id,
      isNew: false,
      dirty: false,
    }));
  }, [schedules, localEdits]);

  const updateRow = (truckId: number, day: number, rowIdx: number, field: keyof RowEntry, value: string | boolean) => {
    const key = cellKey(truckId, day);
    const rows = [...getRows(truckId, day)];
    rows[rowIdx] = { ...rows[rowIdx], [field]: value, dirty: true };
    setLocalEdits((prev) => ({ ...prev, [key]: rows }));
  };

  const addRow = (truckId: number, day: number) => {
    const key = cellKey(truckId, day);
    const rows = [...getRows(truckId, day)];
    rows.push(emptyRow(rows.length));
    setLocalEdits((prev) => ({ ...prev, [key]: rows }));
  };

  const removeRow = (truckId: number, day: number, rowIdx: number) => {
    const key = cellKey(truckId, day);
    const rows = [...getRows(truckId, day)];
    const removed = rows.splice(rowIdx, 1)[0];
    if (removed.existingId) {
      setDeletedIds((prev) => [...prev, removed.existingId!]);
    }
    const renumbered = rows.map((r, i) => ({ ...r, rowIndex: i, dirty: true }));
    if (renumbered.length === 0) renumbered.push(emptyRow(0));
    setLocalEdits((prev) => ({ ...prev, [key]: renumbered }));
  };

  const hasChanges = useMemo(() => {
    if (deletedIds.length > 0) return true;
    return Object.values(localEdits).some((rows) => rows.some((r) => r.dirty || r.isNew));
  }, [localEdits, deletedIds]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const items: any[] = [];
      for (const [key, rows] of Object.entries(localEdits)) {
        const [truckId, dayOfWeek] = key.split("-").map(Number);
        for (const row of rows) {
          if (!row.dirty && !row.isNew) continue;
          if (!row.driverName && !row.destination && !row.notes && !row.freightPrice) continue;
          items.push({
            existingId: row.existingId || undefined,
            year,
            weekNumber: week,
            truckId,
            dayOfWeek,
            rowIndex: row.rowIndex,
            driverName: row.driverName || null,
            destination: row.destination || null,
            freightPrice: row.freightPrice || null,
            currency: row.currency || "EUR",
            notes: row.notes || null,
            sentNumber: row.sentNumber || null,
            isVacation: row.isVacation,
            isSick: row.isSick,
          });
        }
      }
      await apiRequest("POST", "/api/weekly-schedules/batch", { items, deleteIds: deletedIds });
    },
    onSuccess: () => {
      setLocalEdits({});
      setDeletedIds([]);
      queryClient.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("/api/weekly-schedules") });
      queryClient.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("/api/trip-logs") });
      toast({ title: "Mentve", description: "A heti beosztás mentve és szinkronizálva a menetlevelekhez." });
    },
  });

  const prevWeek = () => {
    if (week === 1) { setYear((y) => y - 1); setWeek(52); } else setWeek((w) => w - 1);
    setLocalEdits({});
    setDeletedIds([]);
  };
  const nextWeek = () => {
    if (week >= 52) { setYear((y) => y + 1); setWeek(1); } else setWeek((w) => w + 1);
    setLocalEdits({});
    setDeletedIds([]);
  };

  const activeTrucks = trucks?.filter((t) => t.active) || [];

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-weekly-title">Heti Beosztasok</h1>
          <p className="text-muted-foreground text-sm">Kamionok heti fuvar beosztasa - tobb fuvar is felvihet naponta</p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="icon" variant="outline" onClick={prevWeek} data-testid="button-prev-week">
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-1 px-3 py-1 rounded-md bg-muted text-sm font-medium">
            <CalendarDays className="w-4 h-4" />
            <span>{year}. / {week}. het</span>
          </div>
          <Button size="icon" variant="outline" onClick={nextWeek} data-testid="button-next-week">
            <ChevronRight className="w-4 h-4" />
          </Button>
          {hasChanges && (
            <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} data-testid="button-save-schedule">
              <Save className="w-4 h-4 mr-1" />
              {saveMutation.isPending ? "Mentes..." : "Mentes"}
            </Button>
          )}
        </div>
      </div>

      {trucksLoading || schedulesLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full" />)}
        </div>
      ) : activeTrucks.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            <CalendarDays className="w-10 h-10 mx-auto mb-3 opacity-50" />
            <p>Nincsenek aktiv kamionok.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm" data-testid="table-weekly-schedule">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-muted px-3 py-2 text-left font-semibold border border-border min-w-[110px]">
                  Rendszam
                </th>
                {DAYS.map((day, i) => (
                  <th key={i} className="px-2 py-2 text-center font-semibold border border-border min-w-[180px] bg-muted">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activeTrucks.map((truck) => (
                <tr key={truck.id}>
                  <td className="sticky left-0 z-10 bg-card px-3 py-2 border border-border font-mono font-semibold text-sm align-top">
                    <div>{truck.licensePlate}</div>
                    {truck.trailerPlate && (
                      <div className="text-xs text-muted-foreground">{truck.trailerPlate}</div>
                    )}
                  </td>
                  {DAYS.map((_, dayIdx) => {
                    const rows = getRows(truck.id, dayIdx);
                    const anyDirty = rows.some((r) => r.dirty || (r.isNew && (r.driverName || r.destination)));
                    return (
                      <td
                        key={dayIdx}
                        className={`px-1 py-1 border border-border align-top ${anyDirty ? "bg-primary/5" : "bg-card"}`}
                      >
                        <div className="space-y-1">
                          {rows.map((row, rIdx) => (
                            <div
                              key={rIdx}
                              className={`space-y-0.5 relative group/row ${rIdx > 0 ? "pt-1 border-t border-dashed border-border" : ""} ${row.isVacation ? "bg-amber-50 dark:bg-amber-950/20 rounded" : ""} ${row.isSick ? "bg-red-50 dark:bg-red-950/20 rounded" : ""}`}
                            >
                              {rows.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeRow(truck.id, dayIdx, rIdx)}
                                  className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center text-[8px] opacity-0 group-hover/row:opacity-100 transition-opacity z-10"
                                  data-testid={`button-remove-row-${truck.id}-${dayIdx}-${rIdx}`}
                                >
                                  <X className="w-2.5 h-2.5" />
                                </button>
                              )}
                              <Input
                                placeholder="Sofor"
                                value={row.driverName}
                                onChange={(e) => updateRow(truck.id, dayIdx, rIdx, "driverName", e.target.value)}
                                className="h-6 text-xs px-1 border-0 bg-transparent focus-visible:ring-1"
                                data-testid={`input-driver-${truck.id}-${dayIdx}-${rIdx}`}
                              />
                              <Input
                                placeholder="Cel / Megrendelo"
                                value={row.destination}
                                onChange={(e) => updateRow(truck.id, dayIdx, rIdx, "destination", e.target.value)}
                                className="h-6 text-xs px-1 border-0 bg-transparent focus-visible:ring-1 font-medium"
                                data-testid={`input-dest-${truck.id}-${dayIdx}-${rIdx}`}
                              />
                              <div className="flex gap-0.5">
                                <Input
                                  placeholder="Ar"
                                  value={row.freightPrice}
                                  onChange={(e) => updateRow(truck.id, dayIdx, rIdx, "freightPrice", e.target.value)}
                                  className="h-6 text-xs px-1 border-0 bg-transparent focus-visible:ring-1 w-16"
                                />
                                <Input
                                  placeholder="Megj."
                                  value={row.notes}
                                  onChange={(e) => updateRow(truck.id, dayIdx, rIdx, "notes", e.target.value)}
                                  className="h-6 text-xs px-1 border-0 bg-transparent focus-visible:ring-1 flex-1"
                                />
                              </div>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() => addRow(truck.id, dayIdx)}
                            className="w-full flex items-center justify-center gap-1 py-0.5 text-[10px] text-muted-foreground rounded hover:bg-muted/60 transition-colors"
                            data-testid={`button-add-row-${truck.id}-${dayIdx}`}
                          >
                            <Plus className="w-3 h-3" />
                            <span>Fuvar</span>
                          </button>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="text-xs text-muted-foreground flex items-center gap-1">
        <CalendarDays className="w-3 h-3" />
        <span>A mentes utan a bejegyzesek automatikusan szinkronizalodnak a Menetlevelek oldalra rendszam szerint.</span>
      </div>
    </div>
  );
}
