import type { Metadata } from 'next';
import { FeedbackManager } from '@/components/feedback-manager';
import { RoleGuard } from '@/components/role-guard';
import { STAFF_ROLES } from '@/lib/auth/roles';

export const metadata: Metadata = { title: 'Quejas y sugerencias' };

export default function QuejasPage() {
  return (
    <RoleGuard allowedRoles={STAFF_ROLES}>
      <FeedbackManager />
    </RoleGuard>
  );
}
