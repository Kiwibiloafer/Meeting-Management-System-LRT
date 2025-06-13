"use client";

import { Calendar, Clock, MapPin, User } from 'lucide-react';
import { format } from 'date-fns';

interface MeetingCardProps {
  title: string;
  description: string;
  startDatetime: string;
  endDatetime: string;
  roomName: string;
  organizerEmail: string;
}

export function MeetingCard({
  title,
  description,
  startDatetime,
  endDatetime,
  roomName,
  organizerEmail,
}: MeetingCardProps) {
  return (
    <div className="bg-white rounded-lg shadow p-4 space-y-3">
      <h3 className="font-semibold text-lg">{title}</h3>
      <p className="text-gray-600 text-sm">{description}</p>
      <div className="space-y-2">
        <div className="flex items-center text-sm text-gray-500">
          <Calendar className="w-4 h-4 mr-2" />
          {format(new Date(startDatetime), 'MMM dd, yyyy')}
        </div>
        <div className="flex items-center text-sm text-gray-500">
          <Clock className="w-4 h-4 mr-2" />
          {format(new Date(startDatetime), 'HH:mm')} - {format(new Date(endDatetime), 'HH:mm')}
        </div>
        <div className="flex items-center text-sm text-gray-500">
          <MapPin className="w-4 h-4 mr-2" />
          {roomName}
        </div>
        <div className="flex items-center text-sm text-gray-500">
          <User className="w-4 h-4 mr-2" />
          {organizerEmail}
        </div>
      </div>
    </div>
  );
} 