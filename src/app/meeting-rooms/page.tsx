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
import { Edit, Trash2 } from 'lucide-react';

interface Room {
  id_room: number;
  name: string;
  capacity: number;
  location: string;
  facility_name?: string;
  status: string;
  current_meeting?: {
    title: string;
    start_datetime: string;
    end_datetime: string;
  };
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export default function MeetingRoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRooms = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        window.location.href = '/login';
        return;
      }

      const response = await fetch(`${API_BASE_URL}/rooms`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch rooms');
      }

      const data = await response.json();
      setRooms(data);
    } catch (error) {
      console.error('Error fetching rooms:', error);
      setError(error instanceof Error ? error.message : 'Failed to load rooms');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (id: number) => {
    // Redirect to edit page
    window.location.href = `/rooms/edit/${id}`;
  };

  const handleDelete = async (id: number) => {
    // Konfirmasi sebelum delete
    const room = rooms.find(r => r.id_room === id);
    const roomName = room?.name || `Room ${id}`;
    
    if (!confirm(`Are you sure you want to delete "${roomName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/rooms/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete room');
      }

      // Clear any previous errors
      setError(null);
      
      // Refresh rooms list
      fetchRooms();
      
      // Show success message (optional)
      alert(`Room "${roomName}" deleted successfully!`);
    } catch (error) {
      console.error('Error deleting room:', error);
      setError(error instanceof Error ? error.message : 'Failed to delete room');
    }
  };

  useEffect(() => {
    fetchRooms();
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

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Meeting Rooms</h1>
          <Button onClick={() => window.location.href = '/rooms/add'}>
            Add Room
          </Button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded flex justify-between items-center">
            <span>{error}</span>
            <button 
              onClick={() => setError(null)}
              className="text-red-700 hover:text-red-900 font-bold"
            >
              ×
            </button>
          </div>
        )}

        <div className="bg-white rounded-lg shadow">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Capacity</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Facilities</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Current Meeting</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rooms.map((room) => (
                <TableRow key={room.id_room}>
                  <TableCell>{room.name}</TableCell>
                  <TableCell>{room.capacity} people</TableCell>
                  <TableCell>{room.location}</TableCell>
                  <TableCell>{room.facility_name || 'N/A'}</TableCell>
                  <TableCell>
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      room.status === 'available' ? 'bg-green-100 text-green-800' :
                      room.status === 'unavailable' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {room.status}
                    </span>
                  </TableCell>
                  <TableCell>
                    {room.current_meeting ? (
                      <div className="text-sm">
                        <div className="font-medium">{room.current_meeting.title}</div>
                        <div className="text-gray-500">
                          {new Date(room.current_meeting.start_datetime).toLocaleTimeString()} - 
                          {new Date(room.current_meeting.end_datetime).toLocaleTimeString()}
                        </div>
                      </div>
                    ) : (
                      <span className="text-gray-500">No current meeting</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(room.id_room)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(room.id_room)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </DashboardLayout>
  );
} 