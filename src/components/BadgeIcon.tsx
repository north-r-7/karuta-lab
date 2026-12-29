import {
  Award,
  Crown,
  Flag,
  Flame,
  Layers,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import type { BadgeIconName } from '../data/poems';

interface BadgeIconProps {
  name: BadgeIconName;
  className?: string;
}

export function BadgeIcon({ name, className = 'w-4 h-4' }: BadgeIconProps) {
  switch (name) {
    case 'flag':
      return <Flag className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
  }
}
