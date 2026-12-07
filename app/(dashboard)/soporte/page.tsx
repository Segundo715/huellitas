import type { Metadata } from 'next';
import { RoleGuard } from '@/components/role-guard';
import { SupportManager } from '@/components/support-manager';
import { STAFF_ROLES } from '@/lib/auth/roles';

export const metadata: Metadata = { title: 'Soporte · Denuncias' };

// Solo admin y operador, igual que las funciones mod_* de la base (is_moderator).
export default function SoportePage() {
  return (
    <RoleGuard allowedRoles={STAFF_ROLES}>
      <SupportManager />
    </RoleGuard>
  );
}
