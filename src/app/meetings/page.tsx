"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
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
import { Edit, Trash2, RefreshCw } from 'lucide-react';
import { getUsers } from '@/lib/api/users';

interface Meeting {
  id_meeting: number;
  title: string;
  description: string;
  start_datetime: string;
  end_datetime: string;
  room_name: string;
  pic_name: string;
  status: string;
  participants?: number;
  external?: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export default function MeetingsPage() {
  const router = useRouter();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [selectedPIC, setSelectedPIC] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [showPICFilter, setShowPICFilter] = useState(false);
  const [showStatusFilter, setShowStatusFilter] = useState(false);

  // Fetch user profile and permissions
  useEffect(() => {
    const fetchProfileAndPermissions = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;
      const res = await fetch(`${API_BASE_URL.replace('/api','')}/api/auth/profile`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) return;
      const profile = await res.json();
      // Assume roleId is available as profile.role?.id_role
      if (profile.role?.id_role) {
        const permRes = await fetch(`${API_BASE_URL.replace('/api','')}/api/menu/permissions/${profile.role.id_role}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (permRes.ok) {
          const perms = await permRes.json();
          // Find meetings menu (by name or id, adjust as needed)
          const meetingPerm = perms.find((p: any) => p.menu === 'Meetings' || p.menu === 'meetings');
          if (meetingPerm) {
            setShowPICFilter(meetingPerm.view_data === 2); // everyone
            setShowStatusFilter(meetingPerm.view_data >= 1); // view or higher
          }
        }
      }
    };
    fetchProfileAndPermissions();
  }, []);

  // Fetch users for PIC filter
  useEffect(() => {
    if (showPICFilter) {
      getUsers().then(setUsers).catch(() => setUsers([]));
    }
  }, [showPICFilter]);

  const fetchMeetings = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/meetings`, {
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

      if (!response.ok) {
        throw new Error('Failed to fetch meetings');
      }

      const data = await response.json();
      setMeetings(data);
      setError(null);
    } catch (error) {
      console.error('Error fetching meetings:', error);
      setError(error instanceof Error ? error.message : 'Failed to fetch meetings');
    } finally {
      setLoading(false);
    }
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

      if (!window.confirm('Are you sure you want to delete this meeting?')) {
        return;
      }

      const response = await fetch(`${API_BASE_URL}/meetings/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || errorData.error || 'Failed to delete meeting');
      }

      // Show success message
      alert('Meeting deleted successfully');
      
      // Refresh meetings list
      await fetchMeetings();
    } catch (error) {
      console.error('Error deleting meeting:', error);
      if (error instanceof Error) {
        alert(error.message);
      } else {
        alert('Failed to delete meeting. Please try again.');
      }
    }
  };

  useEffect(() => {
    fetchMeetings();
  }, []);

  // Add filtering logic
  const filteredMeetings = meetings.filter((meeting) => {
    let pass = true;
    if (showPICFilter && selectedPIC) {
      pass = pass && meeting.pic_name === selectedPIC;
    }
    if (showStatusFilter && selectedStatus) {
      pass = pass && meeting.status === selectedStatus;
    }
    return pass;
  });

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
            <div className="text-lg">Loading meetings...</div>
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
            onClick={fetchMeetings}
            className="flex items-center space-x-2"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Retry</span>
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold">Meetings</h1>
          <div className="flex space-x-2">
            <Button
              onClick={fetchMeetings}
              variant="outline"
              className="flex items-center space-x-2"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Refresh</span>
            </Button>
            <Button
              onClick={() => router.push('/book-meeting')}
              className="flex items-center space-x-2"
            >
              + Add Meeting
            </Button>
          </div>
        </div>
        {/* Filters */}
        <div className="flex gap-4 mb-4">
          {showPICFilter && (
            <select
              className="border rounded px-3 py-2"
              value={selectedPIC}
              onChange={e => setSelectedPIC(e.target.value)}
            >
              <option value="">All PICs</option>
              {users.map((u: any) => (
                <option key={u.id_user} value={u.name}>{u.name}</option>
              ))}
            </select>
          )}
          {showStatusFilter && (
            <select
              className="border rounded px-3 py-2"
              value={selectedStatus}
              onChange={e => setSelectedStatus(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="confirmed">Confirmed</option>
              <option value="unconfirmed">Unconfirmed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          )}
        </div>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-1/5">Title</TableHead>
                <TableHead className="w-1/6">Description</TableHead>
                <TableHead className="w-1/8">Start Time</TableHead>
                <TableHead className="w-1/8">End Time</TableHead>
                <TableHead className="w-1/12">Room</TableHead>
                <TableHead className="w-1/12">PIC</TableHead>
                <TableHead className="w-20 text-center">Attendees</TableHead>
                <TableHead className="w-1/12">Status</TableHead>
                <TableHead className="w-1/8">Partner Info</TableHead>
                <TableHead className="w-1/12">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMeetings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center py-8 text-gray-500">
                    No meetings found
                  </TableCell>
                </TableRow>
              ) : (
                filteredMeetings.map((meeting) => (
                  <TableRow key={meeting.id_meeting}>
                    <TableCell className="font-medium">{meeting.title}</TableCell>
                    <TableCell className="max-w-32 truncate">{meeting.description}</TableCell>
                    <TableCell>{new Date(meeting.start_datetime).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short', hour12: false })}</TableCell>
                    <TableCell>{new Date(meeting.end_datetime).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short', hour12: false })}</TableCell>
                    <TableCell>{meeting.room_name}</TableCell>
                    <TableCell>{meeting.pic_name}</TableCell>
                    <TableCell className="text-center">{meeting.participants ?? '-'}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        meeting.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                        meeting.status === 'unconfirmed' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {meeting.status}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        meeting.external ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {meeting.external || 'Internal'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(meeting.id_meeting)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(meeting.id_meeting)}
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