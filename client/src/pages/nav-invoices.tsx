import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Receipt, Eye, ArrowLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import type { Truck, NavInvoice, NavInvoiceItem } from "@shared/schema";

export default function NavInvoicesPage() {
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<number | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addItemOpen, setAddItemOpen] = useState(false);
  const [newInvoice, setNewInvoice] = useState({ invoiceNumber: "", supplierName: "", invoiceDate: "", totalNet: "", totalGross: "" });
  const [newItem, setNewItem] = useState({ itemName: "", quantity: "", unitPrice: "", netAmount: "", vatAmount: "", truckLicensePlate: "" });
  const { toast } = useToast();

  const { data: trucks } = useQuery<Truck[]>({ queryKey: ["/api/trucks"] });
  const { data: invoices, isLoading } = useQuery<NavInvoice[]>({ queryKey: ["/api/nav-invoices"] });
  const { data: invoiceDetail } = useQuery<NavInvoice & { items: NavInvoiceItem[] }>({
    queryKey: ["/api/nav-invoices", selectedInvoiceId],
    enabled: !!selectedInvoiceId,
  });

  const addInvoiceMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/nav-invoices", {
        invoiceNumber: newInvoice.invoiceNumber,
        supplierName: newInvoice.supplierName || null,
        invoiceDate: newInvoice.invoiceDate || null,
        totalNet: newInvoice.totalNet ? Number(newInvoice.totalNet) : null,
        totalGross: newInvoice.totalGross ? Number(newInvoice.totalGross) : null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/nav-invoices"] });
      setAddOpen(false);
      setNewInvoice({ invoiceNumber: "", supplierName: "", invoiceDate: "", totalNet: "", totalGross: "" });
      toast({ title: "Szamla hozzaadva" });
    },
  });

  const addItemMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/nav-invoice-items", {
        invoiceId: selectedInvoiceId,
        itemName: newItem.itemName,
        quantity: newItem.quantity || null,
        unitPrice: newItem.unitPrice ? Number(newItem.unitPrice) : null,
        netAmount: newItem.netAmount ? Number(newItem.netAmount) : null,
        vatAmount: newItem.vatAmount ? Number(newItem.vatAmount) : null,
        truckLicensePlate: newItem.truckLicensePlate || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/nav-invoices", selectedInvoiceId] });
      setAddItemOpen(false);
      setNewItem({ itemName: "", quantity: "", unitPrice: "", netAmount: "", vatAmount: "", truckLicensePlate: "" });
      toast({ title: "Tetel hozzaadva" });
    },
  });

  const updateItemPlateMutation = useMutation({
    mutationFn: async ({ id, plate }: { id: number; plate: string }) => {
      await apiRequest("PATCH", `/api/nav-invoice-items/${id}`, { truckLicensePlate: plate || null });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/nav-invoices", selectedInvoiceId] });
    },
  });

  const deleteInvoiceMutation = useMutation({
    mutationFn: async (id: number) => { await apiRequest("DELETE", `/api/nav-invoices/${id}`); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/nav-invoices"] });
      setSelectedInvoiceId(null);
      toast({ title: "Szamla torolve" });
    },
  });

  const deleteItemMutation = useMutation({
    mutationFn: async (id: number) => { await apiRequest("DELETE", `/api/nav-invoice-items/${id}`); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/nav-invoices", selectedInvoiceId] });
    },
  });

  if (selectedInvoiceId && invoiceDetail) {
    return (
      <div className="p-4 space-y-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={() => setSelectedInvoiceId(null)} data-testid="button-back-invoices">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-invoice-detail-title">Szamla: {invoiceDetail.invoiceNumber}</h1>
            <p className="text-muted-foreground text-sm">
              {invoiceDetail.supplierName} - {invoiceDetail.invoiceDate ? new Date(invoiceDetail.invoiceDate).toLocaleDateString("hu-HU") : ""}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Card><CardContent className="p-3"><p className="text-xs text-muted-foreground">Netto osszeg</p><p className="text-lg font-bold">{invoiceDetail.totalNet?.toLocaleString("hu-HU")} Ft</p></CardContent></Card>
          <Card><CardContent className="p-3"><p className="text-xs text-muted-foreground">Brutto osszeg</p><p className="text-lg font-bold">{invoiceDetail.totalGross?.toLocaleString("hu-HU")} Ft</p></CardContent></Card>
        </div>

        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">Szamla tetelek</h2>
          <Dialog open={addItemOpen} onOpenChange={setAddItemOpen}>
            <DialogTrigger asChild>
              <Button size="sm" data-testid="button-add-item"><Plus className="w-4 h-4 mr-1" /> Uj tetel</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Uj szamla tetel</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div><Label>Megnevezes</Label><Input value={newItem.itemName} onChange={e => setNewItem({...newItem, itemName: e.target.value})} data-testid="input-item-name" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Mennyiseg</Label><Input value={newItem.quantity} onChange={e => setNewItem({...newItem, quantity: e.target.value})} /></div>
                  <div><Label>Egysegar</Label><Input type="number" value={newItem.unitPrice} onChange={e => setNewItem({...newItem, unitPrice: e.target.value})} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Netto osszeg</Label><Input type="number" value={newItem.netAmount} onChange={e => setNewItem({...newItem, netAmount: e.target.value})} /></div>
                  <div><Label>AFA osszeg</Label><Input type="number" value={newItem.vatAmount} onChange={e => setNewItem({...newItem, vatAmount: e.target.value})} /></div>
                </div>
                <div>
                  <Label>Rendszam hozzarendelés</Label>
                  <Select value={newItem.truckLicensePlate} onValueChange={v => setNewItem({...newItem, truckLicensePlate: v})}>
                    <SelectTrigger><SelectValue placeholder="Valasszon rendszamot" /></SelectTrigger>
                    <SelectContent>
                      {trucks?.map(t => <SelectItem key={t.id} value={t.licensePlate}>{t.licensePlate}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button onClick={() => addItemMutation.mutate()} disabled={addItemMutation.isPending || !newItem.itemName} className="mt-2" data-testid="button-save-item">Mentes</Button>
            </DialogContent>
          </Dialog>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm" data-testid="table-invoice-items">
            <thead>
              <tr className="bg-muted">
                {["Megnevezes", "Menny.", "Egysegar", "Netto", "AFA", "Rendszam", ""].map((h, i) => (
                  <th key={i} className="px-3 py-2 text-left font-semibold border border-border text-xs">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {invoiceDetail.items?.length > 0 ? invoiceDetail.items.map((item) => (
                <tr key={item.id} data-testid={`row-item-${item.id}`}>
                  <td className="px-3 py-2 border border-border font-medium">{item.itemName}</td>
                  <td className="px-3 py-2 border border-border text-right">{item.quantity}</td>
                  <td className="px-3 py-2 border border-border text-right">{item.unitPrice?.toLocaleString("hu-HU")}</td>
                  <td className="px-3 py-2 border border-border text-right">{item.netAmount?.toLocaleString("hu-HU")}</td>
                  <td className="px-3 py-2 border border-border text-right">{item.vatAmount?.toLocaleString("hu-HU")}</td>
                  <td className="px-2 py-1 border border-border">
                    <Select
                      value={item.truckLicensePlate || ""}
                      onValueChange={(v) => updateItemPlateMutation.mutate({ id: item.id, plate: v })}
                    >
                      <SelectTrigger className="h-7 text-xs" data-testid={`select-plate-${item.id}`}>
                        <SelectValue placeholder="Rendszam" />
                      </SelectTrigger>
                      <SelectContent>
                        {trucks?.map(t => <SelectItem key={t.id} value={t.licensePlate}>{t.licensePlate}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-1 py-2 border border-border">
                    <Button size="icon" variant="ghost" onClick={() => deleteItemMutation.mutate(item.id)}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground border border-border">Nincsenek tetelek</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-invoices-title">NAV Szamlak</h1>
          <p className="text-muted-foreground text-sm">NAV online szamla olvaso - rendszam hozzarendeles tetelenkent</p>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-invoice"><Plus className="w-4 h-4 mr-1" /> Uj szamla</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Uj szamla rogzitese</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Szamlaszam</Label><Input value={newInvoice.invoiceNumber} onChange={e => setNewInvoice({...newInvoice, invoiceNumber: e.target.value})} data-testid="input-invoice-number" /></div>
              <div><Label>Szallito</Label><Input value={newInvoice.supplierName} onChange={e => setNewInvoice({...newInvoice, supplierName: e.target.value})} /></div>
              <div><Label>Szamla datum</Label><Input type="date" value={newInvoice.invoiceDate} onChange={e => setNewInvoice({...newInvoice, invoiceDate: e.target.value})} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Netto (Ft)</Label><Input type="number" value={newInvoice.totalNet} onChange={e => setNewInvoice({...newInvoice, totalNet: e.target.value})} /></div>
                <div><Label>Brutto (Ft)</Label><Input type="number" value={newInvoice.totalGross} onChange={e => setNewInvoice({...newInvoice, totalGross: e.target.value})} /></div>
              </div>
            </div>
            <Button onClick={() => addInvoiceMutation.mutate()} disabled={addInvoiceMutation.isPending || !newInvoice.invoiceNumber} className="mt-2" data-testid="button-save-invoice">Mentes</Button>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : invoices && invoices.length > 0 ? (
        <div className="space-y-2">
          {invoices.map((inv) => (
            <Card key={inv.id} className="cursor-pointer" data-testid={`card-invoice-${inv.id}`}>
              <CardContent className="p-4 flex items-center justify-between gap-2">
                <div className="flex-1 min-w-0" onClick={() => setSelectedInvoiceId(inv.id)}>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-semibold">{inv.invoiceNumber}</span>
                    {inv.supplierName && <span className="text-sm text-muted-foreground">- {inv.supplierName}</span>}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                    {inv.invoiceDate && <span>{new Date(inv.invoiceDate).toLocaleDateString("hu-HU")}</span>}
                    {inv.totalGross && <span className="font-medium text-foreground">{inv.totalGross.toLocaleString("hu-HU")} Ft</span>}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button size="icon" variant="ghost" onClick={() => setSelectedInvoiceId(inv.id)} data-testid={`button-view-invoice-${inv.id}`}>
                    <Eye className="w-4 h-4" />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => deleteInvoiceMutation.mutate(inv.id)} data-testid={`button-delete-invoice-${inv.id}`}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card><CardContent className="p-8 text-center text-muted-foreground">
          <Receipt className="w-10 h-10 mx-auto mb-3 opacity-50" />
          <p>Nincsenek szamlak rogzitve</p>
        </CardContent></Card>
      )}
    </div>
  );
}
