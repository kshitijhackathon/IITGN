import { useGetAllAlerts, useGetHighRiskUsers } from "@workspace/api-client-react";
import AdminLayout from "@/components/AdminLayout";
import { useLocation } from "wouter";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar } from "recharts";

const SEVERITY_COLORS: Record<string, string> = { critical: "#DC2626", high: "#EA580C", medium: "#D97706", low: "#16A34A" };

export default function Fraud() {
  const [, setLocation] = useLocation();
  const { data: alerts } = useGetAllAlerts({});
  const { data: highRisk } = useGetHighRiskUsers();

  const alertsBySeverity = ["critical", "high", "medium", "low"].map((s) => ({
    name: s,
    count: (alerts ?? []).filter((a) => a.severity === s).length,
  }));

  const alertsByType = Object.entries(
    (alerts ?? []).reduce<Record<string, number>>((acc, a) => {
      acc[a.alertType] = (acc[a.alertType] ?? 0) + 1;
      return acc;
    }, {})
  ).map(([name, count]) => ({ name: name.replace(/_/g, " "), count })).sort((a, b) => b.count - a.count).slice(0, 6);

  const topUsers = (highRisk ?? []).slice(0, 5).map((u) => ({
    name: u.name.split(" ")[0],
    score: Number(u.riskScore),
  }));

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Fraud Analysis</h1>
          <p className="text-muted-foreground text-sm mt-1">Deep-dive fraud pattern detection and risk analytics</p>
        </div>

        {/* Summary Chips */}
        <div className="flex flex-wrap gap-3">
          {alertsBySeverity.map((s) => (
            <div key={s.name} className="flex items-center gap-2 bg-card border border-border rounded-xl px-4 py-3">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: SEVERITY_COLORS[s.name] }} />
              <span className="text-sm font-medium text-foreground capitalize">{s.name}</span>
              <span className="text-lg font-bold" style={{ color: SEVERITY_COLORS[s.name] }}>{s.count}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Alerts by Type */}
          <div className="bg-card border border-border rounded-xl p-5">
            <h2 className="text-sm font-semibold text-foreground mb-4">Alerts by Type</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={alertsByType} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" width={90} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="count" fill="#F36F21" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Top Risk Users */}
          <div className="bg-card border border-border rounded-xl p-5">
            <h2 className="text-sm font-semibold text-foreground mb-4">Top Risk Scores</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={topUsers}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="score" radius={[4, 4, 0, 0]} fill="#DC2626" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* High Risk Users Table */}
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-foreground">Critical & High Risk Users</h2>
            <button onClick={() => setLocation("/admin/users?riskLevel=critical")} className="text-xs text-primary hover:underline">View all</button>
          </div>
          <div className="space-y-3">
            {(highRisk ?? []).map((u) => (
              <button key={u.id} onClick={() => setLocation(`/admin/users/${u.id}`)} className="w-full flex items-center justify-between hover:bg-muted/50 rounded-lg px-3 py-2 -mx-3 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                    {u.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium text-foreground">{u.name}</p>
                    <p className="text-xs text-muted-foreground">{u.email} · {u.alertCount} alerts</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: (SEVERITY_COLORS[u.riskLevel] ?? "#ccc") + "20", color: SEVERITY_COLORS[u.riskLevel] ?? "#ccc" }}>
                    {u.riskScore}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
