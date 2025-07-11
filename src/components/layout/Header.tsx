"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { 
  ChevronDown, 
  LogOut, 
  User 
} from 'lucide-react';
import Image from 'next/image';

interface UserData {
  name: string;
  role_name: string;
  id_images?: number;
  profileImageUrl?: string;
}

export function Header() {
  const router = useRouter();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/login');
          return;
        }

        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/auth/profile`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const data = await response.json();
          console.log('Profile data:', data); // Debug log
          setUserData({
            name: data.name,
            role_name: data.role?.role_name || 'User',
            id_images: data.id_images,
            profileImageUrl: data.id_images ? `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/images/${data.id_images}` : undefined,
          });
        } else {
          console.error('Failed to fetch profile:', response.status);
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      }
    };

    fetchUserData();
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/login');
  };

  const handleImageError = () => {
    setImageError(true);
  };

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-end">
        {/* Right side - User profile dropdown */}
        <div className="relative">
          <Button
            variant="outline"
            className="flex items-center space-x-2 px-4 py-2"
            onClick={() => setShowDropdown(!showDropdown)}
          >
            <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden">
              {userData?.profileImageUrl && !imageError ? (
                <Image
                  src={userData.profileImageUrl}
                  alt="Profile"
                  width={32}
                  height={32}
                  className="rounded-full object-cover"
                  unoptimized
                  onError={handleImageError}
                />
              ) : (
                <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                  <User className="w-4 h-4 text-gray-600" />
                </div>
              )}
            </div>
            <div className="text-left">
              <div className="text-sm font-medium text-gray-900">
                {userData?.name || 'Loading...'}
              </div>
              <div className="text-xs text-gray-500">
                {userData?.role_name || 'User'}
              </div>
            </div>
            <ChevronDown className="w-4 h-4 text-gray-500" />
          </Button>

          {/* Dropdown menu */}
          {showDropdown && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg border border-gray-200 z-50">
              <div className="py-1">
                <Button
                  variant="ghost"
                  className="w-full justify-start px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  onClick={handleLogout}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Click outside to close dropdown */}
      {showDropdown && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => setShowDropdown(false)}
        />
      )}
    </header>
  );
} 