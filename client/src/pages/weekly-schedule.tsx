import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ChevronLeft, ChevronRight, ChevronUp, ChevronDown, Save, Plus, X, CalendarDays, Maximize2, Minimize2, Palette, Eye, EyeOff } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import type { Truck, Driver, WeeklySchedule } from "@shared/schema";

const DAYS = ["Hetfo", "Kedd", "Szerda", "Csutortok", "Pentek", "Szombat", "Vasarnap"];

const CELL_COLORS: { label: string; value: string; bg: string; text: string }[] = [
  { label: "Nincs", value: "", bg: "", text: "" },
  { label: "Zold", value: "green", bg: "bg-emerald-200 dark:bg-emerald-800/60", text: "text-emerald-950 dark:text-emerald-100" },
  { label: "Kek", value: "blue", bg: "bg-blue-200 dark:bg-blue-800/60", text: "text-blue-950 dark:text-blue-100" },
  { label: "Citromsarga", value: "yellow", bg: "bg-yellow-200 dark:bg-yellow-800/60", text: "text-yellow-950 dark:text-yellow-100" },
  { label: "Narancssarga", value: "orange", bg: "bg-orange-200 dark:bg-orange-800/60", text: "text-orange-950 dark:text-orange-100" },
  { label: "Piros", value: "red", bg: "bg-red-200 dark:bg-red-800/60", text: "text-red-950 dark:text-red-100" },
  { label: "Lila", value: "purple", bg: "bg-purple-200 dark:bg-purple-800/60", text: "text-purple-950 dark:text-purple-100" },
  { label: "Szurke", value: "gray", bg: "bg-gray-300 dark:bg-gray-600/70", text: "text-gray-950 dark:text-gray-100" },
];

const DOT_COLORS: Record<string, string> = {
  green: "bg-emerald-500",
  blue: "bg-blue-500",
  yellow: "bg-yellow-400",
  red: "bg-red-500",
  purple: "bg-purple-500",
  orange: "bg-orange-500",
  gray: "bg-gray-500",
};

function getColorClasses(color: string): { bg: string; text: string } {
  const c = CELL_COLORS.find((cc) => cc.value === color);
  return c ? { bg: c.bg, text: c.text } : { bg: "", text: "" };
}

function getWeekNumber(d: Date): number {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

function getMondayOfWeek(year: number, week: number): Date {
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const dayOfWeek = jan4.getUTCDay() || 7;
  const monday = new Date(jan4);
  monday.setUTCDate(jan4.getUTCDate() - dayOfWeek + 1 + (week - 1) * 7);
  return monday;
}

function getWeekDates(year: number, week: number): string[] {
  const monday = getMondayOfWeek(year, week);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setUTCDate(monday.getUTCDate() + i);
    return String(d.getUTCDate()).padStart(2, "0");
  });
}

interface RowEntry {
  rowIndex: number;
  driverName: string;
  destination: string;
  freightPrice: string;
  currency: string;
  notes: string;
  sentNumber: string;
  cellColor: string;
  driverWage: string;
  washCount: string;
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
    cellColor: "",
    driverWage: "",
    washCount: "",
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
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [truckNotes, setTruckNotes] = useState<Record<number, string>>({});
  const [colorPicker, setColorPicker] = useState<string | null>(null);
  const [showWageFields, setShowWageFields] = useState(false);
  const { toast } = useToast();

  const { data: trucks, isLoading: trucksLoading } = useQuery<Truck[]>({ queryKey: ["/api/trucks"] });
  const { data: drivers } = useQuery<Driver[]>({ queryKey: ["/api/drivers"] });
  const activeDrivers = (drivers || []).filter((d) => d.active);
  const { data: schedules, isLoading: schedulesLoading } = useQuery<WeeklySchedule[]>({
    queryKey: [`/api/weekly-schedules?year=${year}&week=${week}`],
  });

  const [localEdits, setLocalEdits] = useState<Record<string, RowEntry[]>>({});
  const [deletedIds, setDeletedIds] = useState<number[]>([]);
  const [infoRow, setInfoRow] = useState<Record<number, string>>({});

  const getInfoText = useCallback((day: number): string => {
    if (infoRow[day] !== undefined) return infoRow[day];
    const existing = (schedules || []).find((s) => s.truckId === 0 && s.dayOfWeek === day);
    return existing?.destination || "";
  }, [schedules, infoRow]);

