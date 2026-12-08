import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { findUserById, toPublicUser } from "@/lib/store";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import type { UserProfile } from "@/types";

export const dynamic = "force-dynamic";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = getAdminSession();
  if (!session) {
    redirect("/login?redirect=/admin");
  }

  const stored = findUserById(session.userId);
  const adminUser: UserProfile = stored
    ? toPublicUser(stored)
    : {
        id: session.userId,
        name: "StreamFlix Admin",
        email: session.email,
        avatarColor: "#e50914",
        plan: "Ultra HD 4K",
        createdAt: new Date().toISOString(),
      };

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-white">
      <AdminSidebar adminUser={adminUser} />
      <div className="flex min-h-screen flex-col lg:pl-64">
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
