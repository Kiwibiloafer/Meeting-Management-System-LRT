'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { getUserMenu } from '@/lib/api/menu';
import {
  Calendar,
  LayoutDashboard,
  Users,
  Building2,
  BookOpenCheck,
  Settings,
  Boxes,
} from 'lucide-react';

interface MenuItem {
  id_menu: number;
  menu: string;
  add_data: boolean;
  view_data: boolean;
  modify_data: boolean;
  remove_data: boolean;
}

const menuIcons: { [key: string]: any } = {
  dashboard: LayoutDashboard,
  users: Users,
  roles: Settings,
  rooms: Building2,
  meetings: Calendar,
  facilities: Boxes,
  locations: BookOpenCheck,
};

export function Sidebar() {
  const pathname = usePathname();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);

  useEffect(() => {
    fetchUserMenu();
  }, []);

  const fetchUserMenu = async () => {
    try {
      const data = await getUserMenu();
      setMenuItems(data);
    } catch (error) {
      console.error('Failed to fetch user menu:', error);
    }
  };

  return (
    <div className="pb-12 min-h-screen">
      <div className="space-y-4 py-4">
        <div className="px-3 py-2">
          <h2 className="mb-2 px-4 text-lg font-semibold">Navigation</h2>
          <div className="space-y-1">
            {menuItems.map((item) => {
              const Icon = menuIcons[item.menu.toLowerCase()] || LayoutDashboard;
              return (
                <Link key={item.id_menu} href={`/${item.menu.toLowerCase()}`}>
                  <Button
                    variant={
                      pathname?.startsWith(`/${item.menu.toLowerCase()}`)
                        ? 'secondary'
                        : 'ghost'
                    }
                    className={cn('w-full justify-start')}
                  >
                    {Icon && <Icon className="mr-2 h-4 w-4" />}
                    {item.menu.charAt(0).toUpperCase() + item.menu.slice(1)}
                  </Button>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
} 