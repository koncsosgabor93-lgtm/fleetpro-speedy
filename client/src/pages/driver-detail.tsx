import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, ChevronLeft, ChevronRight, Pencil, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Driver, WeeklySchedule } from "@shared/schema";

const DAYS = ["Hetfo", "Kedd", "Szerda", "Csutortok", "Pentek", "Szombat", "Vasarnap"];
const MONTHS = ["Januar", "Februar", "Marcius", "Aprilis", "Majus", "Junius", "Julius", "Augusztus", "Szeptember", "Oktober", "November", "December"];

export default function DriverDetailPage() {
  const [, params] = useRoute("/drivers/:id");
  const driverId = Number(params?.id);
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const { toast } = useToast();

  const { data: drivers } = useQuery<Driver[]>({ queryKey: ["/api/drivers"] });
  const driver = drivers?.find((d) => d.id === driverId);

  const { data: wages, isLoading: wagesLoading } = useQuery<WeeklySchedule[]>({
    queryKey: ["/api/drivers", driverId, "wages", year, month],
    queryFn: () => fetch(`/api/drivers/${driverId}/wages?year=${year}&month=${month}`, { credentials: "include" }).then(r => r.json()),
    enabled: !!driverId,
  });

  const [editingWashPrice, setEditingWashPrice] = useState(false);
  const [washPriceValue, setWashPriceValue] = useState("");

  const updateDriverMutation = useMutation({
    mutationFn: async (data: Partial<Driver>) => {
      const res = await apiRequest("PATCH", `/api/drivers/${driverId}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).includes("/api/drivers") });
      setEditingWashPrice(false);
      toast({ title: "Mentve", description: "Mosasdi ar frissitve" });
    },
  });

  const totalWage = (wages || []).reduce((sum, w) => sum + (w.driverWage || 0), 0);
  const totalWashCount = (wages || []).reduce((sum, w) => sum + (w.washCount || 0), 0);
  const washPrice = driver?.washPrice || 6000;
  const totalWashValue = totalWashCount * washPrice;
  const grandTotal = totalWage + totalWashValue;

  const prevMonth = () => {
    if (month === 1) { setMonth(12); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (month === 12) { setMonth(1); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  };

  if (!driver) {
    return (
      <div className="p-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full mt-4" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-5xl mx-auto">
      <div className="flex items-center gap-3">
        <Link href="/fleet">
          <Button variant="ghost" size="icon" data-testid="button-back-fleet"><ArrowLeft className="w-4 h-4" /></Button>
        </Link>
        <div>
          <h1 className="text-xl font-bold" data-testid="text-driver-name">{driver.name}</h1>
          <p className="text-sm text-muted-foreground">Sofőr fizetés összesítő</p>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1.5">
          <Button size="icon" variant="outline" onClick={prevMonth} data-testid="button-prev-month" className="h-8 w-8">
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <div className="px-3 py-1.5 rounded-md bg-primary/10 text-primary text-sm font-bold border border-primary/20">
            {year}. {MONTHS[month - 1]}
          </div>
          <Button size="icon" variant="outline" onClick={nextMonth} data-testid="button-next-month" className="h-8 w-8">
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-xs text-muted-foreground">Fuvarok szama</div>
            <div className="text-2xl font-bold" data-testid="text-total-trips">{(wages || []).length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-xs text-muted-foreground">Fizetes osszeg</div>
            <div className="text-2xl font-bold text-emerald-600" data-testid="text-total-wage">{totalWage.toLocaleString()} Ft</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-xs text-muted-foreground">Mosasok ({totalWashCount} db × {washPrice.toLocaleString()} Ft)</div>
            <div className="text-2xl font-bold text-blue-600" data-testid="text-total-wash">{totalWashValue.toLocaleString()} Ft</div>
          </CardContent>
        </Card>
        <Card className="border-primary">
          <CardContent className="p-4 text-center">
            <div className="text-xs text-muted-foreground font-semibold">Osszesen</div>
            <div className="text-2xl font-extrabold text-primary" data-testid="text-grand-total">{grandTotal.toLocaleString()} Ft</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Mosasi ar beallitas</CardTitle>
            {!editingWashPrice ? (
              <Button variant="ghost" size="sm" onClick={() => { setEditingWashPrice(true); setWashPriceValue(String(driver.washPrice || 6000)); }} data-testid="button-edit-wash-price">
                <Pencil className="w-3.5 h-3.5 mr-1" /> Szerkesztes
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  value={washPriceValue}
                  onChange={(e) => setWashPriceValue(e.target.value)}
                  className="w-28 h-8 text-sm"
                  data-testid="input-wash-price"
                />
                <span className="text-sm text-muted-foreground">Ft/db</span>
                <Button size="sm" onClick={() => updateDriverMutation.mutate({ washPrice: Number(washPriceValue) })} disabled={updateDriverMutation.isPending} data-testid="button-save-wash-price">
                  <Save className="w-3.5 h-3.5 mr-1" /> Mentes
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <p className="text-sm text-muted-foreground">Jelenlegi ar: <span className="font-semibold text-foreground">{washPrice.toLocaleString()} Ft / mosas</span></p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Reszletes bontás</CardTitle>
        </CardHeader>
        <CardContent>
          {wagesLoading ? (
            <div className="space-y-2">{[1, 2, 3].map(i => <Skeleton key={i} className="h-10 w-full" />)}</div>
          ) : !wages || wages.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">Nincs adat erre a honapra.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-2 font-semibold">Het</th>
                    <th className="text-left py-2 px-2 font-semibold">Nap</th>
                    <th className="text-left py-2 px-2 font-semibold">Uti cel</th>
                    <th className="text-right py-2 px-2 font-semibold">Fuvar ar</th>
                    <th className="text-right py-2 px-2 font-semibold">Fizetes</th>
                    <th className="text-right py-2 px-2 font-semibold">Mosas (db)</th>
                    <th className="text-right py-2 px-2 font-semibold">Mosas ertek</th>
                  </tr>
                </thead>
                <tbody>
                  {wages.sort((a, b) => (a.weekNumber - b.weekNumber) || (a.dayOfWeek - b.dayOfWeek)).map((w) => (
                    <tr key={w.id} className="border-b hover:bg-muted/50" data-testid={`row-wage-${w.id}`}>
                      <td className="py-1.5 px-2">{w.weekNumber}. het</td>
                      <td className="py-1.5 px-2">{DAYS[w.dayOfWeek] || w.dayOfWeek}</td>
                      <td className="py-1.5 px-2">{w.destination || "-"}</td>
                      <td className="py-1.5 px-2 text-right">{w.freightPrice || "-"}</td>
                      <td className="py-1.5 px-2 text-right font-semibold text-emerald-600">{w.driverWage ? `${w.driverWage.toLocaleString()} Ft` : "-"}</td>
                      <td className="py-1.5 px-2 text-right">{w.washCount || 0}</td>
                      <td className="py-1.5 px-2 text-right text-blue-600">{((w.washCount || 0) * washPrice).toLocaleString()} Ft</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 font-bold">
                    <td colSpan={4} className="py-2 px-2 text-right">Osszesen:</td>
                    <td className="py-2 px-2 text-right text-emerald-600">{totalWage.toLocaleString()} Ft</td>
                    <td className="py-2 px-2 text-right">{totalWashCount} db</td>
                    <td className="py-2 px-2 text-right text-blue-600">{totalWashValue.toLocaleString()} Ft</td>
                  </tr>
                  <tr className="font-extrabold text-primary">
                    <td colSpan={6} className="py-2 px-2 text-right">Mindosszesen:</td>
                    <td className="py-2 px-2 text-right">{grandTotal.toLocaleString()} Ft</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
