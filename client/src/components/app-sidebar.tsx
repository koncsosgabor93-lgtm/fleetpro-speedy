import { useLocation, Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarFooter,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard, CalendarDays, FileText, Wrench, Receipt,
  Users, Activity, LogOut, Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const navItems = [
  { title: "Iranyitopult", url: "/", icon: LayoutDashboard },
  { title: "Heti Beosztasok", url: "/weekly", icon: CalendarDays },
  { title: "Menetlevelek", url: "/trip-logs", icon: FileText },
  { title: "Alkatreszek", url: "/parts", icon: Wrench },
  { title: "NAV Szamlak", url: "/invoices", icon: Receipt },
  { title: "Naplo", url: "/activity", icon: Activity },
];

const adminItems = [
  { title: "Felhasznalok", url: "/users", icon: Users },
  { title: "Kamionok / Soforok", url: "/fleet", icon: Truck },
];

export function AppSidebar() {
  const [location] = useLocation();
  const { user, logoutMutation } = useAuth();

  return (
    <Sidebar>
      <SidebarContent>
        <div className="p-4 pb-2">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-md bg-primary">
              <Truck className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <span className="font-bold text-sm">FleetPro</span>
              <p className="text-[10px] text-muted-foreground leading-none">Tempo-Trans</p>
            </div>
          </div>
        </div>

        <SidebarGroup>
          <SidebarGroupLabel>Fooldal</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild data-active={location === item.url}>
                    <Link href={item.url}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {user?.role === "admin" && (
          <SidebarGroup>
            <SidebarGroupLabel>Adminisztracio</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {adminItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild data-active={location === item.url}>
                      <Link href={item.url}>
                        <item.icon className="w-4 h-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.displayName}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.role === "admin" ? "Admin" : "Diszpecser"}</p>
          </div>
          <Button
            size="icon"
            variant="ghost"
            data-testid="button-logout"
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
