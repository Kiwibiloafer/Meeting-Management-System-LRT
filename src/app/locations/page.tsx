"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Edit, Trash2, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

interface Location {
  id_location: number;
  location: string;
}

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [modalLocation, setModalLocation] = useState<Location | null>(null);
  const [modalName, setModalName] = useState('');
  const [modalLoading, setModalLoading] = useState(false);

  useEffect(() => {
    fetchLocations();
  }, []);

  const fetchLocations = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        window.location.href = "/login";
        return;
      }
      const response = await fetch(`${API_BASE_URL}/locations`, {
        headers: { "Authorization": `Bearer ${token}` },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch locations");
      }
      const data = await response.json();
      setLocations(data);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to load locations");
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setModalMode('add');
    setModalLocation(null);
    setModalName('');
    setShowModal(true);
  };

  const openEditModal = (location: Location) => {
    setModalMode('edit');
    setModalLocation(location);
    setModalName(location.location);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setModalLocation(null);
    setModalName('');
    setModalLoading(false);
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        window.location.href = "/login";
        return;
      }
      if (!modalName.trim()) {
        setError("Location name is required");
        setModalLoading(false);
        return;
      }
      if (modalMode === 'add') {
        // Add location
        const response = await fetch(`${API_BASE_URL}/locations`, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ location: modalName }),
        });
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to add location");
        }
        setSuccess("Location added successfully!");
      } else if (modalMode === 'edit' && modalLocation) {
        // Edit location
        const response = await fetch(`${API_BASE_URL}/locations/${modalLocation.id_location}`, {
          method: "PUT",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ location: modalName }),
        });
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to update location");
        }
        setSuccess("Location updated successfully!");
      }
      closeModal();
      fetchLocations();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to save location");
    } finally {
      setModalLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this location?")) return;
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/locations/${id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to delete location");
      }
      setSuccess("Location deleted successfully!");
      fetchLocations();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to delete location");
    }
  };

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
          <h1 className="text-3xl font-bold">Locations</h1>
          <Button onClick={openAddModal}>
            <Plus className="w-4 h-4 mr-2" /> Add Location
          </Button>
        </div>
        {error && <div className="mb-4 text-red-600">{error}</div>}
        {success && <div className="mb-4 text-green-600">{success}</div>}
        <div className="bg-white rounded-lg shadow">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Location Name</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {locations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center py-8 text-gray-500">
                    No locations found
                  </TableCell>
                </TableRow>
              ) : (
                locations.map((location) => (
                  <TableRow key={location.id_location}>
                    <TableCell>{location.id_location}</TableCell>
                    <TableCell>{location.location}</TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditModal(location)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(location.id_location)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Modal for Add/Edit Location */}
        {showModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm"
            style={{ background: 'rgba(255,255,255,0.2)' }}
            onClick={closeModal}
          >
            <div
              className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md relative"
              onClick={e => e.stopPropagation()}
            >
              <button
                className="absolute top-2 right-2 text-gray-500 hover:text-gray-700 text-2xl"
                onClick={closeModal}
                aria-label="Close"
              >
                ×
              </button>
              <h2 className="text-xl font-bold mb-4">{modalMode === 'add' ? 'Add Location' : 'Edit Location'}</h2>
              <form onSubmit={handleModalSubmit} className="space-y-4">
                <div>
                  <label htmlFor="location-name" className="block text-sm font-medium mb-1">Location Name</label>
                  <Input
                    id="location-name"
                    value={modalName}
                    onChange={e => setModalName(e.target.value)}
                    placeholder="Enter location name"
                    required
                  />
                </div>
                <div className="flex justify-end space-x-2 pt-2">
                  <Button type="button" variant="outline" onClick={closeModal}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={modalLoading}>
                    {modalLoading ? (modalMode === 'add' ? 'Adding...' : 'Saving...') : (modalMode === 'add' ? 'Add' : 'Save')}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
} 