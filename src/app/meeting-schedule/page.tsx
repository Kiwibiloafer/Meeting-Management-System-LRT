"use client";

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { format } from 'date-fns';
import { Edit, Trash2, XCircle, RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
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

interface Meeting {
  id: number;
  title: string;
  description: string;
  start_datetime: string;
  end_datetime: string;
  room_name: string;
  organizer_email: string;
  status: string;
}

interface Room {
  id: number;
  name: string;
}

interface User {
  id: number;
  name: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

export default function MeetingSchedulePage() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const router = useRouter();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const fetchMeetings = async (isRetry = false) => {
    if (!isRetry) {
      setLoading(true);
      setError(null);
    }

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

      const response = await fetch(`${API_BASE_URL}/meetings`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        signal: controller.signal,
        credentials: 'include',
      });

      clearTimeout(timeoutId);

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem('token');
        router.push('/login');
        return;
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setMeetings(data);
      setRetryCount(0);
    } catch (error) {
      console.error('Error fetching meetings:', error);
      
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          setError('Request timeout. Please check your connection and try again.');
        } else if (error.message.includes('Failed to fetch')) {
          setError('Network error. Please check your connection and try again.');
        } else {
          setError(error.message);
        }
      } else {
        setError('An unexpected error occurred');
      }

      // Auto retry logic
      if (retryCount < MAX_RETRIES) {
        setRetryCount(prev => prev + 1);
        await sleep(RETRY_DELAY);
        fetchMeetings(true);
      }
    } finally {
      if (!isRetry) {
        setLoading(false);
      }
    }
  };

  const handleRetry = () => {
    setRetryCount(0);
    fetchMeetings();
  };

  const handleEdit = (id: number) => {
    router.push(`/meetings/edit/${id}`);
  };

  const handleDelete = async (id: number) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      // Show confirmation dialog
      if (!window.confirm('Are you sure you want to delete this meeting?')) {
        return;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

      console.log('Attempting to delete meeting:', { id, token: token.substring(0, 10) + '...' });

      const response = await fetch(`${API_BASE_URL}/meetings/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      console.log('Delete response:', {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries())
      });

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem('token');
        router.push('/login');
        return;
      }

      const data = await response.json();
      console.log('Delete response data:', data);

      if (!response.ok) {
        throw new Error(data.error || data.details || 'Failed to delete meeting');
      }

      // Show success message
      alert('Meeting deleted successfully');
      
      // Refresh meetings list
      await fetchMeetings();
    } catch (error) {
      console.error('Error deleting meeting:', error);
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          alert('Request timeout. Please try again.');
        } else if (error.message.includes('Failed to fetch')) {
          alert('Network error. Please check your connection and try again.');
        } else {
          alert(error.message);
        }
      } else {
        alert('Failed to delete meeting. Please try again.');
      }
    }
  };

  const handleCancel = async (id: number) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/meetings/${id}/cancel`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem('token');
        router.push('/login');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to cancel meeting');
      }

      // Show success message
      alert('Meeting cancelled successfully');
      
      // Refresh meetings list
      await fetchMeetings();
    } catch (error) {
      console.error('Error canceling meeting:', error);
      if (error instanceof Error) {
        alert(error.message);
      } else {
        alert('Failed to cancel meeting. Please try again.');
      }
    }
  };

  useEffect(() => {
    fetchMeetings();
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/login');
          return;
        }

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
      } catch (error) {
        console.error('Error fetching data:', error);
        setError('Failed to load form data');
      }
    };
    fetchData();
  }, [router]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
            <div className="text-lg">Loading meetings...</div>
            {retryCount > 0 && (
              <div className="text-sm text-gray-500 mt-2">
                Retry attempt {retryCount} of {MAX_RETRIES}
              </div>
            )}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-full space-y-4">
          <div className="text-red-500 text-center max-w-md">{error}</div>
          <Button
            onClick={handleRetry}
            disabled={retryCount >= MAX_RETRIES}
            className="flex items-center space-x-2"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Retry</span>
          </Button>
          {retryCount >= MAX_RETRIES && (
            <div className="text-sm text-gray-500 text-center">
              Maximum retry attempts reached. Please check your connection and refresh the page.
            </div>
          )}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold">Meeting Schedule</h1>
          <Button
            onClick={() => fetchMeetings()}
            variant="outline"
            className="flex items-center space-x-2"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Refresh</span>
          </Button>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Start Time</TableHead>
                <TableHead>End Time</TableHead>
                <TableHead>Room</TableHead>
                <TableHead>Organizer</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {meetings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                    No meetings found
                  </TableCell>
                </TableRow>
              ) : (
                meetings.map((meeting) => (
                  <TableRow key={meeting.id}>
                    <TableCell>{meeting.title}</TableCell>
                    <TableCell>{meeting.description}</TableCell>
                    <TableCell>{format(new Date(meeting.start_datetime), 'PPp')}</TableCell>
                    <TableCell>{format(new Date(meeting.end_datetime), 'PPp')}</TableCell>
                    <TableCell>{meeting.room_name}</TableCell>
                    <TableCell>{meeting.organizer_email}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        meeting.status === 'Confirmed' ? 'bg-green-100 text-green-800' :
                        meeting.status === 'Cancelled' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {meeting.status}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(meeting.id)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        {meeting.status === 'Confirmed' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleCancel(meeting.id)}
                          >
                            <XCircle className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(meeting.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </DashboardLayout>
  );
} 