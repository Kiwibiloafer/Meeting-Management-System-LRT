"use client";

import { useEffect, useState, useRef } from 'react';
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
  id_images?: string;
  current_meeting?: {
    title: string;
    start_datetime: string;
    end_datetime: string;
  };
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
const IMAGE_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export default function MeetingRoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [imageIndexes, setImageIndexes] = useState<{ [roomId: number]: number }>({});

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

  const handlePrevImage = (roomId: number, images: string[]) => {
    setImageIndexes(prev => ({
      ...prev,
      [roomId]: prev[roomId] === undefined ? images.length - 1 : (prev[roomId] === 0 ? images.length - 1 : prev[roomId] - 1)
    }));
  };
  const handleNextImage = (roomId: number, images: string[]) => {
    setImageIndexes(prev => ({
      ...prev,
      [roomId]: prev[roomId] === undefined ? 1 : (prev[roomId] === images.length - 1 ? 0 : prev[roomId] + 1)
    }));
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

        {/* List Card Vertikal */}
        <div className="grid grid-cols-1 gap-6">
          {rooms.map((room) => {
            // Ambil semua gambar
            let images: string[] = ['/default-room.png'];
            if (room.id_images) {
              const ids = room.id_images.split(',').map(id => id.trim()).filter(Boolean);
              if (ids.length > 0) {
                images = ids.map(id => `${IMAGE_BASE_URL}/api/images/${id}`);
              }
            }
            const imgIdx = imageIndexes[room.id_room] ?? 0;
            return (
              <div key={room.id_room} className="bg-white rounded-lg shadow border border-yellow-200 overflow-hidden flex flex-row items-stretch h-[200px]">
                <div className="relative h-full w-48 flex-shrink-0 flex items-stretch">
                  <img
                    src={images[imgIdx]}
                    alt={room.name}
                    className="object-cover w-full h-full rounded-l-lg"
                    style={{ borderTopLeftRadius: '0.5rem', borderBottomLeftRadius: '0.5rem' }}
                    onError={(e) => { (e.target as HTMLImageElement).src = '/default-room.png'; }}
                  />
                  {images.length > 1 && (
                    <>
                      <button
                        onClick={() => handlePrevImage(room.id_room, images)}
                        className="absolute left-1 top-1/2 -translate-y-1/2 bg-white bg-opacity-70 hover:bg-opacity-100 text-black rounded-full w-7 h-7 flex items-center justify-center shadow border border-gray-300"
                        style={{ zIndex: 2 }}
                        aria-label="Previous image"
                      >&#8592;</button>
                      <button
                        onClick={() => handleNextImage(room.id_room, images)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 bg-white bg-opacity-70 hover:bg-opacity-100 text-black rounded-full w-7 h-7 flex items-center justify-center shadow border border-gray-300"
                        style={{ zIndex: 2 }}
                        aria-label="Next image"
                      >&#8594;</button>
                    </>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <h2 className="text-lg font-semibold">{room.name}</h2>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${room.status === 'available' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{room.status.charAt(0).toUpperCase() + room.status.slice(1)}</span>
                        </div>
                    <div className="text-gray-600 text-sm mb-1">Location: {room.location}</div>
                    <div className="text-gray-600 text-sm mb-1">Capacity: {room.capacity} people</div>
                    <div className="text-gray-600 text-sm mb-1">Facilities: {room.facility_name}</div>
                      </div>
                  <div className="flex justify-end gap-2 mt-4">
                    <Button variant="outline" size="sm" onClick={() => handleEdit(room.id_room)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDelete(room.id_room)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
} 