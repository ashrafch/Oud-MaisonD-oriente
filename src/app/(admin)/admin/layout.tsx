import { AdminNav } from '@/components/admin/admin-nav';
import { Toast } from '@/components/storefront/toast';
import { isAdminAuthEnabled, requireAdminSession } from '@/lib/admin/auth';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminSession();

  return (
    <div className="min-h-screen bg-[#f7f3ed]">
      <AdminNav name={admin.fullName ?? admin.email} isSuperAdmin={admin.role === 'super_admin'} authDisabled={!isAdminAuthEnabled()} />
      <main className="lg:pl-60">
        <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-8 sm:py-8">{children}</div>
      </main>
      <Toast />
    </div>
  );
}
