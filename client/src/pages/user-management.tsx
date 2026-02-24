import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Users, Shield, ShieldCheck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

interface SafeUser {
  id: number;
  username: string;
  displayName: string;
  role: string;
  active: boolean;
}

export default function UserManagementPage() {
  const { toast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [newUser, setNewUser] = useState({ username: "", password: "", displayName: "", role: "dispatcher" });

  const { data: users, isLoading } = useQuery<SafeUser[]>({ queryKey: ["/api/users"] });

  const addMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/users", newUser);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setAddOpen(false);
      setNewUser({ username: "", password: "", displayName: "", role: "dispatcher" });
      toast({ title: "Felhasznalo letrehozva" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, active }: { id: number; active: boolean }) => {
      await apiRequest("PATCH", `/api/users/${id}`, { active });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/users"] }),
  });

  return (
    <div className="p-4 space-y-4 max-w-3xl mx-auto">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-users-title">Felhasznalok</h1>
          <p className="text-muted-foreground text-sm">Felhasznalok kezelese es jogosultsagok</p>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-user"><Plus className="w-4 h-4 mr-1" /> Uj felhasznalo</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Uj felhasznalo</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Felhasznalonev</Label><Input value={newUser.username} onChange={e => setNewUser({...newUser, username: e.target.value})} data-testid="input-new-username" /></div>
              <div><Label>Jelszo</Label><Input type="password" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} data-testid="input-new-password" /></div>
              <div><Label>Megjelenit nev</Label><Input value={newUser.displayName} onChange={e => setNewUser({...newUser, displayName: e.target.value})} /></div>
              <div>
                <Label>Szerepkor</Label>
                <Select value={newUser.role} onValueChange={v => setNewUser({...newUser, role: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="dispatcher">Diszpecser</SelectItem>
                    <SelectItem value="driver">Sofor</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button onClick={() => addMutation.mutate()} disabled={addMutation.isPending || !newUser.username || !newUser.password || !newUser.displayName} className="mt-2" data-testid="button-save-user">Mentes</Button>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : (
        <div className="space-y-2">
          {users?.map((user) => (
            <Card key={user.id} data-testid={`card-user-${user.id}`}>
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-9 h-9 rounded-md bg-muted">
                    {user.role === "admin" ? <ShieldCheck className="w-4 h-4 text-primary" /> : <Shield className="w-4 h-4 text-muted-foreground" />}
                  </div>
                  <div>
                    <div className="font-semibold">{user.displayName}</div>
                    <div className="text-xs text-muted-foreground flex items-center gap-2">
                      <span>@{user.username}</span>
                      <span className="px-1.5 py-0.5 rounded bg-muted">
                        {user.role === "admin" ? "Admin" : user.role === "dispatcher" ? "Diszpecser" : "Sofor"}
                      </span>
                    </div>
                  </div>
                </div>
                <Switch
                  checked={user.active}
                  onCheckedChange={(c) => toggleMutation.mutate({ id: user.id, active: c })}
                  data-testid={`switch-user-${user.id}`}
                />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
