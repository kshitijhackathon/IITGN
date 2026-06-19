import { useRoute, useLocation } from "wouter";
import { useGetUser, useGetUserInvestigation, useGetUserRiskTimeline, useBlockUser, useUnblockUser, useFreezeUser } from "@workspace/api-client-react";
import AdminLayout from "@/components/AdminLayout";
import { ArrowLeft, Ban, Snowflake, Shield, AlertTriangle, Smartphone, CreditCard } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const RISK_COLORS: Record<string, string> = { safe: "#16A34A", medium: "#D97706", high: "#EA580C", critical: "#DC2626" };

export default function UserDetail() {
  const [, setLocation] = useLocation();
  const [, params] = useRoute("/admin/users/:userId");
  const userId = Number(params?.userId);

  const { data: user, refetch } = useGetUser(userId);
  const { data: investigation } = useGetUserInvestigation(userId);
  const { data: timeline } = useGetUserRiskTimeline(userId);
  const { mutate: block } = useBlockUser();
  const { mutate: unblock } = useUnblockUser();
  const { mutate: freeze } = useFreezeUser();

  const riskColor = RISK_COLORS[user?.riskLevel ?? "safe"];

  const timelineChartData = (timeline ?? []).map((e) => ({
    date: new Date(e.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
    score: e.riskScoreAfter,
  })).reverse();

  return (
    <AdminLayout>
      <div className="space-y-5">
        <button onClick={() => setLocation("/admin/users")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft size={16} /> Back to Users
        </button>

        {user && (
          <>
            {/* Header Card */}
            <div className="bg-card border border-border rounded-xl p-6 flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-xl font-bold text-primary">
                  {user.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h1 className="text-xl font-bold text-foreground">{user.name}</h1>
                  <p className="text-muted-foreground text-sm">{user.email} · {user.mobile}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-xs px-2 py-0.5 rounded-full font-semibold capitalize" style={{ backgroundColor: riskColor + "20", color: riskColor }}>
                      {user.riskLevel} risk · Score: {user.riskScore}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full font-semibold capitalize bg-muted text-muted-foreground">
                      {user.status}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                {user.status === "active" ? (
                  <>
                    <button onClick={() => block({ userId }, { onSuccess: () => refetch() })} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-red-100 text-red-600 hover:bg-red-200 transition-colors">
                      <Ban size={15} /> Block
                    </button>
                    <button onClick={() => freeze({ userId }, { onSuccess: () => refetch() })} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-blue-100 text-blue-600 hover:bg-blue-200 transition-colors">
                      <Snowflake size={15} /> Freeze
                    </button>
                  </>
                ) : (
                  <button onClick={() => unblock({ userId }, { onSuccess: () => refetch() })} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-green-100 text-green-600 hover:bg-green-200 transition-colors">
                    <Shield size={15} /> Unblock
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Risk Timeline */}
              <div className="bg-card border border-border rounded-xl p-5">
                <h2 className="text-sm font-semibold text-foreground mb-4">Risk Score Timeline</h2>
                <ResponsiveContainer width="100%" height={180}>
                  <LineChart data={timelineChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                    <Line type="monotone" dataKey="score" stroke={riskColor} strokeWidth={2} dot={{ fill: riskColor, r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Recent Alerts */}
              <div className="bg-card border border-border rounded-xl p-5">
                <h2 className="text-sm font-semibold text-foreground mb-4">Recent Alerts</h2>
                <div className="space-y-3">
                  {(investigation?.alerts ?? []).slice(0, 4).map((a: any) => (
                    <div key={a.id} className="flex items-start gap-3">
                      <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" style={{ color: RISK_COLORS[a.severity] ?? "#D97706" }} />
                      <div>
                        <p className="text-sm text-foreground">{a.description}</p>
                        <p className="text-xs text-muted-foreground">{a.alertType} · {new Date(a.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                  ))}
                  {(investigation?.alerts ?? []).length === 0 && <p className="text-sm text-muted-foreground">No alerts found</p>}
                </div>
              </div>

              {/* Devices */}
              <div className="bg-card border border-border rounded-xl p-5">
                <h2 className="text-sm font-semibold text-foreground mb-4">Registered Devices</h2>
                <div className="space-y-3">
                  {(investigation?.devices ?? []).map((d: any) => (
                    <div key={d.id} className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Smartphone size={15} className="text-primary" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">{d.deviceName ?? d.deviceId}</p>
                        <p className="text-xs text-muted-foreground">{d.browser} · {d.os} · {d.ip}</p>
                      </div>
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${d.isTrusted ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                        {d.isTrusted ? "Trusted" : "Untrusted"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Transactions */}
              <div className="bg-card border border-border rounded-xl p-5">
                <h2 className="text-sm font-semibold text-foreground mb-4">Recent Transactions</h2>
                <div className="space-y-3">
                  {(investigation?.transactions ?? []).slice(0, 4).map((t: any) => (
                    <div key={t.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                          <CreditCard size={14} className="text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">{t.receiverName}</p>
                          <p className="text-xs text-muted-foreground">{new Date(t.timestamp).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-foreground">₹{Number(t.amount).toLocaleString("en-IN")}</p>
                        <span className={`text-xs font-medium capitalize ${t.status === "flagged" ? "text-red-500" : t.status === "blocked" ? "text-orange-500" : "text-green-600"}`}>
                          {t.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
