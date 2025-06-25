"use client";

import { Users, MapPin, Wifi } from 'lucide-react';

interface RoomCardProps {
  name: string;
  capacity: number;
  location: string; // location name
  facilities: string;
}

export function RoomCard({
  name,
  capacity,
  location,
  facilities,
}: RoomCardProps) {
  return (
    <div className="bg-white rounded-lg shadow p-4 space-y-3">
      <h3 className="font-semibold text-lg">{name}</h3>
      <div className="space-y-2">
        <div className="flex items-center text-sm text-gray-500">
          <Users className="w-4 h-4 mr-2" />
          Capacity: {capacity} people
        </div>
        <div className="flex items-center text-sm text-gray-500">
          <MapPin className="w-4 h-4 mr-2" />
          {location}
        </div>
        <div className="flex items-center text-sm text-gray-500">
          <Wifi className="w-4 h-4 mr-2" />
          {facilities}
        </div>
      </div>
    </div>
  );
} 