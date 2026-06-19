import { useState } from "react";
import { useLocation } from "wouter";
import { useGetAllAlerts, useResolveAlert, useInvestigateAlert, GetAllAlertsSeverity, GetAllAlertsStatus } from "@workspace/api-client-react";
import AdminLayout from "@/components/AdminLayout";
import { AlertTriangle, CheckCircle, Eye } from "lucide-react";

const SEVERITY_COLORS: Record<string, string> = { critical: "#DC2626", high: "#EA580C", medium: "#D97706", low: "#16A34A" };
const STATUS_COLORS: Record<string, string> = { open: "#EA580C", under_investigation: "#2563EB", resolved: "#16A34A" };

export default function Alerts() {
  const [, setLocation] = useLocation();
  const [severity, setSeverity] = useState<GetAllAlertsSeverity | "">("");
  const [status, setStatus] = useState<GetAllAlertsStatus | "">("");

  const { data: alerts, refetch } = useGetAllAlerts({ severity: severity || undefined, status: status || undefined });
  const { mutate: resolve } = useResolveAlert();
  const { mutate: investigate } = useInvestigateAlert();

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Fraud Alerts</h1>
          <p className="text-muted-foreground text-sm mt-1">{(alerts ?? []).length} alerts</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <select className="bg-card border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none cursor-pointer" value={severity} onChange={(e) => setSeverity(e.target.value as GetAllAlertsSeverity | "")}>
            <option value="">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select className="bg-card border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none cursor-pointer" value={status} onChange={(e) => setStatus(e.target.value as GetAllAlertsStatus | "")}>
            <option value="">All Statuses</option>
            <option value="open">Open</option>
            <option value="under_investigation">Investigating</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>

        <div className="space-y-3">
          {(alerts ?? []).map((a) => (
            <div key={a.id} className="bg-card border border-border rounded-xl p-4 flex items-start gap-4" style={{ borderLeftWidth: 3, borderLeftColor: SEVERITY_COLORS[a.severity] }}>
              <AlertTriangle size={18} className="mt-0.5 flex-shrink-0" style={{ color: SEVERITY_COLORS[a.severity] }} />
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <p className="text-sm font-medium text-foreground">{a.description}</p>
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-1.5 py-0.5 rounded capitalize font-semibold" style={{ backgroundColor: SEVERITY_COLORS[a.severity] + "20", color: SEVERITY_COLORS[a.severity] }}>
                      {a.severity}
                    </span>
                    <span className="text-xs px-1.5 py-0.5 rounded capitalize font-semibold" style={{ backgroundColor: STATUS_COLORS[a.status] + "20", color: STATUS_COLORS[a.status] }}>
                      {a.status === "under_investigation" ? "Investigating" : a.status}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {a.userName} · {a.alertType} · {new Date(a.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button title="View user" onClick={() => setLocation(`/admin/users/${a.userId}`)} className="p-1.5 rounded hover:bg-muted text-muted-foreground transition-colors">
                  <Eye size={15} />
                </button>
                {a.status === "open" && (
                  <button title="Mark investigating" onClick={() => investigate({ alertId: a.id }, { onSuccess: () => refetch() })} className="p-1.5 rounded hover:bg-blue-100 text-blue-600 transition-colors">
                    <AlertTriangle size={15} />
                  </button>
                )}
                {a.status !== "resolved" && (
                  <button title="Resolve" onClick={() => resolve({ alertId: a.id }, { onSuccess: () => refetch() })} className="p-1.5 rounded hover:bg-green-100 text-green-600 transition-colors">
                    <CheckCircle size={15} />
                  </button>
                )}
              </div>
            </div>
          ))}
          {(alerts ?? []).length === 0 && (
            <div className="flex flex-col items-center gap-2 py-16 text-muted-foreground">
              <CheckCircle size={32} />
              <p className="text-sm">No alerts found — great job!</p>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
