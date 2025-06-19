"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Edit, Trash2, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

interface Facility {
  id_facilities: number;
  name: string;
}

export default function FacilitiesPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [modalFacility, setModalFacility] = useState<Facility | null>(null);
  const [modalName, setModalName] = useState('');
  const [modalLoading, setModalLoading] = useState(false);

  useEffect(() => {
    fetchFacilities();
  }, []);

  const fetchFacilities = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        window.location.href = "/login";
        return;
      }
      const response = await fetch(`${API_BASE_URL}/facilities`, {
        headers: { "Authorization": `Bearer ${token}` },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch facilities");
      }
      const data = await response.json();
      setFacilities(data);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to load facilities");
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setModalMode('add');
    setModalFacility(null);
    setModalName('');
    setShowModal(true);
  };

  const openEditModal = (facility: Facility) => {
    setModalMode('edit');
    setModalFacility(facility);
    setModalName(facility.name);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setModalFacility(null);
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
        setError("Facility name is required");
        setModalLoading(false);
        return;
      }
      if (modalMode === 'add') {
        // Add facility
        const response = await fetch(`${API_BASE_URL}/facilities`, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ name: modalName }),
        });
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to add facility");
        }
        setSuccess("Facility added successfully!");
      } else if (modalMode === 'edit' && modalFacility) {
        // Edit facility
        const response = await fetch(`${API_BASE_URL}/facilities/${modalFacility.id_facilities}`, {
          method: "PUT",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ name: modalName }),
        });
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to update facility");
        }
        setSuccess("Facility updated successfully!");
      }
      closeModal();
      fetchFacilities();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to save facility");
    } finally {
      setModalLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this facility?")) return;
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/facilities/${id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to delete facility");
      }
      setSuccess("Facility deleted successfully!");
      fetchFacilities();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to delete facility");
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Facilities</h1>
          <Button onClick={openAddModal}>
            <Plus className="w-4 h-4 mr-2" /> Add Facility
          </Button>
        </div>
        {error && <div className="mb-4 text-red-600">{error}</div>}
        {success && <div className="mb-4 text-green-600">{success}</div>}
        <div className="bg-white rounded-lg shadow">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {facilities.map((facility) => (
                <TableRow key={facility.id_facilities}>
                  <TableCell>{facility.id_facilities}</TableCell>
                  <TableCell>{facility.name}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditModal(facility)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(facility.id_facilities)}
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

        {/* Modal for Add/Edit Facility */}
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
              <h2 className="text-xl font-bold mb-4">{modalMode === 'add' ? 'Add Facility' : 'Edit Facility'}</h2>
              <form onSubmit={handleModalSubmit} className="space-y-4">
                <div>
                  <label htmlFor="facility-name" className="block text-sm font-medium mb-1">Facility Name</label>
                  <Input
                    id="facility-name"
                    value={modalName}
                    onChange={e => setModalName(e.target.value)}
                    placeholder="Enter facility name"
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