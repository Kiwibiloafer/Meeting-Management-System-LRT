"use client";

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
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

export default function EditMeetingPage() {
  const router = useRouter();
  const params = useParams();
  const meetingId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(true); // New state for secondary data
  const [error, setError] = useState<string | null>(null);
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

  // Generate 24h time options
  const generateTimeOptions = () => {
    const options: string[] = [];
    for (let h = 0; h < 24; h++) {
      for (let m = 0; m < 60; m += 30) {
        options.push(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
      }
    }
    return options;
  };
  const timeOptions = generateTimeOptions();

  // Step 1: Fetch primary meeting data first for a faster initial load
  useEffect(() => {
    if (!meetingId) {
        setLoading(false);
        setError("Meeting ID not found.");
        return;
    };
    
    const fetchPrimaryData = async () => {
      try {
        console.log("Step 1: Fetching primary meeting data...");
        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/login');
          return;
        }
        
        const headers = { 'Authorization': `Bearer ${token}` };
        const meetingRes = await fetch(`${API_BASE_URL}/meetings/${meetingId}`, { headers });

        if (!meetingRes.ok) throw new Error('Failed to fetch meeting data. You may not have permission to edit this meeting.');
        
        const meetingData = await meetingRes.json();
        console.log("Primary data fetched successfully:", meetingData);
        
        setFormData({
          title: meetingData.title,
          description: meetingData.description,
          start_datetime: meetingData.start_datetime,
          end_datetime: meetingData.end_datetime,
          id_room: meetingData.id_room.toString(),
          id_pic: meetingData.id_pic.toString(),
        });

        const startDate = new Date(meetingData.start_datetime);
        setDate(format(startDate, 'yyyy-MM-dd'));
        setStartTime(format(startDate, 'HH:mm'));
        setEndTime(format(new Date(meetingData.end_datetime), 'HH:mm'));
        
      } catch (error) {
        console.error("Error fetching primary data:", error);
        setError(error instanceof Error ? error.message : 'Failed to load core meeting data');
      } finally {
        console.log("Primary data loading finished. Rendering form...");
        setLoading(false); // Stop main loading, show the form
      }
    };
    fetchPrimaryData();
  }, [meetingId, router]);
  
  // Step 2: Fetch secondary data (rooms, users, schedule) in the background
  useEffect(() => {
    if (!date) return; // Don't run until the date is set from primary data

    const fetchSecondaryData = async () => {
      console.log("Step 2: Fetching secondary data (rooms, users, schedule)...");
      setFormLoading(true);
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/login');
          return;
        }
        const headers = { 'Authorization': `Bearer ${token}` };

        const [roomsRes, usersRes, scheduleRes] = await Promise.all([
          fetch(`${API_BASE_URL}/rooms`, { headers }),
          fetch(`${API_BASE_URL}/users`, { headers }),
          fetch(`${API_BASE_URL}/meetings/by-date?date=${date}`, { headers }),
        ]);

        if (!roomsRes.ok) throw new Error('Failed to fetch rooms');
        if (!usersRes.ok) throw new Error('Failed to fetch users');
        
        const roomsData = await roomsRes.json();
        const usersData = await usersRes.json();
        setAllRooms(roomsData);
        setUsers(usersData);
        console.log("Rooms and users fetched.");
        
        if (scheduleRes.ok) {
            const scheduleData: Meeting[] = await scheduleRes.json();
            console.log("Schedule data fetched:", scheduleData);
            const meetingsByRoom: Record<number, Meeting[]> = {};
            scheduleData.forEach(mtg => {
              if (!meetingsByRoom[mtg.id_room]) meetingsByRoom[mtg.id_room] = [];
              meetingsByRoom[mtg.id_room].push(mtg);
            });
            setRoomMeetings(meetingsByRoom);
        }

      } catch (error) {
          console.error("Error fetching secondary data:", error);
          setError(error instanceof Error ? error.message : 'Failed to load form details');
      } finally {
          console.log("Secondary data loading finished. Enabling dropdowns.");
          setFormLoading(false); // Stop form loading, enable dropdowns
      }
    };
    
    fetchSecondaryData();
  }, [date, meetingId, router]);

  // Update formData when date/startTime/endTime changes
  useEffect(() => {
    if (date && startTime && endTime) {
      const start = `${date}T${startTime}:00`;
      const end = `${date}T${endTime}:00`;
      setFormData(prev => ({ ...prev, start_datetime: start, end_datetime: end }));
    }
  }, [date, startTime, endTime]);

  // Helper: Get room schedule with colors
  function getRoomSchedule(roomId: number): React.ReactNode {
    const meetings = (roomMeetings[roomId] || [])
      .filter(m => m.id_meeting !== Number(meetingId)) // Exclude current meeting
      .map(mtg => ({
        start: mtg.start_datetime.slice(11, 16),
        end: mtg.end_datetime.slice(11, 16)
      }))
      .sort((a, b) => a.start.localeCompare(b.start));

    if (meetings.length === 0) {
      return <span className="text-green-600 ml-2">(All day free)</span>;
    }

    const schedule: React.ReactNode[] = [];
    let lastEnd = "00:00";

    meetings.forEach((mtg, index) => {
      if (mtg.start > lastEnd) {
        schedule.push(<span key={`free-${index}`} className="text-green-600">{lastEnd}-{mtg.start}</span>);
      }
      schedule.push(<span key={`booked-${index}`} className="text-red-500">{mtg.start}-{mtg.end}</span>);
      lastEnd = mtg.end > lastEnd ? mtg.end : lastEnd;
    });

    if (lastEnd < "24:00") {
      schedule.push(<span key="free-end" className="text-green-600">{lastEnd}-24:00</span>);
    }
    
    return <span className="ml-2 text-xs">({schedule.map((s, i) => <span key={i}>{i > 0 && ", "}{s}</span>)})</span>
  }

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Submitting form with data:", formData);
    // Use formLoading state for the submit button as well
    setFormLoading(true); 
    setError(null);

    if (!formData.id_room || !formData.id_pic) {
      setError('Please select a valid room and PIC.');
      setFormLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/meetings/${meetingId}`, {
        method: 'PUT',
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

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update meeting');
      }
      
      console.log("Update successful. Redirecting...");
      router.push('/meetings');
    } catch (error) {
      console.error("Error updating meeting:", error);
      setError(error instanceof Error ? error.message : 'Failed to update meeting');
    } finally {
      setFormLoading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-lg">Loading Meeting...</div>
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
        <h1 className="text-3xl font-bold mb-8">Edit Meeting</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="title">Title</Label>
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
                disabled={formLoading || !date || !startTime || !endTime}
              >
                <SelectTrigger>
                  <SelectValue placeholder={formLoading ? "Loading rooms..." : "Select a room"} />
                </SelectTrigger>
                <SelectContent>
                  {allRooms.map(room => (
                    <SelectItem key={room.id_room} value={room.id_room.toString()}>
                      {room.name} (Capacity: {room.capacity})
                      {!formLoading && getRoomSchedule(room.id_room)}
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
                disabled={formLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder={formLoading ? "Loading users..." : "Select a PIC"} />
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
            <Button type="submit" disabled={formLoading}>
              {formLoading ? 'Loading...' : 'Update Meeting'}
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
