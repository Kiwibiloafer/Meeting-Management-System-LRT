"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from 'date-fns';

interface Room {
  id: number;
  name: string;
  capacity: number;
  status: string;
}

interface User {
  id: number;
  name: string;
  email: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export default function BookMeetingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [availableRooms, setAvailableRooms] = useState<Room[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedAttendees, setSelectedAttendees] = useState<number[]>([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    start_datetime: '',
    end_datetime: '',
    id_room: '',
  });

  // Fetch available rooms based on selected datetime
  const fetchAvailableRooms = async (start: string, end: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      const response = await fetch(
        `${API_BASE_URL}/rooms/available?start=${start}&end=${end}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch available rooms');
      }

      const data = await response.json();
      setAvailableRooms(data);
    } catch (error) {
      console.error('Error fetching available rooms:', error);
      setError('Failed to fetch available rooms');
    }
  };

  // Fetch users for attendee selection
  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/users`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch users');
      }

      const data = await response.json();
      setUsers(data);
    } catch (error) {
      console.error('Error fetching users:', error);
      setError('Failed to fetch users');
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Handle datetime change
  const handleDateTimeChange = (field: 'start_datetime' | 'end_datetime', value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
      id_room: '' // Reset room selection when datetime changes
    }));

    // If both start and end datetime are set, fetch available rooms
    if (field === 'start_datetime' && formData.end_datetime) {
      fetchAvailableRooms(value, formData.end_datetime);
    } else if (field === 'end_datetime' && formData.start_datetime) {
      fetchAvailableRooms(formData.start_datetime, value);
    }
  };

  // Handle attendee selection
  const handleAttendeeChange = (userId: number) => {
    setSelectedAttendees(prev => {
      if (prev.includes(userId)) {
        return prev.filter(id => id !== userId);
      }
      return [...prev, userId];
    });
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      // Get user ID from token
      const tokenData = JSON.parse(atob(token.split('.')[1]));
      const userId = tokenData.id;

      // Create meeting
      const meetingResponse = await fetch(`${API_BASE_URL}/meetings`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          id_room: parseInt(formData.id_room),
          pic_id: userId
        }),
      });

      if (!meetingResponse.ok) {
        const errorData = await meetingResponse.json();
        throw new Error(errorData.error || 'Failed to create meeting');
      }

      const meetingData = await meetingResponse.json();

      // Add attendees
      if (selectedAttendees.length > 0) {
        const attendeesResponse = await fetch(`${API_BASE_URL}/meetings/${meetingData.id}/attendees`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            attendees: selectedAttendees,
          }),
        });

        if (!attendeesResponse.ok) {
          throw new Error('Failed to add attendees');
        }
      }

      // Redirect to meeting schedule page
      router.push('/meeting-schedule');
    } catch (error) {
      console.error('Error creating meeting:', error);
      setError(error instanceof Error ? error.message : 'Failed to create meeting');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto p-6">
        <h1 className="text-2xl font-bold mb-6">Book a Meeting</h1>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Meeting Title</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                required
              />
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="start_datetime">Start Date & Time</Label>
                <Input
                  id="start_datetime"
                  type="datetime-local"
                  value={formData.start_datetime}
                  onChange={(e) => handleDateTimeChange('start_datetime', e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="end_datetime">End Date & Time</Label>
                <Input
                  id="end_datetime"
                  type="datetime-local"
                  value={formData.end_datetime}
                  onChange={(e) => handleDateTimeChange('end_datetime', e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="room">Room</Label>
              <Select
                value={formData.id_room}
                onValueChange={(value) => setFormData(prev => ({ ...prev, id_room: value }))}
                disabled={!formData.start_datetime || !formData.end_datetime}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a room" />
                </SelectTrigger>
                <SelectContent>
                  {availableRooms.map((room) => (
                    <SelectItem key={room.id} value={room.id.toString()}>
                      {room.name} (Capacity: {room.capacity})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!formData.start_datetime || !formData.end_datetime ? (
                <p className="text-sm text-gray-500 mt-1">
                  Please select start and end time first to see available rooms
                </p>
              ) : null}
            </div>

            <div>
              <Label>Attendees</Label>
              <div className="mt-2 space-y-2">
                {users.map((user) => (
                  <div key={user.id} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id={`user-${user.id}`}
                      checked={selectedAttendees.includes(user.id)}
                      onChange={() => handleAttendeeChange(user.id)}
                      className="rounded border-gray-300"
                    />
                    <label htmlFor={`user-${user.id}`}>
                      {user.name} ({user.email})
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div className="text-red-500 text-sm">{error}</div>
          )}

          <div className="flex justify-end space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push('/meeting-schedule')}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading || !formData.id_room}
            >
              {loading ? 'Creating...' : 'Create Meeting'}
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
} 