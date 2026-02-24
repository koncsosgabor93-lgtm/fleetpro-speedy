import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Activity, User, Clock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { ActivityLog } from "@shared/schema";

export default function ActivityLogPage() {
  const { data: logs, isLoading } = useQuery<ActivityLog[]>({ queryKey: ["/api/activity-logs"] });

  return (
    <div className="p-4 space-y-4 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-activity-title">Tevekenyseg Naplo</h1>
        <p className="text-muted-foreground text-sm">Minden felhasznaloi muvelet rogzitese</p>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[1,2,3,4,5].map(i => <Skeleton key={i} className="h-14 w-full" />)}</div>
      ) : logs && logs.length > 0 ? (
        <div className="space-y-2">
          {logs.map((log) => (
            <Card key={log.id} data-testid={`card-activity-${log.id}`}>
              <CardContent className="p-3 flex items-center gap-3">
                <div className="flex items-center justify-center w-8 h-8 rounded-md bg-muted flex-shrink-0">
                  <User className="w-4 h-4 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm">{log.username}</span>
                    <span className="text-sm text-muted-foreground">{log.action}</span>
                    {log.entityType && (
                      <span className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{log.entityType}</span>
                    )}
                  </div>
                  {log.details && (
                    <p className="text-xs text-muted-foreground mt-0.5">{log.details}</p>
                  )}
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground whitespace-nowrap flex-shrink-0">
                  <Clock className="w-3 h-3" />
                  {log.createdAt ? new Date(log.createdAt).toLocaleString("hu-HU", {
                    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
                  }) : ""}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card><CardContent className="p-8 text-center text-muted-foreground">
          <Activity className="w-10 h-10 mx-auto mb-3 opacity-50" />
          <p>Meg nincs tevekenyeg rogzitve</p>
        </CardContent></Card>
      )}
    </div>
  );
}
