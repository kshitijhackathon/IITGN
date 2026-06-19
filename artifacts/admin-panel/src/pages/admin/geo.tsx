import { useGetLoginLocations } from "@workspace/api-client-react";
import AdminLayout from "@/components/AdminLayout";
import { MapPin, Globe } from "lucide-react";

export default function Geo() {
  const { data: locations } = useGetLoginLocations();

  const byCity = Object.entries(
    (locations ?? []).reduce<Record<string, number>>((acc, l) => {
      const city = l.city ?? l.location ?? "Unknown";
      acc[city] = (acc[city] ?? 0) + 1;
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]).slice(0, 10);

  const total = (locations ?? []).length;

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Geographic Monitoring</h1>
          <p className="text-muted-foreground text-sm mt-1">Login locations and geographic anomaly detection</p>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Logins", value: total },
            { label: "Unique Cities", value: new Set((locations ?? []).map((l) => l.city ?? l.location)).size },
            { label: "Countries", value: new Set((locations ?? []).map((l) => l.country)).size },
            { label: "Unique IPs", value: new Set((locations ?? []).map((l) => l.ip)).size },
          ].map((s) => (
            <div key={s.label} className="bg-card border border-border rounded-xl p-4">
              <p className="text-xs text-muted-foreground font-medium">{s.label}</p>
              <p className="text-2xl font-bold text-foreground mt-1">{s.value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Login Locations Table */}
          <div className="bg-card border border-border rounded-xl p-5">
            <h2 className="text-sm font-semibold text-foreground mb-4">Top Login Cities</h2>
            <div className="space-y-3">
              {byCity.map(([city, count]) => (
                <div key={city} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin size={14} className="text-primary" />
                    <span className="text-sm text-foreground">{city}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-24 bg-muted rounded-full h-1.5">
                      <div className="bg-primary h-1.5 rounded-full" style={{ width: `${total > 0 ? Math.round((count / total) * 100) : 0}%` }} />
                    </div>
                    <span className="text-sm font-semibold text-foreground w-6 text-right">{count}</span>
                  </div>
                </div>
              ))}
              {byCity.length === 0 && <p className="text-sm text-muted-foreground">No location data yet</p>}
            </div>
          </div>

          {/* Recent Login Locations */}
          <div className="bg-card border border-border rounded-xl p-5">
            <h2 className="text-sm font-semibold text-foreground mb-4">Recent Login Activity</h2>
            <div className="space-y-3">
              {(locations ?? []).slice(0, 10).map((l, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Globe size={13} className="text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground font-medium truncate">{l.userName}</p>
                    <p className="text-xs text-muted-foreground">{l.city ?? l.location}{l.country ? `, ${l.country}` : ""} · {l.ip}</p>
                  </div>
                  <span className="text-xs text-muted-foreground flex-shrink-0">
                    {new Date(l.timestamp).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </span>
                </div>
              ))}
              {(locations ?? []).length === 0 && <p className="text-sm text-muted-foreground">No login data yet</p>}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
