"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft } from 'lucide-react';
import { use } from 'react';

interface Room {
  id_room: number;
  name: string;
}

interface User {
  id_user: number;
  name: string;
  email: string;
}

interface Meeting {
  id_meeting: number;
  title: string;
  description: string;
  start_datetime: string;
  end_datetime: string;
  id_room: number;
  id_user: number;
  id_pic: number;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export default function EditMeetingPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    start_datetime: '',
    end_datetime: '',
    id_room: '',
    id_pic: '',
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/login');
          return;
        }

        // Fetch meeting data
        const meetingResponse = await fetch(`${API_BASE_URL}/meetings/${resolvedParams.id}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
        if (!meetingResponse.ok) {
          throw new Error('Failed to fetch meeting data');
        }
        const meetingData = await meetingResponse.json();

        // Format dates for datetime-local input
        const formatDate = (dateString: string) => {
          const date = new Date(dateString);
          return date.toISOString().slice(0, 16); // Format: YYYY-MM-DDTHH:mm
        };

        // Fetch rooms and users
        const [roomsRes, usersRes] = await Promise.all([
          fetch(`${API_BASE_URL}/rooms`, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          }),
          fetch(`${API_BASE_URL}/users`, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          }),
        ]);
        if (!roomsRes.ok || !usersRes.ok) {
          throw new Error('Failed to fetch form data');
        }
        const [roomsData, usersData] = await Promise.all([
          roomsRes.json(),
          usersRes.json(),
        ]);
        setRooms(roomsData);
        setUsers(usersData);
        setFormData({
          title: meetingData.title,
          description: meetingData.description,
          start_datetime: formatDate(meetingData.start_datetime),
          end_datetime: formatDate(meetingData.end_datetime),
          id_room: meetingData.id_room.toString(),
          id_pic: meetingData.id_pic.toString(),
        });
      } catch (error) {
        console.error('Error fetching data:', error);
        setError('Failed to load meeting data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [resolvedParams.id, router]);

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
      const response = await fetch(`${API_BASE_URL}/meetings/${resolvedParams.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update meeting');
      }
      alert('Meeting updated successfully');
      router.push('/meetings');
    } catch (error) {
      console.error('Error updating meeting:', error);
      setError(error instanceof Error ? error.message : 'Failed to update meeting');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-lg">Loading...</div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-red-500">{error}</div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex items-center mb-6">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="mr-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <h1 className="text-3xl font-bold">Edit Meeting</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="title" className="text-base">Title</Label>
              <Input
                id="title"
                name="title"
                type="text"
                value={formData.title}
                onChange={handleChange}
                required
                className="w-full mt-2"
              />
            </div>

            <div>
              <Label htmlFor="description" className="text-base">Description</Label>
              <Input
                id="description"
                name="description"
                type="text"
                value={formData.description}
                onChange={handleChange}
                required
                className="w-full mt-2"
              />
            </div>

            <div>
              <Label htmlFor="start_datetime" className="text-base">Start Time</Label>
              <Input
                id="start_datetime"
                name="start_datetime"
                type="datetime-local"
                value={formData.start_datetime}
                onChange={handleChange}
                required
                className="w-full mt-2"
              />
            </div>

            <div>
              <Label htmlFor="end_datetime" className="text-base">End Time</Label>
              <Input
                id="end_datetime"
                name="end_datetime"
                type="datetime-local"
                value={formData.end_datetime}
                onChange={handleChange}
                required
                className="w-full mt-2"
              />
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <Label htmlFor="id_room" className="text-base">Room</Label>
              <Select
                value={formData.id_room}
                onValueChange={(value) => handleSelectChange('id_room', value)}
              >
                <SelectTrigger className="w-full mt-2">
                  <SelectValue placeholder="Select room" />
                </SelectTrigger>
                <SelectContent>
                  {rooms.map((room) => (
                    <SelectItem key={room.id_room} value={room.id_room.toString()}>
                      {room.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="id_pic" className="text-base">PIC</Label>
              <Select
                value={formData.id_pic}
                onValueChange={(value) => handleSelectChange('id_pic', value)}
              >
                <SelectTrigger className="w-full mt-2">
                  <SelectValue placeholder="Select PIC" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((user) => (
                    <SelectItem key={user.id_user} value={user.id_user.toString()}>
                      {user.name} ({user.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex justify-end space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Updating...' : 'Update Meeting'}
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
} 