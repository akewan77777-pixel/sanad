import { BarChart3 } from './icons/BarChart3';
import { BookOpen } from './icons/BookOpen';
import { Briefcase } from './icons/Briefcase';
import { Calculator } from './icons/Calculator';
import { Coins } from './icons/Coins';
import { Globe2 } from './icons/Globe2';
import { Landmark } from './icons/Landmark';
import { LineChart } from './icons/LineChart';
import { PieChart } from './icons/PieChart';
import { Receipt } from './icons/Receipt';
import { Scale } from './icons/Scale';
import { Sigma } from './icons/Sigma';
import { TrendingUp } from './icons/TrendingUp';
import { Users } from './icons/Users';
const map = {
  calculator: Calculator,
  'trending-up': TrendingUp,
  'bar-chart': BarChart3,
  'line-chart': LineChart,
  'pie-chart': PieChart,
  briefcase: Briefcase,
  scale: Scale,
  globe: Globe2,
  landmark: Landmark,
  receipt: Receipt,
  sigma: Sigma,
  users: Users,
  coins: Coins,
  book: BookOpen,
} as const;

export type SubjectIconKey = keyof typeof map;

export function SubjectIcon({ name, className, strokeWidth = 1.5 }: { name: string; className?: string; strokeWidth?: number }) {
  const Icon = map[(name as SubjectIconKey) in map ? (name as SubjectIconKey) : 'book'];
  return <Icon className={className} strokeWidth={strokeWidth} />;
}

export const subjectIconKeys = Object.keys(map);
