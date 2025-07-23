"use client";

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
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
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    start_datetime: '',
    end_datetime: '',
    id_room: '',
    participants: '',
    external: '',
  });
  const [hasExternal, setHasExternal] = useState(false);
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [allRooms, setAllRooms] = useState<Room[]>([]);
  const [roomMeetings, setRoomMeetings] = useState<Record<number, Meeting[]>>({});

  // Generate 24h time options from 8:00 to 17:00
  const generateTimeOptions = () => {
    const options: string[] = [];
    for (let h = 8; h <= 17; h++) {
      for (let m = 0; m < 60; m += 30) {
        // Skip 17:30 since we want to end at 17:00
        if (h === 17 && m === 30) break;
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
          participants: meetingData.participants ? meetingData.participants.toString() : '',
          external: meetingData.external || '',
        });

        // Set hasExternal based on whether external field has data
        setHasExternal(!!meetingData.external);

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
  
  // Step 2: Fetch secondary data (rooms, schedule) in the background
  useEffect(() => {
    if (!date) return; // Don't run until the date is set from primary data

    const fetchSecondaryData = async () => {
      console.log("Step 2: Fetching secondary data (rooms, schedule)...");
      setFormLoading(true);
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/login');
          return;
        }
        const headers = { 'Authorization': `Bearer ${token}` };

        const [roomsRes, scheduleRes] = await Promise.all([
          fetch(`${API_BASE_URL}/rooms`, { headers }),
          fetch(`${API_BASE_URL}/meetings/by-date?date=${date}`, { headers }),
        ]);

        if (!roomsRes.ok) throw new Error('Failed to fetch rooms');
        
        const roomsData = await roomsRes.json();
        setAllRooms(roomsData);
        console.log("Rooms fetched.");
        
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

  // Helper: Get room schedule with merged slots (e.g. 08:00-16:00 green, 16:00-17:00 red)
  function getRoomSchedule(roomId: number): React.ReactNode {
    if (!date) return null;
    const meetings = (roomMeetings[roomId] || [])
      .filter(m => m.id_meeting !== Number(meetingId))
      .map(mtg => ({
        start: new Date(mtg.start_datetime),
        end: new Date(mtg.end_datetime)
      }));
    const slots: { start: Date, end: Date, isBooked: boolean }[] = [];
    for (let h = 8; h < 17; h++) {
      const start = new Date(`${date}T${h.toString().padStart(2, '0')}:00:00`);
      const end = new Date(`${date}T${(h+1).toString().padStart(2, '0')}:00:00`);
      const isBooked = meetings.some(mtg => !(mtg.end <= start || mtg.start >= end));
      slots.push({ start, end, isBooked });
    }
    // Gabungkan slot hijau bertetangga
    const merged: { start: Date, end: Date, isBooked: boolean }[] = [];
    for (const slot of slots) {
      if (merged.length === 0) {
        merged.push({ start: slot.start, end: slot.end, isBooked: slot.isBooked });
      } else {
        const last = merged[merged.length - 1];
        if (last.isBooked === slot.isBooked && last.end.getTime() === slot.start.getTime()) {
          last.end = slot.end;
        } else {
          merged.push({ start: slot.start, end: slot.end, isBooked: slot.isBooked });
        }
      }
    }
    return (
      <span className="ml-2 text-xs">
        {merged.map((m, idx) => (
          <span key={idx} className={m.isBooked ? 'text-red-500' : 'text-green-600'}>
            {m.start.toTimeString().slice(0,5)}-{m.end.toTimeString().slice(0,5)}
          </span>
        )).reduce((prev, curr, idx) => <>{prev}{idx > 0 && ', '}{curr}</>)}
      </span>
    );
  }

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Submitting form with data:", formData);
    // Use formLoading state for the submit button as well
    setFormLoading(true); 
    setError(null);

    if (!formData.id_room) {
      setError('Please select a valid room.');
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
          participants: parseInt(formData.participants)
        }),
      });

      const responseText = await response.text();
      let responseData;
      try {
        responseData = JSON.parse(responseText);
      } catch (e) {
        responseData = responseText;
      }
      console.log('LOG: Backend response status:', response.status, 'data:', responseData);

      if (!response.ok) {
        throw new Error(responseData.error || 'Failed to update meeting');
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
                <SelectContent side="bottom">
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
                <SelectContent side="bottom">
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
                <SelectContent side="bottom">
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
              <Label htmlFor="participants">Participants</Label>
              <Input
                id="participants"
                type="number"
                min={1}
                value={formData.participants}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === '' || /^\d+$/.test(value)) {
                    setFormData(prev => ({ ...prev, participants: value }));
                  }
                }}
                onKeyPress={(e) => {
                  if (!/[0-9]/.test(e.key)) {
                    e.preventDefault();
                  }
                }}
                placeholder="Enter number of participants"
                required
              />
            </div>

            <div>
              <div className="flex items-center space-x-2 mb-2">
                <Checkbox
                  id="has-external"
                  checked={hasExternal}
                  onCheckedChange={(checked) => {
                    setHasExternal(checked as boolean);
                    if (!checked) {
                      setFormData(prev => ({ ...prev, external: '' }));
                    }
                  }}
                />
                <Label htmlFor="has-external">Include External Participants</Label>
              </div>
              <Input
                id="external"
                value={formData.external}
                onChange={(e) => setFormData(prev => ({ ...prev, external: e.target.value }))}
                placeholder="Enter external participant names or details"
                disabled={!hasExternal}
              />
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
