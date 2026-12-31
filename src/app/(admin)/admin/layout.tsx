import { requireStaff } from "@/server/auth/guards";
import { AdminSidebar } from "@/components/admin/admin-sidebar";

export const instant = false;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireStaff();

  return (
    <div className="flex min-h-screen bg-background">
      <AdminSidebar
        adminName={user.name}
        adminEmail={user.email}
        adminRole={user.role}
      />
      <main className="flex-1 overflow-x-hidden p-6 font-sans lg:p-8">
        {children}
      </main>
    </div>
  );
}
