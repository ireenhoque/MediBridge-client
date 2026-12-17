import { Baby, Bone, Brain, HeartPulse, Sparkles, Stethoscope } from 'lucide-react';
import type { DemoDepartment } from '@/lib/demo-data';

interface DepartmentIconProps {
  iconName: DemoDepartment['iconName'];
  className?: string;
}

export function DepartmentIcon({ iconName, className = 'size-5' }: DepartmentIconProps) {
  switch (iconName) {
    case 'heart':
      return <HeartPulse className={className} />;
    case 'brain':
      return <Brain className={className} />;
    case 'baby':
      return <Baby className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'bone':
      return <Bone className={className} />;
    case 'stethoscope':
    default:
      return <Stethoscope className={className} />;
  }
}
