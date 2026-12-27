import { CheckCircle, Clock, Eye, MessageCircle, XCircle } from 'lucide-react';

const STATUS_CONFIG = {
  RECUE: {
    label: 'Reçue',
    icon: Clock,
    classes: 'bg-status-recue-bg text-status-recue-text',
  },
  EN_ETUDE: {
    label: 'En étude',
    icon: Eye,
    classes: 'bg-status-etude-bg text-status-etude-text',
  },
  ENTRETIEN: {
    label: 'Entretien',
    icon: MessageCircle,
    classes: 'bg-status-entretien-bg text-status-entretien-text',
  },
  ACCEPTEE: {
    label: 'Acceptée',
    icon: CheckCircle,
    classes: 'bg-status-acceptee-bg text-status-acceptee-text',
  },
  REFUSEE: {
    label: 'Refusée',
    icon: XCircle,
    classes: 'bg-status-refusee-bg text-status-refusee-text',
  },
};

// Pill badge displaying an application status with its icon and French label.
export default function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status];
  if (!config) {
    return null;
  }

  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${config.classes}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}
