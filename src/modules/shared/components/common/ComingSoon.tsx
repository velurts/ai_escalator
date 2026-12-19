import { Clock } from 'lucide-react';
import { EmptyState } from './EmptyState';

interface ComingSoonProps {
  title: string;
  description?: string;
}

export function ComingSoon({
  title,
  description = 'This section is coming soon.',
}: ComingSoonProps) {
  return (
    <EmptyState
      icon={<Clock className="h-5 w-5" />}
      title={title}
      description={description}
    />
  );
}
