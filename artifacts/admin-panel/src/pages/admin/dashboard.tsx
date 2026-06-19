import { useGetDashboardSummary, useGetAlertTrend, useGetRiskDistribution, useGetHighRiskUsers, useGetRecentAlerts } from "@workspace/api-client-react";
import AdminLayout from "@/components/AdminLayout";
import { Shield, Users, AlertTriangle, Activity, TrendingUp, TrendingDown } from "lucide-react";
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useLocation } from "wouter";

const RISK_COLORS: Record<string, string> = {
  safe: "#16A34A",
  medium: "#D97706",
  high: "#EA580C",
  critical: "#DC2626",
};

const SEVERITY_COLORS: Record<string, string> = {
  critical: "#DC2626",
  high: "#EA580C",
  medium: "#D97706",
  low: "#16A34A",
};

function StatCard({ icon: Icon, label, value, sub, color }: { icon: any; label: string; value: string | number; sub?: string; color: string }) {
  return (
    <div className="bg-card border border-border rounded-xl p-5 flex items-center gap-4">
      <div className="rounded-xl p-3" style={{ backgroundColor: color + "18" }}>
        <Icon size={22} style={{ color }} />
      </div>
      <div>
        <p className="text-sm text-muted-foreground font-medium">{label}</p>
        <p className="text-2xl font-bold text-foreground">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data: summary } = useGetDashboardSummary();
  const { data: trend } = useGetAlertTrend();
  const { data: dist } = useGetRiskDistribution();
  const { data: highRisk } = useGetHighRiskUsers();
  const { data: recentAlerts } = useGetRecentAlerts();
  const [, setLocation] = useLocation();

  const distData = dist
    ? Object.entries(dist).map(([key, value]) => ({ name: key, value: Number(value) }))
    : [];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">FraudShield AI – Real-time fraud detection overview</p>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Users} label="Total Users" value={summary?.totalUsers ?? "—"} sub="Registered accounts" color="#F36F21" />
          <StatCard icon={AlertTriangle} label="Open Alerts" value={summary?.openAlerts ?? "—"} sub="Require attention" color="#DC2626" />
          <StatCard icon={Shield} label="High Risk Users" value={summary?.highRiskUsers ?? "—"} sub="Risk score ≥ 70" color="#EA580C" />
          <StatCard icon={Activity} label="Total Transactions" value={summary?.totalTransactions ?? "—"} sub="All time" color="#2563EB" />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Alert Trend */}
          <div className="lg:col-span-2 bg-card border border-border rounded-xl p-5">
            <h2 className="text-sm font-semibold text-foreground mb-4">Alert Trend (7 Days)</h2>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={trend ?? []}>
                <defs>
                  <linearGradient id="alertGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F36F21" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#F36F21" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="count" stroke="#F36F21" strokeWidth={2} fill="url(#alertGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Risk Distribution */}
          <div className="bg-card border border-border rounded-xl p-5">
            <h2 className="text-sm font-semibold text-foreground mb-4">Risk Distribution</h2>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={distData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" paddingAngle={3}>
                  {distData.map((entry) => (
                    <Cell key={entry.name} fill={RISK_COLORS[entry.name] ?? "#ccc"} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => [v, ""]} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-2 mt-2">
              {distData.map((d) => (
                <span key={d.name} className="flex items-center gap-1 text-xs">
                  <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: RISK_COLORS[d.name] }} />
                  <span className="capitalize text-muted-foreground">{d.name}: {d.value}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* High Risk Users */}
          <div className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-foreground">High Risk Users</h2>
              <button onClick={() => setLocation("/admin/users")} className="text-xs text-primary hover:underline">View all</button>
            </div>
            <div className="space-y-3">
              {(highRisk ?? []).slice(0, 5).map((u) => (
                <div key={u.id} className="flex items-center justify-between cursor-pointer hover:bg-muted/50 rounded-lg px-2 py-1.5 -mx-2" onClick={() => setLocation(`/admin/users/${u.id}`)}>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                      {u.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{u.name}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: RISK_COLORS[u.riskLevel] + "20", color: RISK_COLORS[u.riskLevel] }}>
                    {u.riskScore}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Alerts */}
          <div className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-foreground">Recent Alerts</h2>
              <button onClick={() => setLocation("/admin/alerts")} className="text-xs text-primary hover:underline">View all</button>
            </div>
            <div className="space-y-3">
              {(recentAlerts ?? []).slice(0, 5).map((a) => (
                <div key={a.id} className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ backgroundColor: SEVERITY_COLORS[a.severity] }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground truncate">{a.description}</p>
                    <p className="text-xs text-muted-foreground">{a.userName} · {new Date(a.createdAt).toLocaleDateString()}</p>
                  </div>
                  <span className="text-xs px-1.5 py-0.5 rounded capitalize flex-shrink-0" style={{ backgroundColor: SEVERITY_COLORS[a.severity] + "20", color: SEVERITY_COLORS[a.severity] }}>
                    {a.severity}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
