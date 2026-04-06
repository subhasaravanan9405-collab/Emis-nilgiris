import { RiskCategory } from '@/types/emis';

const config: Record<RiskCategory, { bg: string; text: string; dot: string }> = {
  High: { bg: 'bg-danger/10', text: 'text-danger', dot: 'bg-danger' },
  Medium: { bg: 'bg-warning/10', text: 'text-warning', dot: 'bg-warning' },
  Low: { bg: 'bg-success/10', text: 'text-success', dot: 'bg-success' },
};

export const RiskBadge = ({ category, size = 'sm' }: { category: RiskCategory; size?: 'sm' | 'lg' }) => {
  const c = config[category];
  const sizeClasses = size === 'lg' ? 'px-3 py-1.5 text-sm' : 'px-2 py-0.5 text-xs';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${c.bg} ${c.text} ${sizeClasses}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${c.dot} ${category === 'High' ? 'animate-pulse-risk' : ''}`} />
      {category} Risk
    </span>
  );
};
