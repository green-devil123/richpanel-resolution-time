import { CalendarClock, Timer, type LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  {
    to: '/schedules',
    label: 'Schedules',
    description: 'Manage agent working schedules, timezones, and assignments.',
    icon: CalendarClock,
  },
  {
    to: '/reports',
    label: 'Reports',
    description: 'Calculate business-hours resolution time for a ticket.',
    icon: Timer,
  },
];
