import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Wrench, Pencil } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import type { Truck, PartsInventory } from "@shared/schema";

const emptyPart = { partName: "", kmReading: "", warranty: "", usageDesc: "", netPrice: "" };

export default function PartsInventoryPage() {
  const [selectedTruckId, setSelectedTruckId] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<PartsInventory | null>(null);
  const [form, setForm] = useState(emptyPart);
  const { toast } = useToast();

  const { data: trucks } = useQuery<Truck[]>({ queryKey: ["/api/trucks"] });
  const truckId = selectedTruckId ? Number(selectedTruckId) : (trucks?.[0]?.id || 0);

  const { data: parts, isLoading } = useQuery<PartsInventory[]>({
    queryKey: [`/api/parts?truckId=${truckId}`],
    enabled: truckId > 0,
  });

  const openDialog = (part?: PartsInventory) => {
    if (part) {
      setEditingPart(part);
      setForm({
        partName: part.partName,
        kmReading: part.kmReading ? String(part.kmReading) : "",
        warranty: part.warranty || "",
        usageDesc: part.usageDesc || "",
        netPrice: part.netPrice ? String(part.netPrice) : "",
      });
    } else {
      setEditingPart(null);
      setForm(emptyPart);
    }
    setDialogOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const body = {
        truckId,
        partName: form.partName,
        kmReading: form.kmReading ? Number(form.kmReading) : null,
        warranty: form.warranty || null,
        usageDesc: form.usageDesc || null,
        netPrice: form.netPrice ? Number(form.netPrice) : null,
      };
      if (editingPart) {
        await apiRequest("PATCH", `/api/parts/${editingPart.id}`, body);
      } else {
        await apiRequest("POST", "/api/parts", body);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ predicate: (query) => String(query.queryKey[0]).startsWith("/api/parts") });
      setDialogOpen(false);
      toast({ title: editingPart ? "Alkatresz modositva" : "Alkatresz hozzaadva" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => { await apiRequest("DELETE", `/api/parts/${id}`); },
    onSuccess: () => {
      queryClient.invalidateQueries({ predicate: (query) => String(query.queryKey[0]).startsWith("/api/parts") });
      toast({ title: "Torolve" });
    },
  });

  const totalCost = parts?.reduce((sum, p) => sum + (p.netPrice || 0), 0) || 0;
  const selectedTruck = trucks?.find(t => t.id === truckId);

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-parts-title">Alkatresz Raktarkeszlet</h1>
          <p className="text-muted-foreground text-sm">Kamionokhoz felhasznalt alkatreszek nyilvantartasa</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={String(truckId)} onValueChange={setSelectedTruckId}>
            <SelectTrigger className="w-[160px]" data-testid="select-truck-parts">
              <SelectValue placeholder="Kamion" />
            </SelectTrigger>
            <SelectContent>
              {trucks?.map(t => (
                <SelectItem key={t.id} value={String(t.id)}>{t.licensePlate}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={() => openDialog()} data-testid="button-add-part" disabled={!truckId}>
            <Plus className="w-4 h-4 mr-1" /> Uj alkatresz
          </Button>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingPart ? "Alkatresz szerkesztese" : "Uj alkatresz hozzaadasa"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Alkatresz neve</Label><Input data-testid="input-part-name" value={form.partName} onChange={e => setForm({...form, partName: e.target.value})} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>KM allas</Label><Input type="number" value={form.kmReading} onChange={e => setForm({...form, kmReading: e.target.value})} /></div>
              <div><Label>Netto ar (Ft)</Label><Input type="number" value={form.netPrice} onChange={e => setForm({...form, netPrice: e.target.value})} /></div>
            </div>
            <div><Label>Garancia</Label><Input value={form.warranty} onChange={e => setForm({...form, warranty: e.target.value})} /></div>
            <div><Label>Felhasznalás</Label><Input value={form.usageDesc} onChange={e => setForm({...form, usageDesc: e.target.value})} /></div>
          </div>
          <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || !form.partName} data-testid="button-save-part" className="mt-2">
            {saveMutation.isPending ? "Mentes..." : "Mentes"}
          </Button>
        </DialogContent>
      </Dialog>

      {selectedTruck && (
        <Card>
          <CardContent className="p-3 flex items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">Osszes alkatresz koltseg:</span>
            <span className="text-lg font-bold" data-testid="text-total-parts-cost">{totalCost.toLocaleString("hu-HU")} Ft</span>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-12 w-full" />)}</div>
      ) : !truckId ? (
        <Card><CardContent className="p-8 text-center text-muted-foreground">
          <Wrench className="w-10 h-10 mx-auto mb-3 opacity-50" />
          <p>Valasszon kamion az alkatreszek megtekintegesehez</p>
        </CardContent></Card>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm" data-testid="table-parts">
            <thead>
              <tr className="bg-muted">
                {["Datum", "Alkatresz neve", "KM allas", "Garancia", "Felhasznalás", "Netto ar", ""].map((h, i) => (
                  <th key={i} className="px-3 py-2 text-left font-semibold border border-border text-xs">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {parts && parts.length > 0 ? parts.map((part) => (
                <tr key={part.id} className="hover:bg-muted/30" data-testid={`row-part-${part.id}`}>
                  <td className="px-3 py-2 border border-border">{part.dateAdded ? new Date(part.dateAdded).toLocaleDateString("hu-HU") : "-"}</td>
                  <td className="px-3 py-2 border border-border font-medium">{part.partName}</td>
                  <td className="px-3 py-2 border border-border text-right">{part.kmReading?.toLocaleString("hu-HU")}</td>
                  <td className="px-3 py-2 border border-border">{part.warranty}</td>
                  <td className="px-3 py-2 border border-border">{part.usageDesc}</td>
                  <td className="px-3 py-2 border border-border text-right font-medium">{part.netPrice?.toLocaleString("hu-HU")} Ft</td>
                  <td className="px-1 py-2 border border-border">
                    <div className="flex items-center gap-0.5">
                      <Button size="icon" variant="ghost" onClick={() => openDialog(part)} data-testid={`button-edit-part-${part.id}`} className="h-7 w-7">
                        <Pencil className="w-3 h-3" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(part.id)} data-testid={`button-delete-part-${part.id}`} className="h-7 w-7">
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground border border-border">
                    Nincsenek alkatreszek ehhez a kamionhoz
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
