import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Truck, Users, CalendarDays, FileText, Activity, Wrench } from "lucide-react";
import type { Truck as TruckType, Driver, ActivityLog } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardPage() {
  const { data: trucks, isLoading: trucksLoading } = useQuery<TruckType[]>({ queryKey: ["/api/trucks"] });
  const { data: drivers, isLoading: driversLoading } = useQuery<Driver[]>({ queryKey: ["/api/drivers"] });
  const { data: logs, isLoading: logsLoading } = useQuery<ActivityLog[]>({ queryKey: ["/api/activity-logs"] });

  const activeTrucks = trucks?.filter(t => t.active).length || 0;
  const activeDrivers = drivers?.filter(d => d.active).length || 0;

  const stats = [
    { label: "Aktiv kamionok", value: activeTrucks, icon: Truck, color: "text-blue-600 dark:text-blue-400" },
    { label: "Aktiv soforok", value: activeDrivers, icon: Users, color: "text-emerald-600 dark:text-emerald-400" },
    { label: "Osszes kamion", value: trucks?.length || 0, icon: Wrench, color: "text-orange-600 dark:text-orange-400" },
    { label: "Osszes sofor", value: drivers?.length || 0, icon: CalendarDays, color: "text-purple-600 dark:text-purple-400" },
  ];

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-dashboard-title">Iranyitopult</h1>
        <p className="text-muted-foreground">Attekintes a flotta allapotarol</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              {trucksLoading || driversLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-8 w-12" />
                </div>
              ) : (
                <div className="flex items-center justify-between gap-1">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-3xl font-bold mt-1" data-testid={`text-stat-${i}`}>{stat.value}</p>
                  </div>
                  <stat.icon className={`w-8 h-8 ${stat.color} opacity-80`} />
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-muted-foreground" />
              <h3 className="font-semibold">Jarmuvek</h3>
            </div>
          </CardHeader>
          <CardContent>
            {trucksLoading ? (
              <div className="space-y-2">
                {[1,2,3].map(i => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : (
              <div className="space-y-2">
                {trucks?.map((truck) => (
                  <div key={truck.id} className="flex items-center justify-between gap-2 p-2 rounded-md bg-muted/50" data-testid={`card-truck-${truck.id}`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${truck.active ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                      <span className="font-mono font-semibold text-sm">{truck.licensePlate}</span>
                      {truck.trailerPlate && (
                        <span className="text-xs text-muted-foreground">+ {truck.trailerPlate}</span>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {truck.lPer100km ? `${truck.lPer100km} L/100km` : ""}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-muted-foreground" />
              <h3 className="font-semibold">Utolso tevekenysegek</h3>
            </div>
          </CardHeader>
          <CardContent>
            {logsLoading ? (
              <div className="space-y-2">
                {[1,2,3].map(i => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : logs && logs.length > 0 ? (
              <div className="space-y-2">
                {logs.slice(0, 8).map((log) => (
                  <div key={log.id} className="flex items-center justify-between gap-2 p-2 rounded-md bg-muted/50 text-sm" data-testid={`log-entry-${log.id}`}>
                    <div className="flex-1 min-w-0">
                      <span className="font-medium">{log.username}</span>
                      <span className="text-muted-foreground"> - {log.action}</span>
                      {log.details && <span className="text-muted-foreground text-xs ml-1">({log.details})</span>}
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {log.createdAt ? new Date(log.createdAt).toLocaleString("hu-HU", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : ""}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Meg nincs tevekenyeg</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
