import type { CardCategory } from '@bunker/shared';
import {
  Backpack,
  Briefcase,
  Compass,
  Dna,
  FileWarning,
  HeartPulse,
  Zap,
} from 'lucide-react';

interface CategoryIconProps {
  category: CardCategory;
  className?: string;
}

export function CategoryIcon({
  category,
  className = 'w-4 h-4',
}: CategoryIconProps) {
  switch (category) {
    case 'kasb':
      return <Briefcase className={className} />;
    case 'biologiya':
      return <Dna className={className} />;
    case 'sogliq':
      return <HeartPulse className={className} />;
    case 'xobbi':
      return <Compass className={className} />;
    case 'bagaj':
      return <Backpack className={className} />;
    case 'fakt':
      return <FileWarning className={className} />;
    case 'maxsus':
      return <Zap className={className} />;
  }
}
