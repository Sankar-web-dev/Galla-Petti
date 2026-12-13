import React from 'react';
import {
  Award,
  Banknote,
  BookOpen,
  Briefcase,
  Building2,
  Car,
  CircleDot,
  CircleEllipsis,
  Coins,
  CreditCard,
  Dumbbell,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  Plane,
  QrCode,
  Receipt,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Users,
  Utensils,
  Wallet,
  WalletCards,
  type LucideProps,
} from 'lucide-react-native';

const ICON_MAP: Record<string, React.ComponentType<LucideProps>> = {
  Utensils,
  Car,
  ShoppingBag,
  Film,
  GraduationCap,
  HeartPulse,
  Users,
  Receipt,
  Smartphone,
  Home,
  ShoppingCart,
  Sparkles,
  Coffee: Utensils,
  Plane,
  BookOpen,
  Dumbbell,
  Briefcase,
  Laptop,
  Building2,
  Gift,
  Award,
  RotateCcw,
  Coins,
  CircleEllipsis,
  Banknote,
  QrCode,
  CreditCard,
  WalletCards,
  Landmark,
  Wallet,
};

interface DynamicIconProps {
  name: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export function DynamicIcon({
  name,
  size = 20,
  color = '#0F172A',
  strokeWidth = 2,
}: DynamicIconProps) {
  const IconComponent = ICON_MAP[name] ?? CircleDot;
  return <IconComponent size={size} color={color} strokeWidth={strokeWidth} />;
}
