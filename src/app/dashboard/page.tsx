"use client";

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { MeetingCard } from '@/components/dashboard/MeetingCard';
import { RoomCard } from '@/components/dashboard/RoomCard';

interface Meeting {
  id_meeting: number;
  title: string;
  description: string;
  start_datetime: string;
  end_datetime: string;
  room_name: string;
  organizer_name: string;
  pic_name?: string;
  status: string;
}

interface Room {
  id_room: number;
  name: string;
  capacity: number;
  location: string;
  facility_name?: string;
  status: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
const API_SERVER_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeout = 5000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);

  try {
    const token = localStorage.getItem('token');
    console.log('Fetching URL:', url);
    console.log('Token available:', !!token);

    if (!token && !url.includes('/test')) {
      console.log('No token found, redirecting to login');
      window.location.href = '/login';
      throw new Error('Not authenticated');
    }

    const headers = {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    };
    console.log('Request headers:', headers);

    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      mode: 'cors',
      headers,
    });

    console.log('Response status:', response.status);
    console.log('Response headers:', Object.fromEntries(response.headers.entries()));

    if (response.status === 401) {
      console.log('Unauthorized, removing token and redirecting to login');
      localStorage.removeItem('token');
      window.location.href = '/login';
      throw new Error('Session expired');
    }

    clearTimeout(id);
    return response;
  } catch (error) {
    console.error('Fetch error:', error);
    clearTimeout(id);
    throw error;
  }
}

export default function DashboardPage() {
  const [upcomingMeetings, setUpcomingMeetings] = useState<Meeting[]>([]);
  const [todayMeetings, setTodayMeetings] = useState<Meeting[]>([]);
  const [availableRooms, setAvailableRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        console.log('Starting to fetch dashboard data');
        console.log('API URLs:', { API_BASE_URL, API_SERVER_URL });

        // Check if user is authenticated
        const token = localStorage.getItem('token');
        if (!token) {
          console.log('No token found, redirecting to login');
          window.location.href = '/login';
          return;
        }

        // First test if the server is running
        console.log('Testing server connection...');
        const testResponse = await fetchWithTimeout(`${API_SERVER_URL}/test`);
        if (!testResponse.ok) {
          throw new Error('Server is not responding');
        }
        console.log('Server test successful');

        console.log('Fetching dashboard data...');
        const [upcomingRes, todayRes, roomsRes] = await Promise.all([
          fetchWithTimeout(`${API_BASE_URL}/dashboard/upcoming-meetings`),
          fetchWithTimeout(`${API_BASE_URL}/dashboard/today-meetings`),
          fetchWithTimeout(`${API_BASE_URL}/dashboard/available-rooms`)
        ]);

        console.log('Responses received:', {
          upcoming: upcomingRes.status,
          today: todayRes.status,
          rooms: roomsRes.status
        });

        if (!upcomingRes.ok || !todayRes.ok || !roomsRes.ok) {
          throw new Error('Failed to fetch dashboard data');
        }

        const [upcomingData, todayData, roomsData] = await Promise.all([
          upcomingRes.json(),
          todayRes.json(),
          roomsRes.json()
        ]);

        console.log('Data received:', {
          upcoming: upcomingData.length,
          today: todayData.length,
          rooms: roomsData.length
        });

        setUpcomingMeetings(upcomingData);
        setTodayMeetings(todayData);
        setAvailableRooms(roomsData);
        setError(null);
      } catch (error) {
        console.error('Error in fetchDashboardData:', error);
        setError(error instanceof Error ? error.message : 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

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
      <div className="space-y-8">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        
        {/* Upcoming Meetings */}
        <section>
          <h2 className="text-xl font-semibold mb-4">Upcoming Meetings</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {upcomingMeetings.map((meeting) => (
              <MeetingCard
                key={meeting.id_meeting}
                title={meeting.title}
                description={meeting.description}
                startDatetime={meeting.start_datetime}
                endDatetime={meeting.end_datetime}
                roomName={meeting.room_name}
                organizerName={meeting.organizer_name}
              />
            ))}
          </div>
        </section>

        {/* Today's Schedule */}
        <section>
          <h2 className="text-xl font-semibold mb-4">Today's Schedule</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {todayMeetings.map((meeting) => (
              <MeetingCard
                key={meeting.id_meeting}
                title={meeting.title}
                description={meeting.description}
                startDatetime={meeting.start_datetime}
                endDatetime={meeting.end_datetime}
                roomName={meeting.room_name}
                organizerName={meeting.organizer_name}
              />
            ))}
          </div>
        </section>

        {/* Available Rooms */}
        <section>
          <h2 className="text-xl font-semibold mb-4">Available Rooms</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {availableRooms.map((room) => (
              <RoomCard
                key={room.id_room}
                name={room.name}
                capacity={room.capacity}
                location={room.location}
                facilities={room.facility_name || ''}
              />
            ))}
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
} 