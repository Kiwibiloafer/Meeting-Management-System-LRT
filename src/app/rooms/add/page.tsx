"use client";

import { useEffect, useState, useRef } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft } from 'lucide-react';
import dynamic from "next/dynamic";
import type { OptionType } from "@/components/ui/multi-select";
const MultiSelect = dynamic(() => import("@/components/ui/multi-select").then(mod => mod.default), { ssr: false });

interface Facility {
  id_facilities: number;
  name: string;
}

interface Location {
  id_location: number;
  location: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export default function AddRoomPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [selectedFacilities, setSelectedFacilities] = useState<OptionType[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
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

  useEffect(() => {
    fetchFacilities();
    fetchLocations();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Convert facilities to options format for MultiSelect
  const facilityOptions: OptionType[] = facilities.map(facility => ({
    value: facility.id_facilities.toString(),
    label: facility.name
  }));

  const handleFacilitiesChange = (selected: OptionType[]) => {
    setSelectedFacilities(selected);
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
      let id_images = '';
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
        id_images = uploadData.ids.join(',');
      }

      const roomData = {
        ...formData,
        id_location: parseInt(formData.id_location),
        capacity: parseInt(formData.capacity),
        id_facilities: selectedFacilities.map(f => f.value).join(', '),
        id_images,
      };

      const response = await fetch(`${API_BASE_URL}/rooms`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(roomData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create room');
      }

      setSuccess('Room created successfully!');
      setFormData({ name: '', capacity: '', id_location: '', status: 'available' });
      setSelectedFacilities([]);
      setSelectedImages([]);
      setImagePreviews([]);
      setTimeout(() => { window.location.href = '/meeting-rooms'; }, 2000);
    } catch (error) {
      console.error('Error creating room:', error);
      setError(error instanceof Error ? error.message : 'Failed to create room');
    } finally {
      setLoading(false);
    }
  };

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
            <h1 className="text-3xl font-bold">Add New Room</h1>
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
              <div className="mt-2">
                <MultiSelect
                  options={facilityOptions}
                  value={selectedFacilities}
                  onChange={handleFacilitiesChange}
                  placeholder="Select facilities..."
                  isDisabled={facilities.length === 0}
                />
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
              {/* Preview */}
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
                {loading ? 'Creating...' : 'Create Room'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
} 