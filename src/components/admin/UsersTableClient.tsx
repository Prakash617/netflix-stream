"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Crown,
  Loader2,
  Pencil,
  Search,
  Shield,
  Trash2,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import type { AdminUserSummary, UserProfile } from "@/types";

interface UsersTableClientProps {
  initialUsers: AdminUserSummary[];
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function UsersTableClient({ initialUsers }: UsersTableClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [users, setUsers] = useState<AdminUserSummary[]>(initialUsers);
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState<
    "all" | "Ultra HD 4K" | "Standard"
  >("all");

  const [editingUser, setEditingUser] = useState<AdminUserSummary | null>(null);
  const [selectedPlan, setSelectedPlan] =
    useState<UserProfile["plan"]>("Ultra HD 4K");
  const [savingPlan, setSavingPlan] = useState(false);

  const [deletingUser, setDeletingUser] = useState<AdminUserSummary | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((user) => {
      if (planFilter !== "all" && user.plan !== planFilter) return false;
      if (!q) return true;
      return [user.id, user.name, user.email, user.plan]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [users, search, planFilter]);

  const openEditPlan = (user: AdminUserSummary) => {
    setEditingUser(user);
    setSelectedPlan(user.plan);
  };

  const handleSavePlan = async () => {
    if (!editingUser) return;
    setSavingPlan(true);
    try {
      const res = await fetch(
        `/api/admin/users/${encodeURIComponent(editingUser.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ plan: selectedPlan }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Update failed",
          description: data.error || "Could not update subscription plan.",
          variant: "destructive",
        });
        return;
      }

      setUsers((prev) =>
        prev.map((u) => (u.id === editingUser.id ? data.user : u))
      );
      toast({
        title: "Plan updated",
        description: `${editingUser.name} is now on the ${selectedPlan} plan.`,
      });
      setEditingUser(null);
      router.refresh();
    } finally {
      setSavingPlan(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deletingUser) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/admin/users/${encodeURIComponent(deletingUser.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({
          title: "Delete failed",
          description: data.error || "Could not delete user.",
          variant: "destructive",
        });
        return;
      }

      setUsers((prev) => prev.filter((u) => u.id !== deletingUser.id));
      toast({
        title: "User deleted",
        description: `${deletingUser.name} (${deletingUser.email}) was removed.`,
      });
      setDeletingUser(null);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  const ultraCount = users.filter((u) => u.plan === "Ultra HD 4K").length;
  const standardCount = users.filter((u) => u.plan === "Standard").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            User Management
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Manage registered StreamFlix accounts, subscription plans, and saved watchlists.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge className="bg-[#e50914]/15 text-[#ff4d56] border border-[#e50914]/30 hover:bg-[#e50914]/15 py-1 px-3">
            <Crown className="mr-1.5 h-3.5 w-3.5" />
            {ultraCount} Ultra HD 4K
          </Badge>
          <Badge
            variant="secondary"
            className="bg-white/5 text-zinc-300 border border-white/10 py-1 px-3"
          >
            <Users className="mr-1.5 h-3.5 w-3.5" />
            {standardCount} Standard
          </Badge>
        </div>
      </div>

      {/* Filters */}
      <Card className="bg-[#141414] border-white/10">
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by user ID, name, or email..."
              className="pl-9 bg-[#0a0a0c] border-white/10 text-white placeholder:text-zinc-500"
            />
          </div>

          <div className="flex items-center gap-2">
            {(["all", "Ultra HD 4K", "Standard"] as const).map((plan) => (
              <Button
                key={plan}
                type="button"
                size="sm"
                variant={planFilter === plan ? "default" : "outline"}
                onClick={() => setPlanFilter(plan)}
                className={
                  planFilter === plan
                    ? "bg-[#e50914] hover:bg-[#f6121d] text-white"
                    : "border-white/10 bg-[#0a0a0c] text-zinc-300 hover:bg-white/10 hover:text-white"
                }
              >
                {plan === "all" ? "All Plans" : plan}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card className="bg-[#141414] border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-[#0a0a0c]/80 text-[11px] uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-4 py-3.5 font-semibold">ID</th>
                <th className="px-4 py-3.5 font-semibold">Name</th>
                <th className="px-4 py-3.5 font-semibold">Email</th>
                <th className="px-4 py-3.5 font-semibold">Plan</th>
                <th className="px-4 py-3.5 font-semibold">Created At</th>
                <th className="px-4 py-3.5 font-semibold text-center">
                  Watchlist
                </th>
                <th className="px-4 py-3.5 font-semibold text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-sm text-zinc-500"
                  >
                    No users match your search criteria.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const initials = user.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="px-4 py-3.5 font-mono text-xs text-zinc-500 max-w-[140px] truncate">
                        {user.id}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                            style={{
                              backgroundColor: user.avatarColor || "#e50914",
                            }}
                          >
                            {initials}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-white">
                              {user.name}
                            </span>
                            {user.isAdmin && (
                              <Badge className="bg-[#e50914]/20 text-[#ff4d56] border border-[#e50914]/40 hover:bg-[#e50914]/20 text-[10px] px-1.5 py-0 gap-1">
                                <Shield className="h-2.5 w-2.5" />
                                Admin
                              </Badge>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-zinc-300">
                        {user.email}
                      </td>
                      <td className="px-4 py-3.5">
                        {user.plan === "Ultra HD 4K" ? (
                          <Badge className="bg-[#e50914]/15 text-[#ff4d56] border border-[#e50914]/30 hover:bg-[#e50914]/15">
                            Ultra HD 4K
                          </Badge>
                        ) : (
                          <Badge
                            variant="secondary"
                            className="bg-white/10 text-zinc-200 border border-white/10 hover:bg-white/10"
                          >
                            Standard
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-zinc-400 whitespace-nowrap">
                        {formatDate(user.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-2.5 py-0.5 text-xs font-medium text-zinc-200">
                          <Bookmark className="h-3 w-3 text-[#e50914]" />
                          {user.watchlistCount}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEditPlan(user)}
                            className="h-8 border-white/10 bg-white/5 text-zinc-200 hover:bg-white/15 hover:text-white"
                          >
                            <Pencil className="mr-1.5 h-3.5 w-3.5" />
                            Edit Plan
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={user.isAdmin}
                            title={
                              user.isAdmin
                                ? "Cannot delete primary admin account"
                                : "Delete user"
                            }
                            onClick={() => setDeletingUser(user)}
                            className="h-8 border-red-500/20 bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:text-red-300 disabled:opacity-40"
                          >
                            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Edit Plan Dialog */}
      <Dialog
        open={Boolean(editingUser)}
        onOpenChange={(open) => {
          if (!open && !savingPlan) setEditingUser(null);
        }}
      >
        <DialogContent className="bg-[#141414] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>Edit Subscription Plan</DialogTitle>
            <DialogDescription className="text-zinc-400">
              Update the streaming plan for{" "}
              <span className="font-semibold text-white">
                {editingUser?.name}
              </span>{" "}
              ({editingUser?.email}).
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 gap-3 py-2 sm:grid-cols-2">
            {(["Standard", "Ultra HD 4K"] as const).map((plan) => {
              const active = selectedPlan === plan;
              return (
                <button
                  key={plan}
                  type="button"
                  onClick={() => setSelectedPlan(plan)}
                  className={`rounded-lg border p-4 text-left transition-all ${
                    active
                      ? "border-[#e50914] bg-[#e50914]/15"
                      : "border-white/10 bg-[#0a0a0c] hover:border-white/25"
                  }`}
                >
                  <p className="text-sm font-bold text-white">{plan}</p>
                  <p className="mt-1 text-xs text-zinc-400">
                    {plan === "Ultra HD 4K"
                      ? "4K HDR + Spatial Audio on 4 devices"
                      : "Full HD 1080p streaming on 2 devices"}
                  </p>
                </button>
              );
            })}
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={savingPlan}
              onClick={() => setEditingUser(null)}
              className="border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={savingPlan}
              onClick={handleSavePlan}
              className="bg-[#e50914] hover:bg-[#f6121d] text-white"
            >
              {savingPlan && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Plan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete User Confirmation Dialog */}
      <Dialog
        open={Boolean(deletingUser)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeletingUser(null);
        }}
      >
        <DialogContent className="bg-[#141414] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>Delete User Account</DialogTitle>
            <DialogDescription className="text-zinc-400">
              Permanently remove{" "}
              <span className="font-semibold text-white">
                {deletingUser?.name}
              </span>{" "}
              ({deletingUser?.email}) along with their watchlist and watch history?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => setDeletingUser(null)}
              className="border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={deleting}
              onClick={handleDeleteUser}
              className="bg-[#e50914] hover:bg-[#f6121d] text-white"
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
