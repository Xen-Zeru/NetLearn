import {
  Award,
  BookOpen,
  CalendarCheck,
  Cloud,
  Cpu,
  Crown,
  FileQuestion,
  Flame,
  GitBranch,
  Globe,
  GraduationCap,
  Layers,
  ListChecks,
  LogIn,
  LucideIcon,
  Map,
  Medal,
  Network,
  Route,
  Server,
  ShieldCheck,
  Split,
  Star,
  Target,
  Terminal,
  TrendingUp,
  Trophy,
  Wifi,
  Wrench,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  Award,
  BookOpen,
  CalendarCheck,
  Cloud,
  Cpu,
  Crown,
  FileQuestion,
  Flame,
  GitBranch,
  Globe,
  GraduationCap,
  Layers,
  ListChecks,
  LogIn,
  Map,
  Medal,
  Network,
  Route,
  Server,
  ShieldCheck,
  Split,
  Star,
  Target,
  Terminal,
  TrendingUp,
  Trophy,
  Wifi,
  Wrench,
};

interface AchievementIconProps {
  icon: string;
  className?: string;
}

/** Renders a Lucide icon by its string name stored on achievements/topics. */
export function AchievementIcon({ icon, className = 'h-5 w-5' }: AchievementIconProps) {
  const Icon = ICONS[icon] ?? Star;
  return <Icon className={className} />;
}
