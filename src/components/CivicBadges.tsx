import { ComplaintStatus, UrgencyLevel } from '../../shared/civic';
import { Badge } from '@/components/ui/badge';
import { formatStatusLabel } from '@/lib/utils';

export function PriorityBadge({ urgency }: { urgency: UrgencyLevel }) {
  const styles: Record<UrgencyLevel, { variant: 'green' | 'blue' | 'orange' | 'red'; dot: string }> = {
    LOW: { variant: 'green', dot: 'bg-emerald-600' },
    MEDIUM: { variant: 'blue', dot: 'bg-blue-600' },
    HIGH: { variant: 'orange', dot: 'bg-orange-600' },
    CRITICAL: { variant: 'red', dot: 'bg-red-600' },
  };
  const cfg = styles[urgency] || styles.MEDIUM;

  return (
    <Badge variant={cfg.variant} className="font-semibold">
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {urgency}
    </Badge>
  );
}

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  const map: Record<ComplaintStatus, 'secondary' | 'blue' | 'amber' | 'saffron' | 'green'> = {
    SUBMITTED: 'secondary',
    AI_ANALYZED: 'blue',
    REVIEW_PENDING: 'amber',
    ASSIGNED: 'saffron',
    IN_PROGRESS: 'blue',
    RESOLVED: 'green',
  };

  return <Badge variant={map[status] || 'secondary'}>{formatStatusLabel(status)}</Badge>;
}

export function RecordSourceBadge({ isDemo }: { isDemo: boolean }) {
  if (isDemo) {
    return (
      <Badge variant="secondary" className="text-[11px] font-medium">
        Demo Record
      </Badge>
    );
  }
  return (
    <Badge variant="saffron" className="text-[11px] font-semibold">
      Portal Submitted
    </Badge>
  );
}
