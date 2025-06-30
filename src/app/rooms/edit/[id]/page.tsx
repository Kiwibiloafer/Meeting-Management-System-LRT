"use client";

import { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft } from 'lucide-react';

interface Facility {
  id_facilities: number;
  name: string;
}

interface Room {
  id_room: number;
  name: string;
  capacity: number;
  id_location: number;
  status: string;
  id_facilities: string;
  id_images: string;
}

interface Location {
  id_location: number;
  location: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export default function EditRoomPage() {
  const params = useParams();
  const roomId = params.id as string;

  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [selectedFacilities, setSelectedFacilities] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [existingImageIds, setExistingImageIds] = useState<string>("");
  const [existingImagePreviews, setExistingImagePreviews] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    name: '',
    capacity: '',
    id_location: '',
    status: 'available'
  });

  // Fetch facilities
  const fetchFacilities = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        window.location.href = '/login';
        return;
      }

      const response = await fetch(`${API_BASE_URL}/facilities`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch facilities');
      }

      const data = await response.json();
      setFacilities(data);
    } catch (error) {
      console.error('Error fetching facilities:', error);
      setError(error instanceof Error ? error.message : 'Failed to load facilities');
    }
  };

  // Fetch locations
  const fetchLocations = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        window.location.href = '/login';
        return;
      }
      const response = await fetch(`${API_BASE_URL}/locations`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch locations');
      }
      const data = await response.json();
      setLocations(data);
    } catch (error) {
      console.error('Error fetching locations:', error);
      setError(error instanceof Error ? error.message : 'Failed to load locations');
    }
  };

  // Fetch room data
  const fetchRoom = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        window.location.href = '/login';
        return;
      }

      const response = await fetch(`${API_BASE_URL}/rooms/${roomId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch room');
      }

      const room: Room = await response.json();
      
      // Set form data
      setFormData({
        name: room.name,
        capacity: room.capacity.toString(),
        id_location: room.id_location ? room.id_location.toString() : '',
        status: room.status
      });

      // Set selected facilities
      if (room.id_facilities) {
        const facilityIds = room.id_facilities.split(',').map(id => parseInt(id.trim()));
        setSelectedFacilities(facilityIds);
      }

      if (room.id_images) {
        setExistingImageIds(room.id_images);
        const ids = room.id_images.split(',').map((id: string) => id.trim()).filter(Boolean);
        setExistingImagePreviews(ids.map((id: string) => `${API_BASE_URL.replace('/api','')}/api/images/${id}`));
      }

    } catch (error) {
      console.error('Error fetching room:', error);
      setError(error instanceof Error ? error.message : 'Failed to load room data');
    } finally {
      setInitialLoading(false);
    }
  };

  useEffect(() => {
    fetchFacilities();
    fetchLocations();
    fetchRoom();
  }, [roomId]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFacilityToggle = (facilityId: number) => {
    setSelectedFacilities(prev => {
      if (prev.includes(facilityId)) {
        return prev.filter(id => id !== facilityId);
      } else {
        return [...prev, facilityId];
      }
    });
  };

  // Handle image selection
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    setSelectedImages(files);
    setImagePreviews(files.map(file => URL.createObjectURL(file)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        window.location.href = '/login';
        return;
      }

      // Validate form
      if (!formData.name || !formData.capacity || !formData.id_location) {
        throw new Error('Please fill in all required fields');
      }

      if (selectedFacilities.length === 0) {
        throw new Error('Please select at least one facility');
      }

      // Upload images if any
      let id_images = existingImageIds;
      if (selectedImages.length > 0) {
        const formDataImg = new FormData();
        selectedImages.forEach(img => formDataImg.append('images', img));
        const uploadRes = await fetch(`${API_BASE_URL}/images/upload`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formDataImg,
        });
        if (!uploadRes.ok) {
          const errorData = await uploadRes.json();
          throw new Error(errorData.error || 'Failed to upload images');
        }
        const uploadData = await uploadRes.json();
        // Gabungkan id lama dan baru (atau replace jika ingin ganti total)
        id_images = [existingImageIds, ...uploadData.ids].filter(Boolean).join(',');
      }

      const roomData = {
        ...formData,
        id_location: parseInt(formData.id_location),
        capacity: parseInt(formData.capacity),
        id_facilities: selectedFacilities.join(', '),
        id_images,
      };

      const response = await fetch(`${API_BASE_URL}/rooms/${roomId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(roomData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update room');
      }

      setSuccess('Room updated successfully!');

      // Redirect after 2 seconds
      setTimeout(() => {
        window.location.href = '/meeting-rooms';
      }, 2000);

    } catch (error) {
      console.error('Error updating room:', error);
      setError(error instanceof Error ? error.message : 'Failed to update room');
    } finally {
      setLoading(false);
    }
  };

  // Fungsi hapus gambar lama
  const handleRemoveExistingImage = async (idx: number) => {
    // Ambil id gambar yang akan dihapus
    const ids = existingImageIds.split(',').map(id => id.trim()).filter(Boolean);
    const idToDelete = ids[idx];
    if (!idToDelete) return;
    try {
      const token = localStorage.getItem('token');
      await fetch(`${API_BASE_URL}/images/${idToDelete}`, {
        method: 'DELETE',
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      });
    } catch (err) {
      // Optional: tampilkan error jika gagal hapus file
      console.error('Failed to delete image from server', err);
    }
    // Hapus dari preview dan id_images
    const newPreviews = [...existingImagePreviews];
    newPreviews.splice(idx, 1);
    setExistingImagePreviews(newPreviews);
    ids.splice(idx, 1);
    setExistingImageIds(ids.join(','));
  };

  if (initialLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-lg">Loading room data...</div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="flex items-center mb-6">
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.href = '/meeting-rooms'}
              className="mr-4"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <h1 className="text-3xl font-bold">Edit Room</h1>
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

          {/* Success Message */}
          {success && (
            <div className="mb-4 p-4 bg-green-100 border border-green-400 text-green-700 rounded">
              {success}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-6">
            {/* Room Name */}
            <div>
              <Label htmlFor="name">Room Name *</Label>
              <Input
                id="name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Enter room name"
                required
              />
            </div>

            {/* Capacity */}
            <div>
              <Label htmlFor="capacity">Capacity *</Label>
              <Input
                id="capacity"
                name="capacity"
                type="number"
                min="1"
                value={formData.capacity}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === '' || /^\d+$/.test(value)) {
                    handleInputChange(e);
                  }
                }}
                onKeyPress={(e) => {
                  if (!/[0-9]/.test(e.key)) {
                    e.preventDefault();
                  }
                }}
                placeholder="Enter capacity"
                required
              />
            </div>

            {/* Location */}
            <div>
              <Label htmlFor="id_location">Location *</Label>
              <select
                id="id_location"
                name="id_location"
                value={formData.id_location}
                onChange={handleInputChange}
                required
                className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select location...</option>
                {locations.map(loc => (
                  <option key={loc.id_location} value={loc.id_location}>{loc.location}</option>
                ))}
              </select>
            </div>

            {/* Status */}
            <div>
              <Label htmlFor="status">Status</Label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleInputChange}
                className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="available">Available</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </div>

            {/* Facilities */}
            <div>
              <Label>Facilities *</Label>
              <div className="mt-2 space-y-2">
                {facilities.map((facility) => (
                  <div key={facility.id_facilities} className="flex items-center space-x-2">
                    <Checkbox
                      id={`facility-${facility.id_facilities}`}
                      checked={selectedFacilities.includes(facility.id_facilities)}
                      onCheckedChange={() => handleFacilityToggle(facility.id_facilities)}
                    />
                    <Label 
                      htmlFor={`facility-${facility.id_facilities}`}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      {facility.name}
                    </Label>
                  </div>
                ))}
              </div>
              {facilities.length === 0 && (
                <p className="text-sm text-gray-500 mt-1">Loading facilities...</p>
              )}
            </div>

            {/* Images */}
            <div>
              <Label htmlFor="images">Room Images</Label>
              <input
                id="images"
                name="images"
                type="file"
                accept="image/*"
                multiple
                ref={fileInputRef}
                onChange={handleImageChange}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              {/* Preview gambar lama */}
              {existingImagePreviews.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {existingImagePreviews.map((src, idx) => (
                    <div key={idx} className="relative group">
                      <img src={src} alt={`Existing Preview ${idx + 1}`} className="w-24 h-24 object-cover rounded border" />
                      <button
                        type="button"
                        onClick={() => handleRemoveExistingImage(idx)}
                        className="absolute top-0 right-0 bg-white text-black border border-black rounded-full w-6 h-6 flex items-center justify-center font-bold shadow group-hover:opacity-100 opacity-90"
                        style={{ zIndex: 2 }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {/* Preview gambar baru */}
              {imagePreviews.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {imagePreviews.map((src, idx) => (
                    <img key={idx} src={src} alt={`Preview ${idx + 1}`} className="w-24 h-24 object-cover rounded border" />
                  ))}
                </div>
              )}
            </div>

            {/* Submit Button */}
            <div className="flex justify-end space-x-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => window.location.href = '/meeting-rooms'}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading}
              >
                {loading ? 'Updating...' : 'Update Room'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
} 