import { Sparkles } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ROLE_LABELS } from '../utils/constants';
import Badge from '../components/ui/Badge';
import Card from '../components/ui/Card';
import PageHeader from '../components/ui/PageHeader';

export function Dashboard() {
  const { user } = useAuth();
  const roleLabel = ROLE_LABELS[user?.role] || user?.role;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.name || 'there'}`}
        description="Your Contract Tracker workspace is ready."
        action={
          <Badge variant={user?.role === 'freelancer' ? 'primary' : 'info'}>
            {roleLabel}
          </Badge>
        }
      />

      <Card className="border-indigo-100 bg-gradient-to-br from-white to-indigo-50/40">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold text-slate-900">
              Full dashboard arrives in the next phase
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Phase 8 will connect your contract stats, upcoming milestone deadlines,
              pending approvals, and recent activity feed right here.
            </p>
            <p className="pt-1 text-xs text-slate-500">
              Signed in as <span className="font-medium text-slate-700">{user?.email}</span>
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default Dashboard;