  const infoRowDirty = useMemo(() => Object.keys(infoRow).length > 0, [infoRow]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isFullscreen) setIsFullscreen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isFullscreen]);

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
      cellColor: (s as any).cellColor || "",
      driverWage: s.driverWage ? String(s.driverWage) : "",
      washCount: s.washCount ? String(s.washCount) : "",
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
    if (infoRowDirty) return true;
    return Object.values(localEdits).some((rows) => rows.some((r) => r.dirty || r.isNew));
  }, [localEdits, deletedIds, infoRowDirty]);

  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    if (hasChanges) {
      autoSaveTimer.current = setTimeout(() => {
        saveMutation.mutate();
      }, 3000);
    }
    return () => { if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current); };
  }, [hasChanges, localEdits, deletedIds, infoRowDirty]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const items: any[] = [];
      for (const [key, rows] of Object.entries(localEdits)) {
        const [truckId, dayOfWeek] = key.split("-").map(Number);
        for (const row of rows) {
          if (!row.dirty && !row.isNew) continue;
          if (!row.driverName && !row.destination && !row.notes && !row.freightPrice && !row.cellColor) continue;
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
            cellColor: row.cellColor || null,
            driverWage: row.driverWage ? Number(row.driverWage) : null,
            washCount: row.washCount ? Number(row.washCount) : null,
            isVacation: row.isVacation,
            isSick: row.isSick,
          });
        }
      }
      for (const [dayStr, text] of Object.entries(infoRow)) {
        const dayOfWeek = Number(dayStr);
        const existing = (schedules || []).find((s) => s.truckId === 0 && s.dayOfWeek === dayOfWeek);
        items.push({
          existingId: existing?.id || undefined,
          year,
          weekNumber: week,
          truckId: 0,
          dayOfWeek,
          rowIndex: 0,
          driverName: null,
          destination: text || null,
          freightPrice: null,
          currency: "EUR",
          notes: null,
          sentNumber: null,
          cellColor: null,
          isVacation: false,
          isSick: false,
        });
      }
      const notesUpdates = Object.entries(truckNotes).filter(([, v]) => v !== undefined);
      if (notesUpdates.length > 0) {
        for (const [truckIdStr, note] of notesUpdates) {
          await apiRequest("PATCH", `/api/trucks/${truckIdStr}`, { weeklyNotes: note });
        }
      }
      await apiRequest("POST", "/api/weekly-schedules/batch", { items, deleteIds: deletedIds });
    },
    onSuccess: () => {
      setLocalEdits({});
      setDeletedIds([]);
      setTruckNotes({});
      setInfoRow({});
      queryClient.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("/api/weekly-schedules") });
      queryClient.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("/api/trip-logs") });
      queryClient.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("/api/trucks") });
      toast({ title: "Mentve", description: "A heti beosztás mentve és szinkronizálva a menetlevelekhez." });
    },
  });

  const prevWeek = () => {
    if (week === 1) { setYear((y) => y - 1); setWeek(52); } else setWeek((w) => w - 1);
    setLocalEdits({});
    setDeletedIds([]);
    setTruckNotes({});
    setInfoRow({});
  };
  const nextWeek = () => {
    if (week >= 52) { setYear((y) => y + 1); setWeek(1); } else setWeek((w) => w + 1);
    setLocalEdits({});
    setDeletedIds([]);
    setTruckNotes({});
    setInfoRow({});
  };

  const activeTrucks = (trucks?.filter((t) => t.active) || []).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  type ScheduleRow = { type: "truck"; truck: Truck } | { type: "info" };
  const infoSortOrder = useMemo(() => {
    const stored = localStorage.getItem("fleetpro-info-sort-order");
    return stored !== null ? Number(stored) : -1;
  }, [trucks]);

  const scheduleRows = useMemo((): ScheduleRow[] => {
    const items: { sort: number; row: ScheduleRow }[] = activeTrucks.map((t) => ({
      sort: t.sortOrder ?? 0,
      row: { type: "truck" as const, truck: t },
    }));
    items.push({ sort: infoSortOrder, row: { type: "info" as const } });
    items.sort((a, b) => a.sort - b.sort);
    return items.map((i) => i.row);
  }, [activeTrucks, infoSortOrder]);

  const reorderMutation = useMutation({
    mutationFn: async (order: number[]) => {
      const infoIdx = order.indexOf(0);
      if (infoIdx !== -1) {
        localStorage.setItem("fleetpro-info-sort-order", String(infoIdx));
      }
      const truckOrder = order.filter((id) => id !== 0);
      if (truckOrder.length > 0) {
        await apiRequest("POST", "/api/trucks/reorder", { order: truckOrder });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trucks"] });
    },
  });

  const moveRow = (index: number, direction: "up" | "down") => {
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= scheduleRows.length) return;
    const reordered = [...scheduleRows];
    [reordered[index], reordered[newIndex]] = [reordered[newIndex], reordered[index]];
    const order = reordered.map((r) => (r.type === "truck" ? r.truck.id : 0));
    reorderMutation.mutate(order);
  };

  const containerClasses = isFullscreen
    ? "fixed inset-0 z-50 bg-background overflow-auto p-3 space-y-2"
    : "p-4 space-y-4";

  return (
    <div className={containerClasses}>
      <div className="flex items-center justify-between gap-2 flex-wrap bg-card border border-border rounded-lg px-4 py-2 shadow-sm">
        <div className="flex items-center gap-3">
          <CalendarDays className="w-5 h-5 text-primary" />
          <div>
            <h1 className={`font-extrabold tracking-tight ${isFullscreen ? "text-lg" : "text-xl"}`} data-testid="text-weekly-title">
              Heti Utem
            </h1>
            {!isFullscreen && (
              <p className="text-muted-foreground text-xs">Kamionok heti fuvar beosztasa</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Button size="icon" variant="outline" onClick={prevWeek} data-testid="button-prev-week" className="h-8 w-8">
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary/10 text-primary text-sm font-bold border border-primary/20">
            <span>{year}. / {week}. het</span>
          </div>
          <Button size="icon" variant="outline" onClick={nextWeek} data-testid="button-next-week" className="h-8 w-8">
            <ChevronRight className="w-4 h-4" />
          </Button>
          <div className="w-px h-6 bg-border mx-1" />
          <Button
            size="icon"
            variant="outline"
            onClick={() => setShowWageFields((v) => !v)}
            data-testid="button-toggle-wages"
            title={showWageFields ? "Fizetes/Mosas elrejtese" : "Fizetes/Mosas megjelentese"}
            className="h-8 w-8"
          >
            {showWageFields ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </Button>
          <Button
            size="icon"
            variant="outline"
            onClick={() => setIsFullscreen((f) => !f)}
            data-testid="button-fullscreen"
            title={isFullscreen ? "Kilépés (Esc)" : "Teljes képernyő"}
            className="h-8 w-8"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      <div className="fixed top-4 right-4 z-50">
        <Button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending || !hasChanges}
          data-testid="button-save-schedule"
          size="sm"
          className={`shadow-lg transition-all ${hasChanges ? "animate-pulse ring-2 ring-primary/50" : ""}`}
        >
          <Save className="w-4 h-4 mr-1" />
          {saveMutation.isPending ? "Mentes..." : "Mentes"}
        </Button>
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
        <div className="overflow-auto border-2 border-border rounded-lg shadow-sm max-h-[calc(100vh-140px)]">
          <table className="w-full border-collapse text-sm" data-testid="table-weekly-schedule">
            <thead className="sticky top-0 z-30">
              <tr>
                <th className="sticky left-0 z-40 bg-foreground/10 dark:bg-foreground/15 px-2 py-2.5 text-left font-bold border-b-2 border-r-2 border-border min-w-[150px] text-foreground">
                  Rendszam / Info
                </th>
                {(() => {
                  const dates = getWeekDates(year, week);
                  return DAYS.map((day, i) => (
                    <th key={i} className="px-2 py-2.5 text-center font-bold border-b-2 border-r border-border min-w-[170px] bg-foreground/10 dark:bg-foreground/15 text-foreground last:border-r-0">
                      {dates[i]} {day}
                    </th>
                  ));
                })()}
              </tr>
            </thead>
            <tbody>
              {scheduleRows.map((scheduleRow, rowIdx) => {
                if (scheduleRow.type === "info") {
                  return (
                    <tr key="info-row" className="bg-amber-50 dark:bg-amber-950/30">
                      <td className="sticky left-0 z-10 px-2 py-2 border-b border-r-2 border-border align-middle min-w-[150px] bg-amber-100 dark:bg-amber-900/40">
                        <div className="flex items-start justify-between gap-1">
                          <div className="font-bold text-xs text-amber-800 dark:text-amber-200 uppercase tracking-wider">
                            Info / Megj.
                          </div>
                          <div className="flex flex-col gap-0.5">
                            <button
                              type="button"
                              onClick={() => moveRow(rowIdx, "up")}
                              disabled={rowIdx === 0 || reorderMutation.isPending}
                              className="w-5 h-5 rounded flex items-center justify-center hover:bg-amber-200 dark:hover:bg-amber-800 disabled:opacity-25 transition-colors"
                              data-testid="button-info-up"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveRow(rowIdx, "down")}
                              disabled={rowIdx === scheduleRows.length - 1 || reorderMutation.isPending}
                              className="w-5 h-5 rounded flex items-center justify-center hover:bg-amber-200 dark:hover:bg-amber-800 disabled:opacity-25 transition-colors"
                              data-testid="button-info-down"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </td>
                      {DAYS.map((_, dayIdx) => (
                        <td key={dayIdx} className="px-1 py-1 border-b border-r border-border align-top last:border-r-0">
                          <Textarea
                            placeholder="Info..."
                            value={getInfoText(dayIdx)}
                            onChange={(e) => setInfoRow((prev) => ({ ...prev, [dayIdx]: e.target.value }))}
                            className="text-xs min-h-[36px] max-h-[80px] px-1.5 py-1 resize-y border-dashed bg-transparent"
                            data-testid={`textarea-info-${dayIdx}`}
                          />
                        </td>
                      ))}
                    </tr>
                  );
                }
                const truck = scheduleRow.truck;
                const noteVal = truckNotes[truck.id] !== undefined ? truckNotes[truck.id] : (truck as any).weeklyNotes || "";
                const isOdd = rowIdx % 2 !== 0;
                return (
                  <tr key={truck.id} className={isOdd ? "bg-muted/40" : ""}>
                    <td className={`sticky left-0 z-10 px-2 py-2 border-b border-r-2 border-border align-top min-w-[150px] ${isOdd ? "bg-muted/60" : "bg-card"}`}>
                      <div className="flex items-start justify-between gap-1">
                        <div>
                          <div className="font-mono font-extrabold text-base tracking-wide text-foreground">
                            {truck.licensePlate}
                          </div>
                          {truck.trailerPlate && (
                            <div className="text-xs text-muted-foreground font-mono font-semibold">{truck.trailerPlate}</div>
                          )}
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <button
                            type="button"
                            onClick={() => moveRow(rowIdx, "up")}
                            disabled={rowIdx === 0 || reorderMutation.isPending}
                            className="w-5 h-5 rounded flex items-center justify-center hover:bg-muted disabled:opacity-25 transition-colors"
                            data-testid={`button-truck-up-${truck.id}`}
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveRow(rowIdx, "down")}
                            disabled={rowIdx === scheduleRows.length - 1 || reorderMutation.isPending}
                            className="w-5 h-5 rounded flex items-center justify-center hover:bg-muted disabled:opacity-25 transition-colors"
                            data-testid={`button-truck-down-${truck.id}`}
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <Textarea
                        placeholder="Megjegyzes..."
                        value={noteVal}
                        onChange={(e) => setTruckNotes((prev) => ({ ...prev, [truck.id]: e.target.value }))}
                        className="mt-1.5 text-[11px] min-h-[40px] max-h-[80px] px-1.5 py-1 resize-y border-dashed bg-background/50"
                        data-testid={`textarea-truck-notes-${truck.id}`}
                      />
                    </td>
                    {DAYS.map((_, dayIdx) => {
                      const rows = getRows(truck.id, dayIdx);
                      const anyDirty = rows.some((r) => r.dirty || (r.isNew && (r.driverName || r.destination)));
                      return (
                        <td
                          key={dayIdx}
                          className={`px-1 py-1 border-b border-r border-border align-top last:border-r-0 ${anyDirty ? "bg-primary/5" : ""}`}
                        >
                          <div className="space-y-1">
                            {rows.map((row, rIdx) => {
                              const cc = getColorClasses(row.cellColor);
                              const pickerKey = `${truck.id}-${dayIdx}-${rIdx}`;
                              const showPicker = colorPicker === pickerKey;
                              return (
                                <div
                                  key={rIdx}
                                  className={`space-y-0.5 relative group/row rounded px-0.5 py-0.5 ${rIdx > 0 ? "mt-0.5 border-t border-dashed border-border" : ""} ${cc.bg} ${cc.text}`}
                                >
                                  <div className="absolute top-0 right-0 flex gap-0.5 opacity-0 group-hover/row:opacity-100 transition-opacity z-10">
                                    <button
                                      type="button"
                                      onClick={() => setColorPicker(showPicker ? null : pickerKey)}
                                      className="w-4 h-4 rounded-full bg-muted border border-border flex items-center justify-center"
                                      data-testid={`button-color-${truck.id}-${dayIdx}-${rIdx}`}
                                    >
                                      <Palette className="w-2.5 h-2.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeRow(truck.id, dayIdx, rIdx)}
                                      className="w-4 h-4 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
                                      data-testid={`button-remove-row-${truck.id}-${dayIdx}-${rIdx}`}
                                      title="Fuvar torlese"
                                    >
                                      <X className="w-2.5 h-2.5" />
                                    </button>
                                  </div>
                                  {showPicker && (
                                    <div className="absolute top-5 right-0 z-30 bg-popover border border-border rounded-lg shadow-lg p-1.5 flex gap-1 flex-wrap w-[120px]">
                                      {CELL_COLORS.map((c) => (
                                        <button
                                          key={c.value}
                                          type="button"
                                          onClick={() => {
                                            updateRow(truck.id, dayIdx, rIdx, "cellColor", c.value);
                                            setColorPicker(null);
                                          }}
                                          className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-transform hover:scale-110 ${row.cellColor === c.value ? "border-foreground" : "border-transparent"} ${c.value ? DOT_COLORS[c.value] : "bg-card border-border"}`}
                                          title={c.label}
                                          data-testid={`button-color-pick-${c.value || "none"}-${truck.id}-${dayIdx}-${rIdx}`}
                                        >
                                          {!c.value && <X className="w-3 h-3 text-muted-foreground" />}
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                  <Input
                                    placeholder="Fuvarfeladat"
                                    value={row.destination}
                                    onChange={(e) => updateRow(truck.id, dayIdx, rIdx, "destination", e.target.value)}
                                    className="h-6 text-xs px-1 border-0 bg-transparent focus-visible:ring-1 font-medium"
                                    data-testid={`input-dest-${truck.id}-${dayIdx}-${rIdx}`}
                                  />
                                  <Input
                                    placeholder="Ar"
                                    value={row.freightPrice}
                                    onChange={(e) => updateRow(truck.id, dayIdx, rIdx, "freightPrice", e.target.value)}
                                    className="h-6 text-xs px-1 border-0 bg-transparent focus-visible:ring-1"
                                  />
                                  <Textarea
                                    placeholder="Megj."
                                    value={row.notes}
                                    onChange={(e) => updateRow(truck.id, dayIdx, rIdx, "notes", e.target.value)}
                                    className="text-[10px] leading-tight min-h-[32px] h-[32px] max-h-[60px] px-1 py-0.5 border-0 bg-transparent focus-visible:ring-1 resize-y"
                                  />
                                  <Select
                                    value={row.driverName || "__empty__"}
                                    onValueChange={(v) => updateRow(truck.id, dayIdx, rIdx, "driverName", v === "__empty__" ? "" : v)}
                                  >
                                    <SelectTrigger
                                      className="h-6 text-xs px-1 border-0 bg-transparent focus-visible:ring-1 font-semibold text-foreground"
                                      data-testid={`select-driver-${truck.id}-${dayIdx}-${rIdx}`}
                                    >
                                      <SelectValue placeholder="Sofor" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="__empty__">— Nincs —</SelectItem>
                                      {activeDrivers.map((d) => (
                                        <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  {showWageFields && (
                                    <div className="flex gap-0.5">
                                      <Input
                                        placeholder="Fizetes"
                                        type="number"
                                        value={row.driverWage}
                                        onChange={(e) => updateRow(truck.id, dayIdx, rIdx, "driverWage", e.target.value)}
                                        className="h-5 text-[10px] px-1 border-0 bg-transparent focus-visible:ring-1 w-[55%]"
                                        data-testid={`input-wage-${truck.id}-${dayIdx}-${rIdx}`}
                                      />
                                      <Input
                                        placeholder="Mosas"
                                        type="number"
                                        value={row.washCount}
                                        onChange={(e) => updateRow(truck.id, dayIdx, rIdx, "washCount", e.target.value)}
                                        className="h-5 text-[10px] px-1 border-0 bg-transparent focus-visible:ring-1 w-[45%]"
                                        data-testid={`input-wash-${truck.id}-${dayIdx}-${rIdx}`}
                                      />
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                            <button
                              type="button"
                              onClick={() => addRow(truck.id, dayIdx)}
                              className="w-full flex items-center justify-center gap-1 py-0.5 text-[10px] text-muted-foreground rounded hover:bg-muted/60 transition-colors"
                              data-testid={`button-add-row-${truck.id}-${dayIdx}`}
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!isFullscreen && (
        <div className="text-xs text-muted-foreground flex items-center gap-1.5 bg-muted/50 rounded-md px-3 py-1.5">
          <CalendarDays className="w-3.5 h-3.5 shrink-0" />
          <span>Mentes utan automatikus szinkron a Menetlevelekhez. Teljes kepernyo: jobbra fent ikon vagy Esc.</span>
        </div>
      )}
    </div>
  );
}
