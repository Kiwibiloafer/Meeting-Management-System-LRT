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
import { format, addMinutes, format as formatDate, setHours, setMinutes } from 'date-fns';

interface Room {
  id_room: number;
  name: string;
  capacity: number;
  status: string;
}

interface User {
  id_user: number;
  name: string;
  email: string;
}

interface Meeting {
  id_meeting: number;
  id_room: number;
  start_datetime: string;
  end_datetime: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export default function BookMeetingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [availableRooms, setAvailableRooms] = useState<Room[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    start_datetime: '',
    end_datetime: '',
    id_room: '',
    id_pic: '',
  });
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [allRooms, setAllRooms] = useState<Room[]>([]);
  const [roomMeetings, setRoomMeetings] = useState<Record<number, Meeting[]>>({});

  // Helper: generate 24h time options (00:00 - 23:30, interval 30m)
  const generateTimeOptions = () => {
    const options: string[] = [];
    for (let h = 0; h < 24; h++) {
      for (let m = 0; m < 60; m += 30) {
        const hour = h.toString().padStart(2, '0');
        const min = m.toString().padStart(2, '0');
        options.push(`${hour}:${min}`);
      }
    }
    return options;
  };
  const timeOptions = generateTimeOptions();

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

  // Fetch all rooms (not just available)
  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/login');
          return;
        }
        const response = await fetch(`${API_BASE_URL}/rooms`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!response.ok) throw new Error('Failed to fetch rooms');
        const data = await response.json();
        setAllRooms(data);
      } catch (error) {
        setError('Failed to fetch rooms');
      }
    };
    fetchRooms();
  }, [router]);

  // Update formData when date/startTime/endTime berubah
  useEffect(() => {
    if (date && startTime && endTime) {
      const start = `${date}T${startTime}`;
      const end = `${date}T${endTime}`;
      setFormData(prev => ({ ...prev, start_datetime: start, end_datetime: end, id_room: '' }));
      fetchAvailableRooms(start, end);
    }
  }, [date, startTime, endTime]);

  // Fetch users on component mount
  useEffect(() => {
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

    fetchUsers();
  }, [router]);

  // Fetch meetings for all rooms on selected date
  useEffect(() => {
    const fetchMeetingsForRooms = async () => {
      if (!date) return;
      try {
        const token = localStorage.getItem('token');
        if (!token) return;
        // Ambil semua meeting pada tanggal itu
        const response = await fetch(`${API_BASE_URL}/meetings/by-date?date=${date}`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!response.ok) return;
        const data: Meeting[] = await response.json();
        // Filter hanya yang tanggalnya sama (sebenarnya sudah difilter di backend)
        const meetingsByRoom: Record<number, Meeting[]> = {};
        data.forEach(mtg => {
          if (!meetingsByRoom[mtg.id_room]) meetingsByRoom[mtg.id_room] = [];
          meetingsByRoom[mtg.id_room].push(mtg);
        });
        setRoomMeetings(meetingsByRoom);
      } catch {}
    };
    fetchMeetingsForRooms();
  }, [date]);

  // Helper: Menampilkan jadwal ruangan dengan warna
  function getRoomSchedule(roomId: number): React.ReactNode {
    const meetings = (roomMeetings[roomId] || [])
      .map(mtg => ({
        start: mtg.start_datetime.slice(11, 16),
        end: mtg.end_datetime.slice(11, 16)
      }))
      .sort((a, b) => a.start.localeCompare(b.start));

    if (meetings.length === 0) {
      return <span className="text-green-600">All day free</span>;
    }

    const schedule: React.ReactNode[] = [];
    let lastEnd = "00:00";

    meetings.forEach((mtg, index) => {
      // Slot kosong sebelum meeting
      if (mtg.start > lastEnd) {
        schedule.push(<span key={`free-${index}`} className="text-green-600">{lastEnd}-{mtg.start}</span>);
      }
      // Slot terisi
      schedule.push(<span key={`booked-${index}`} className="text-red-500">{mtg.start}-{mtg.end}</span>);
      lastEnd = mtg.end > lastEnd ? mtg.end : lastEnd;
    });

    // Slot kosong setelah meeting terakhir
    if (lastEnd < "24:00") {
      schedule.push(<span key="free-end" className="text-green-600">{lastEnd}-24:00</span>);
    }
    
    return schedule.reduce((prev, curr) => <>{prev}, {curr}</>);
  }

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validasi id_room dan id_pic
    if (!formData.id_room || isNaN(Number(formData.id_room))) {
      setError('Please select a valid room.');
      setLoading(false);
      return;
    }
    if (!formData.id_pic || isNaN(Number(formData.id_pic))) {
      setError('Please select a valid PIC.');
      setLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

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
          id_pic: parseInt(formData.id_pic)
        }),
      });

      if (!meetingResponse.ok) {
        const errorData = await meetingResponse.json();
        throw new Error(errorData.error || 'Failed to create meeting');
      }

      const meetingData = await meetingResponse.json();

      // Redirect to meetings page
      router.push('/meetings');
    } catch (error) {
      console.error('Error creating meeting:', error);
      setError(error instanceof Error ? error.message : 'Failed to create meeting');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto p-6">
        <h1 className="text-3xl font-bold mb-8">Book a Meeting</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                required
                placeholder="Enter meeting title"
              />
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                required
                placeholder="Enter meeting description"
              />
            </div>

            <div>
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                required
              />
            </div>

            <div>
              <Label htmlFor="start_time">Start Time</Label>
              <Select value={startTime} onValueChange={setStartTime} disabled={!date}>
                <SelectTrigger>
                  <SelectValue placeholder="Select start time" />
                </SelectTrigger>
                <SelectContent>
                  {timeOptions.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="end_time">End Time</Label>
              <Select value={endTime} onValueChange={setEndTime} disabled={!date || !startTime}>
                <SelectTrigger>
                  <SelectValue placeholder="Select end time" />
                </SelectTrigger>
                <SelectContent>
                  {timeOptions.filter(t => t > startTime).map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Room</Label>
              <Select
                value={formData.id_room}
                onValueChange={(value) => setFormData(prev => ({ ...prev, id_room: value }))}
                disabled={!date || !startTime || !endTime}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a room" />
                </SelectTrigger>
                <SelectContent>
                  {/* Available rooms at top, unavailable below and disabled */}
                  {allRooms
                    .filter(r => availableRooms.some(a => a.id_room === r.id_room))
                    .map(room => (
                    <SelectItem key={room.id_room} value={room.id_room.toString()}>
                      {room.name} (Capacity: {room.capacity})
                      <span className="ml-2 text-xs">({getRoomSchedule(room.id_room)})</span>
                      </SelectItem>
                    ))}
                  {allRooms
                    .filter(r => !availableRooms.some(a => a.id_room === r.id_room))
                    .map(room => (
                      <SelectItem key={room.id_room} value={room.id_room.toString()} disabled>
                        {room.name} (Unavailable)
                        <span className="ml-2 text-xs text-gray-400">({getRoomSchedule(room.id_room)})</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>PIC (Person In Charge)</Label>
              <Select
                value={formData.id_pic}
                onValueChange={(value) => setFormData(prev => ({ ...prev, id_pic: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a PIC" />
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

          {error && (
            <div className="text-red-500 text-sm">{error}</div>
          )}

          <div className="flex justify-end space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push('/meetings')}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create Meeting'}
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
} 