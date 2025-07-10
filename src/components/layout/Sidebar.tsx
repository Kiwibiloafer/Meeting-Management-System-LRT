"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { getUserMenu } from '@/lib/api/menu';
import Image from 'next/image';
import {
  LayoutDashboard,
  Calendar,
  DoorOpen,
  CalendarPlus,
  Users,
  Wrench,
  MapPin,
  Settings,
  Building,
  Building2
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
    key: 'rooms',
    title: 'Rooms',
    href: '/rooms',
    icon: DoorOpen
  },
  {
    key: 'meeting rooms',
    title: 'Meeting Rooms',
    href: '/meeting-rooms',
    icon: Building2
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
    key: 'departments',
    title: 'Departments',
    href: '/departments',
    icon: Building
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
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 relative">
            <Image
              src="/default-room.png"
              alt="LRT Jabodebek Logo"
              fill
              className="object-contain"
            />
          </div>
          <span className="text-xl font-bold text-gray-900">MMS</span>
        </div>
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