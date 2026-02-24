import { useState, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, ChevronRight, Save, Plus, Trash2, CalendarDays } from "lucide-react";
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

interface CellData {
  driverName: string;
  destination: string;
  freightPrice: string;
  currency: string;
  notes: string;
  sentNumber: string;
  isVacation: boolean;
  isSick: boolean;
  existingId?: number;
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

  const [editedCells, setEditedCells] = useState<Record<string, CellData>>({});
  const [selectedTruck, setSelectedTruck] = useState<number | null>(null);

  const getCellKey = (truckId: number, day: number) => `${truckId}-${day}`;

  const getCellData = useCallback((truckId: number, day: number): CellData => {
    const key = getCellKey(truckId, day);
    if (editedCells[key]) return editedCells[key];

    const existing = schedules?.find(
      (s) => s.truckId === truckId && s.dayOfWeek === day
    );

    return {
      driverName: existing?.driverName || "",
      destination: existing?.destination || "",
      freightPrice: existing?.freightPrice || "",
      currency: existing?.currency || "EUR",
      notes: existing?.notes || "",
      sentNumber: existing?.sentNumber || "",
      isVacation: existing?.isVacation || false,
      isSick: existing?.isSick || false,
      existingId: existing?.id,
    };
  }, [schedules, editedCells]);

  const updateCell = (truckId: number, day: number, field: keyof CellData, value: string | boolean) => {
    const key = getCellKey(truckId, day);
    const current = getCellData(truckId, day);
    setEditedCells(prev => ({
      ...prev,
      [key]: { ...current, [field]: value },
    }));
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const items: any[] = [];
      for (const [key, data] of Object.entries(editedCells)) {
        const [truckId, dayOfWeek] = key.split("-").map(Number);
        if (data.driverName || data.destination || data.notes) {
          items.push({
            year,
            weekNumber: week,
            truckId,
            dayOfWeek,
            driverName: data.driverName || null,
            destination: data.destination || null,
            freightPrice: data.freightPrice || null,
            currency: data.currency || "EUR",
            notes: data.notes || null,
            sentNumber: data.sentNumber || null,
            isVacation: data.isVacation,
            isSick: data.isSick,
          });
        }
      }
      if (items.length > 0) {
        await apiRequest("POST", "/api/weekly-schedules/batch", { items });
      }
    },
    onSuccess: () => {
      setEditedCells({});
      queryClient.invalidateQueries({ predicate: (query) => String(query.queryKey[0]).startsWith("/api/weekly-schedules") });
      toast({ title: "Mentve", description: "A heti beosztás sikeresen mentve." });
    },
  });

  const prevWeek = () => {
    if (week === 1) { setYear(y => y - 1); setWeek(52); }
    else setWeek(w => w - 1);
    setEditedCells({});
  };

  const nextWeek = () => {
    if (week >= 52) { setYear(y => y + 1); setWeek(1); }
    else setWeek(w => w + 1);
    setEditedCells({});
  };

  const activeTrucks = trucks?.filter(t => t.active) || [];
  const hasChanges = Object.keys(editedCells).length > 0;

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-weekly-title">Heti Beosztasok</h1>
          <p className="text-muted-foreground text-sm">Kamionok heti fuvar beosztasa</p>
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
              Mentes
            </Button>
          )}
        </div>
      </div>

      {trucksLoading || schedulesLoading ? (
        <div className="space-y-2">
          {[1,2,3].map(i => <Skeleton key={i} className="h-20 w-full" />)}
        </div>
      ) : activeTrucks.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            <CalendarDays className="w-10 h-10 mx-auto mb-3 opacity-50" />
            <p>Nincsenek aktiv kamionok. Adjon hozza kamionokat a Kamionok oldalon.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm" data-testid="table-weekly-schedule">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-muted px-3 py-2 text-left font-semibold border border-border min-w-[120px]">
                  Rendszam
                </th>
                {DAYS.map((day, i) => (
                  <th key={i} className="px-2 py-2 text-center font-semibold border border-border min-w-[160px] bg-muted">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activeTrucks.map((truck) => (
                <tr key={truck.id} className="group">
                  <td className="sticky left-0 z-10 bg-card px-3 py-2 border border-border font-mono font-semibold text-sm">
                    <div>{truck.licensePlate}</div>
                    {truck.trailerPlate && (
                      <div className="text-xs text-muted-foreground">{truck.trailerPlate}</div>
                    )}
                  </td>
                  {DAYS.map((_, dayIdx) => {
                    const cell = getCellData(truck.id, dayIdx);
                    const key = getCellKey(truck.id, dayIdx);
                    const isEdited = !!editedCells[key];
                    return (
                      <td
                        key={dayIdx}
                        className={`px-1 py-1 border border-border align-top ${isEdited ? 'bg-primary/5' : 'bg-card'} ${cell.isVacation ? 'bg-amber-50 dark:bg-amber-950/20' : ''} ${cell.isSick ? 'bg-red-50 dark:bg-red-950/20' : ''}`}
                      >
                        <div className="space-y-0.5">
                          <Input
                            placeholder="Sofor"
                            value={cell.driverName}
                            onChange={(e) => updateCell(truck.id, dayIdx, "driverName", e.target.value)}
                            className="h-6 text-xs px-1 border-0 bg-transparent focus-visible:ring-1"
                            data-testid={`input-driver-${truck.id}-${dayIdx}`}
                          />
                          <Input
                            placeholder="Cel / Megrendelo"
                            value={cell.destination}
                            onChange={(e) => updateCell(truck.id, dayIdx, "destination", e.target.value)}
                            className="h-6 text-xs px-1 border-0 bg-transparent focus-visible:ring-1 font-medium"
                            data-testid={`input-dest-${truck.id}-${dayIdx}`}
                          />
                          <div className="flex gap-0.5">
                            <Input
                              placeholder="Ar"
                              value={cell.freightPrice}
                              onChange={(e) => updateCell(truck.id, dayIdx, "freightPrice", e.target.value)}
                              className="h-6 text-xs px-1 border-0 bg-transparent focus-visible:ring-1 w-16"
                            />
                            <Input
                              placeholder="Megj."
                              value={cell.notes}
                              onChange={(e) => updateCell(truck.id, dayIdx, "notes", e.target.value)}
                              className="h-6 text-xs px-1 border-0 bg-transparent focus-visible:ring-1 flex-1"
                            />
                          </div>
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
    </div>
  );
}
