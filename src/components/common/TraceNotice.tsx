import { AlertTriangle, Info, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TraceNoticeProps {
  type?: 'info' | 'warning' | 'security';
  message: string;
  className?: string;
}

const typeConfig = {
  info: {
    icon: Info,
    className: 'bg-info/8 border-info/20 text-info',
  },
  warning: {
    icon: AlertTriangle,
    className: 'bg-warning/8 border-warning/20 text-warning',
  },
  security: {
    icon: Shield,
    className: 'bg-primary/8 border-primary/20 text-primary',
  },
};

export function TraceNotice({ type = 'info', message, className }: TraceNoticeProps) {
  const config = typeConfig[type];
  const Icon = config.icon;

  return (
    <div className={cn(
      "flex items-center gap-3 px-4 py-3 rounded-md border text-sm",
      config.className,
      className
    )}>
      <Icon className="w-4 h-4 flex-shrink-0" />
      <span className="text-foreground">{message}</span>
    </div>
  );
}
