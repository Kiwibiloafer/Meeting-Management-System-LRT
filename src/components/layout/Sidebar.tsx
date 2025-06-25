"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Calendar,
  DoorOpen,
  CalendarPlus,
  Users,
  Wrench,
  MapPin
} from 'lucide-react';

const navItems = [
  {
    title: 'Dashboard Home',
    href: '/dashboard',
    icon: LayoutDashboard
  },
  {
    title: 'Meetings',
    href: '/meetings',
    icon: Calendar
  },
  {
    title: 'Meeting Approval',
    href: '/meetings/unconfirmed',
    icon: CalendarPlus
  },
  {
    title: 'Meeting Rooms',
    href: '/meeting-rooms',
    icon: DoorOpen
  },
  {
    title: 'Facilities',
    href: '/facilities',
    icon: Wrench
  },
  {
    title: 'Locations',
    href: '/locations',
    icon: MapPin
  },
  {
    title: 'Book Meeting',
    href: '/book-meeting',
    icon: CalendarPlus
  },
  {
    title: 'Users',
    href: '/users',
    icon: Users
  }
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <div className="w-64 h-screen bg-white border-r">
      <div className="p-6">
        <h1 className="text-2xl font-bold">Book Meet</h1>
      </div>
      <nav className="space-y-1 px-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center px-3 py-2 text-sm font-medium rounded-md",
                isActive
                  ? "bg-gray-100 text-gray-900"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              <Icon className="mr-3 h-5 w-5" />
              {item.title}
            </Link>
          );
        })}
      </nav>
    </div>
  );
} 