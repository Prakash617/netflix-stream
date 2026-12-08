import { getAllUsers, toAdminUserSummary } from "@/lib/store";
import { UsersTableClient } from "@/components/admin/UsersTableClient";

export const dynamic = "force-dynamic";

export default function AdminUsersPage() {
  const users = getAllUsers().map(toAdminUserSummary);
  return <UsersTableClient initialUsers={users} />;
}
