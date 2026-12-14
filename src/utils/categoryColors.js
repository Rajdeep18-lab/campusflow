import {
  Utensils,
  Coffee,
  UtensilsCrossed,
  ShoppingBag,
  Navigation,
  BookOpen,
  Home,
  Tag,
  Film,
  HeartPulse,
  GraduationCap,
  Wifi,
  Sparkles,
  MoreHorizontal,
  FolderHeart,
  Laptop,
  Car,
  Music,
  Dumbbell,
  Gift,
} from 'lucide-react';

/**
 * CampusFlow "Ledger & Margin" Category System
 * Category colors vary in hue AND lightness so color is never the sole differentiator.
 */
export const CATEGORIES = [
  { id: 'Mess',                label: 'Mess',                icon: UtensilsCrossed, light: '#4C9A6A', dark: '#67B986', short: 'MES' },
  { id: 'Canteen',             label: 'Canteen',             icon: Coffee,          light: '#C2762B', dark: '#DD944A', short: 'CAN' },
  { id: 'Food',                label: 'Food',                icon: Utensils,        light: '#A8450F', dark: '#E8A24A', short: 'FOD' },
  { id: 'Groceries',           label: 'Groceries',           icon: ShoppingBag,     light: '#B5516B', dark: '#D4738C', short: 'GRO' },
  { id: 'Travel',              label: 'Travel',              icon: Navigation,      light: '#3F7FBF', dark: '#66A3DF', short: 'TRV' },
  { id: 'Books & Stationery',  label: 'Books & Stationery',  icon: BookOpen,        light: '#7B5EA7', dark: '#9E82C9', short: 'BKS' },
  { id: 'Hostel Rent',         label: 'Hostel Rent',         icon: Home,            light: '#8A5A44', dark: '#B48269', short: 'HST' },
  { id: 'Shopping',            label: 'Shopping',            icon: Tag,             light: '#9E4B73', dark: '#C4739A', short: 'SHP' },
  { id: 'Entertainment',       label: 'Entertainment',       icon: Film,            light: '#6366A8', dark: '#8A8DC9', short: 'ENT' },
  { id: 'Health',              label: 'Health',              icon: HeartPulse,      light: '#B42318', dark: '#E5604F', short: 'HLT' },
  { id: 'Education',           label: 'Education',           icon: GraduationCap,   light: '#2E7D7B', dark: '#54A7A4', short: 'EDU' },
  { id: 'Recharge & Internet', label: 'Recharge & Internet', icon: Wifi,            light: '#3A7CA5', dark: '#64A4CC', short: 'NET' },
  { id: 'Personal Care',       label: 'Personal Care',       icon: Sparkles,        light: '#A6683C', dark: '#CC8D60', short: 'CAR' },
  { id: 'Other',               label: 'Other',               icon: MoreHorizontal,  light: '#787163', dark: '#A59E8E', short: 'OTH' },
];

export const PAYMENT_METHODS = [
  { id: 'UPI',          label: 'UPI' },
  { id: 'Cash',         label: 'Cash' },
  { id: 'Debit Card',   label: 'Debit Card' },
  { id: 'Credit Card',  label: 'Credit Card' },
  { id: 'Net Banking',  label: 'Net Banking' },
  { id: 'Other',        label: 'Other' },
];

export const CUSTOM_CATEGORY_ICONS = [
  { id: 'Tag',          label: 'Tag',       icon: Tag },
  { id: 'Utensils',     label: 'Food',      icon: Utensils },
  { id: 'Coffee',       label: 'Cafe',      icon: Coffee },
  { id: 'Laptop',       label: 'Tech',      icon: Laptop },
  { id: 'Car',          label: 'Ride',      icon: Car },
  { id: 'Music',        label: 'Music',     icon: Music },
  { id: 'Dumbbell',     label: 'Gym',       icon: Dumbbell },
  { id: 'Gift',         label: 'Gift',      icon: Gift },
  { id: 'FolderHeart',  label: 'Favorites', icon: FolderHeart },
  { id: 'Sparkles',     label: 'Special',   icon: Sparkles },
];

export const CUSTOM_CATEGORY_COLORS = [
  { light: '#A8450F', dark: '#E8A24A' },
  { light: '#4C9A6A', dark: '#67B986' },
  { light: '#3F7FBF', dark: '#66A3DF' },
  { light: '#7B5EA7', dark: '#9E82C9' },
  { light: '#B5516B', dark: '#D4738C' },
  { light: '#C2762B', dark: '#DD944A' },
  { light: '#2E7D7B', dark: '#54A7A4' },
  { light: '#8A5A44', dark: '#B48269' },
  { light: '#6366A8', dark: '#8A8DC9' },
  { light: '#B42318', dark: '#E5604F' },
];

export const normalizeCategoryName = (cat) => {
  if (!cat) return 'Other';
  const c = cat.trim().toLowerCase();
  if (c === 'books' || c === 'stationery') return 'Books & Stationery';
  if (c === 'hostel' || c === 'rent') return 'Hostel Rent';
  if (c === 'recharge' || c === 'internet' || c === 'wifi' || c === 'bills') return 'Recharge & Internet';
  if (c === 'others') return 'Other';
  if (c === 'transport' || c === 'metro' || c === 'bus' || c === 'auto' || c === 'cab') return 'Travel';
  return cat;
};

export const getCategoryColor = (categoryId, theme = 'light', customCategories = []) => {
  const normalized = normalizeCategoryName(categoryId).toLowerCase();

  const match = CATEGORIES.find(
    c => c.id.toLowerCase() === normalized || c.label.toLowerCase() === normalized
  );
  if (match) {
    return theme === 'dark' ? match.dark : match.light;
  }

  if (Array.isArray(customCategories)) {
    const customMatch = customCategories.find(
      c => (c.id && c.id.toLowerCase() === normalized) || (c.label && c.label.toLowerCase() === normalized)
    );
    if (customMatch) {
      return theme === 'dark' ? (customMatch.dark || '#67B986') : (customMatch.light || '#4C9A6A');
    }
  }

  const fallback = CATEGORIES[CATEGORIES.length - 1];
  return theme === 'dark' ? fallback.dark : fallback.light;
};

export const getCategoryIcon = (categoryId, customCategories = []) => {
  const normalized = normalizeCategoryName(categoryId).toLowerCase();

  const match = CATEGORIES.find(
    c => c.id.toLowerCase() === normalized || c.label.toLowerCase() === normalized
  );
  if (match) {
    return match.icon;
  }

  if (Array.isArray(customCategories)) {
    const customMatch = customCategories.find(
      c => (c.id && c.id.toLowerCase() === normalized) || (c.label && c.label.toLowerCase() === normalized)
    );
    if (customMatch && customMatch.iconName) {
      const found = CUSTOM_CATEGORY_ICONS.find(i => i.id === customMatch.iconName);
      if (found) return found.icon;
    }
  }

  return MoreHorizontal;
};
