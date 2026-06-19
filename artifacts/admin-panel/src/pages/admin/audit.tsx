import { useState } from "react";
import { useGetAuditLogs } from "@workspace/api-client-react";
import AdminLayout from "@/components/AdminLayout";
import { Activity, Search } from "lucide-react";

const ACTION_COLORS: Record<string, string> = {
  block_user: "#DC2626",
  unblock_user: "#16A34A",
  freeze_user: "#2563EB",
  resolve_alert: "#16A34A",
  view_user: "#6B7280",
  risk_update: "#D97706",
};

export default function Audit() {
  const [actionFilter, setActionFilter] = useState("");
  const { data: logs } = useGetAuditLogs({ action: actionFilter || undefined });

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Audit Logs</h1>
          <p className="text-muted-foreground text-sm mt-1">Complete admin action history for compliance</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <select className="bg-card border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none cursor-pointer" value={actionFilter} onChange={(e) => setActionFilter(e.target.value)}>
            <option value="">All Actions</option>
            <option value="block_user">Block User</option>
            <option value="unblock_user">Unblock User</option>
            <option value="freeze_user">Freeze User</option>
            <option value="resolve_alert">Resolve Alert</option>
            <option value="view_user">View User</option>
            <option value="risk_update">Risk Update</option>
          </select>
        </div>

        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actor</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Action</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden lg:table-cell">Details</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(logs ?? []).map((l) => (
                <tr key={l.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center">
                        <Activity size={13} className="text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{l.actor}</p>
                        <p className="text-xs text-muted-foreground capitalize">{l.actorType}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs px-2 py-0.5 rounded font-semibold capitalize" style={{ backgroundColor: (ACTION_COLORS[l.action] ?? "#6B7280") + "20", color: ACTION_COLORS[l.action] ?? "#6B7280" }}>
                      {l.action.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground hidden lg:table-cell max-w-xs truncate">{l.details}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                    {new Date(l.timestamp).toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(logs ?? []).length === 0 && (
            <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
              <Activity size={32} />
              <p className="text-sm">No audit logs found</p>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
