"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { getUserMenu } from '@/lib/api/menu';
import {
  LayoutDashboard,
  Calendar,
  DoorOpen,
  CalendarPlus,
  Users,
  Wrench,
  MapPin,
  Settings,
} from 'lucide-react';

const navItems = [
  {
    key: 'dashboard',
    title: 'Dashboard Home',
    href: '/dashboard',
    icon: LayoutDashboard
  },
  {
    key: 'meetings',
    title: 'Meetings',
    href: '/meetings',
    icon: Calendar
  },
  {
    key: 'meeting approval',
    title: 'Meeting Approval',
    href: '/meetings/unconfirmed',
    icon: CalendarPlus
  },
  {
    key: 'meeting rooms',
    title: 'Meeting Rooms',
    href: '/meeting-rooms',
    icon: DoorOpen
  },
  {
    key: 'facilities',
    title: 'Facilities',
    href: '/facilities',
    icon: Wrench
  },
  {
    key: 'locations',
    title: 'Locations',
    href: '/locations',
    icon: MapPin
  },
  {
    key: 'book meeting',
    title: 'Book Meeting',
    href: '/book-meeting',
    icon: CalendarPlus
  },
  {
    key: 'users',
    title: 'Users',
    href: '/users',
    icon: Users
  },
  {
    key: 'roles',
    title: 'Roles',
    href: '/roles',
    icon: Settings
  }
];

export function Sidebar() {
  const pathname = usePathname();
  const [allowedMenus, setAllowedMenus] = useState<string[]>([]);

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        const data = await getUserMenu();
        setAllowedMenus(data.map((item: any) => item.menu.toLowerCase()));
      } catch (e) {
        setAllowedMenus([]); // fallback: no menu
      }
    };
    fetchMenu();
  }, []);

  // Filter navItems sesuai permission
  const filteredNavItems = navItems.filter(item =>
    allowedMenus.includes(item.key)
  );

  return (
    <div className="w-64 h-screen bg-white border-r">
      <div className="p-6">
        <h1 className="text-2xl font-bold">Book Meet</h1>
      </div>
      <nav className="space-y-1 px-3">
        {filteredNavItems.map((item) => {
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