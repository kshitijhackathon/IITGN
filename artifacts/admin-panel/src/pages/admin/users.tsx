import { useState } from "react";
import { useLocation } from "wouter";
import { useListUsers, useBlockUser, useUnblockUser, useFreezeUser, ListUsersRiskLevel, ListUsersStatus } from "@workspace/api-client-react";
import AdminLayout from "@/components/AdminLayout";
import { Search, Shield, User as UserIcon, Ban, Snowflake } from "lucide-react";

const RISK_COLORS: Record<string, string> = {
  safe: "#16A34A", medium: "#D97706", high: "#EA580C", critical: "#DC2626",
};
const STATUS_COLORS: Record<string, string> = {
  active: "#16A34A", blocked: "#DC2626", frozen: "#2563EB",
};

export default function Users() {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState<ListUsersRiskLevel | "">("");
  const [statusFilter, setStatusFilter] = useState<ListUsersStatus | "">("");

  const { data: users, refetch } = useListUsers({ riskLevel: riskFilter || undefined, status: statusFilter || undefined, search: search || undefined });
  const { mutate: block } = useBlockUser();
  const { mutate: unblock } = useUnblockUser();
  const { mutate: freeze } = useFreezeUser();

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">User Management</h1>
          <p className="text-muted-foreground text-sm mt-1">{(users ?? []).length} users found</p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-2 flex-1 min-w-48">
            <Search size={16} className="text-muted-foreground" />
            <input
              className="bg-transparent text-sm text-foreground outline-none flex-1 placeholder:text-muted-foreground"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="bg-card border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none cursor-pointer"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value as ListUsersRiskLevel | "")}
          >
            <option value="">All Risk Levels</option>
            <option value="safe">Safe</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
          <select
            className="bg-card border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none cursor-pointer"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ListUsersStatus | "")}
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="blocked">Blocked</option>
            <option value="frozen">Frozen</option>
          </select>
        </div>

        {/* Table */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">User</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Mobile</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Risk</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(users ?? []).map((u) => (
                <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3">
                    <button className="flex items-center gap-3 hover:underline text-left" onClick={() => setLocation(`/admin/users/${u.id}`)}>
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0">
                        {u.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{u.name}</p>
                        <p className="text-xs text-muted-foreground">{u.email}</p>
                      </div>
                    </button>
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{u.mobile}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-semibold capitalize" style={{ backgroundColor: RISK_COLORS[u.riskLevel] + "20", color: RISK_COLORS[u.riskLevel] }}>
                      <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ backgroundColor: RISK_COLORS[u.riskLevel] }} />
                      {u.riskLevel} · {u.riskScore}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex text-xs px-2 py-0.5 rounded-full font-semibold capitalize" style={{ backgroundColor: STATUS_COLORS[u.status] + "20", color: STATUS_COLORS[u.status] }}>
                      {u.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {u.status === "active" ? (
                        <>
                          <button title="Block user" onClick={() => block({ userId: u.id }, { onSuccess: () => refetch() })} className="p-1.5 rounded hover:bg-red-100 text-red-500 transition-colors">
                            <Ban size={15} />
                          </button>
                          <button title="Freeze account" onClick={() => freeze({ userId: u.id }, { onSuccess: () => refetch() })} className="p-1.5 rounded hover:bg-blue-100 text-blue-500 transition-colors">
                            <Snowflake size={15} />
                          </button>
                        </>
                      ) : (
                        <button title="Unblock user" onClick={() => unblock({ userId: u.id }, { onSuccess: () => refetch() })} className="p-1.5 rounded hover:bg-green-100 text-green-500 transition-colors">
                          <Shield size={15} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(users ?? []).length === 0 && (
            <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
              <UserIcon size={32} />
              <p className="text-sm">No users found</p>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
