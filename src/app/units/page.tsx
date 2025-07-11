"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Edit, Trash2, Plus } from "lucide-react";

interface Unit {
  id_unit: number;
  name: string;
  description: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export default function UnitsPage() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState<null | Unit>(null);
  const [form, setForm] = useState({ name: "", description: "" });
  const [formLoading, setFormLoading] = useState(false);

  const fetchUnits = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE_URL}/units`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch units");
      setUnits(await res.json());
    } catch (e) {
      setError("Failed to load units");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUnits(); }, []);

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this unit?")) return;
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE_URL}/units/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      fetchUnits();
    } catch {
      alert("Failed to delete unit");
    }
  };

  const handleFormSubmit = async (e: any) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const token = localStorage.getItem("token");
      const url = showEdit ? `${API_BASE_URL}/units/${showEdit.id_unit}` : `${API_BASE_URL}/units`;
      const method = showEdit ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error();
      setShowAdd(false); setShowEdit(null); setForm({ name: "", description: "" });
      fetchUnits();
    } catch {
      alert("Failed to save unit");
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Units</h1>
          <Button onClick={() => { setShowAdd(true); setForm({ name: "", description: "" }); }}> <Plus className="w-4 h-4 mr-2" /> Add Unit </Button>
        </div>
        {error && <div className="mb-4 text-red-600">{error}</div>}
        <div className="overflow-x-auto">
          <table className="min-w-full border text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-2 border">No.</th>
                <th className="px-4 py-2 border">Name</th>
                <th className="px-4 py-2 border">Description</th>
                <th className="px-4 py-2 border">Action</th>
              </tr>
            </thead>
            <tbody>
              {units.map((u, i) => (
                <tr key={u.id_unit} className="border-b">
                  <td className="px-4 py-2 border text-center">{i + 1}</td>
                  <td className="px-4 py-2 border">{u.name}</td>
                  <td className="px-4 py-2 border">{u.description}</td>
                  <td className="px-4 py-2 border text-center">
                    <Button size="sm" variant="outline" className="mr-2" onClick={() => { setShowEdit(u); setForm({ name: u.name, description: u.description }); }}><Edit className="w-4 h-4" /></Button>
                    <Button size="sm" variant="outline" onClick={() => handleDelete(u.id_unit)}><Trash2 className="w-4 h-4" /></Button>
                  </td>
                </tr>
              ))}
              {units.length === 0 && !loading && (
                <tr><td colSpan={4} className="text-center py-4">No units found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {/* Add/Edit Popup */}
        {(showAdd || showEdit) && (
          <div className="fixed inset-0 bg-black bg-opacity-30 backdrop-blur-sm flex items-center justify-center z-50" onClick={e => { if (e.target === e.currentTarget) { setShowAdd(false); setShowEdit(null); } }}>
            <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
              <h2 className="text-xl font-bold mb-4">{showEdit ? "Edit" : "Add"} Unit</h2>
              <form onSubmit={handleFormSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required disabled={formLoading} />
                </div>
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Input id="description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} required disabled={formLoading} />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" onClick={() => { setShowAdd(false); setShowEdit(null); }} disabled={formLoading}>Cancel</Button>
                  <Button type="submit" disabled={formLoading}>{formLoading ? "Saving..." : "Save"}</Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
} 