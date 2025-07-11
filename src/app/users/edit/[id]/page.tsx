"use client";

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, X } from 'lucide-react';
import Image from 'next/image';
import CropImageModal from '@/components/CropImageModal';

interface Department {
  id_department: number;
  name: string;
}

interface Role {
  id_role: number;
  name: string;
}

interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  NIPP: string;
  id_department: number;
  id_role: number;
  status: string;
  id_images?: number; // Add id_images to the interface
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export default function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: userId } = use(params);
  const router = useRouter();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    NIPP: '',
    id_department: '',
    id_role: '',
    status: '',
    id_images: '', // tambahkan id_images
  });
  const [imagePreview, setImagePreview] = useState<string | undefined>(undefined);
  const [uploading, setUploading] = useState(false);
  const [showCropper, setShowCropper] = useState(false);
  const [rawImage, setRawImage] = useState<string | null>(null);
  const [croppedBlob, setCroppedBlob] = useState<Blob | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Check if we're in browser environment
        if (typeof window === 'undefined') return;

        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/login');
          return;
        }

        // Fetch user data
        const userResponse = await fetch(`${API_BASE_URL}/users/${userId}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (!userResponse.ok) {
          const errorData = await userResponse.json();
          throw new Error(errorData.error || 'Failed to fetch user data');
        }

        const userData = await userResponse.json();
        console.log('Fetched user data:', userData);

        // Fetch departments and roles
        const [departmentsRes, rolesRes] = await Promise.all([
          fetch(`${API_BASE_URL}/departments`, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          }),
          fetch(`${API_BASE_URL}/roles`, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          }),
        ]);

        if (!departmentsRes.ok || !rolesRes.ok) {
          throw new Error('Failed to fetch form data');
        }

        const [departmentsData, rolesData] = await Promise.all([
          departmentsRes.json(),
          rolesRes.json(),
        ]);

        console.log('Fetched departments:', departmentsData);
        console.log('Fetched roles:', rolesData);

        setDepartments(departmentsData);
        setRoles(rolesData);
        setFormData({
          name: userData.name || '',
          email: userData.email || '',
          password: '',
          phone: userData.phone || '',
          NIPP: userData.NIPP ? userData.NIPP.toString() : '',
          id_department: userData.id_department?.toString() || '',
          id_role: userData.id_role?.toString() || '',
          status: userData.status || 'active',
          id_images: userData.id_images ? userData.id_images.toString() : '',
        });
        // Always set imagePreview from DB if available
        if (userData.id_images) {
          setImagePreview(`${API_BASE_URL}/images/${userData.id_images}`);
        } else {
          setImagePreview(undefined);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        setError(error instanceof Error ? error.message : 'Failed to load user data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [userId, router]);

  const validatePassword = (password: string) => {
    // Minimal 8 karakter, ada huruf besar, kecil, angka, dan simbol
    const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/;
    return regex.test(password);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    if (formData.password && !validatePassword(formData.password)) {
      setPasswordError('Password must be at least 8 characters, include uppercase, lowercase, number, and symbol.');
      setLoading(false);
      return;
    }

    try {
      // Check if we're in browser environment
      if (typeof window === 'undefined') return;

      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update user');
      }

      alert('User updated successfully');
      router.push('/users');
    } catch (error) {
      console.error('Error updating user:', error);
      setError(error instanceof Error ? error.message : 'Failed to update user');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (name === 'password') {
      if (value && !validatePassword(value)) {
        setPasswordError('Password must be at least 8 characters, include uppercase, lowercase, number, and symbol.');
      } else {
        setPasswordError(null);
      }
    }
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Convert file to data URL for cropper
    const reader = new FileReader();
    reader.onload = () => {
      setRawImage(reader.result as string);
      setShowCropper(true);
    };
    reader.readAsDataURL(file);
  };

  const handleCropComplete = async (cropped: Blob, croppedUrl: string) => {
    setCroppedBlob(cropped);
    setImagePreview(croppedUrl);
    setUploading(true);
    try {
      const formDataImg = new FormData();
      formDataImg.append('images', cropped, 'cropped.jpg');
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/images/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formDataImg
      });
      if (!res.ok) throw new Error('Failed to upload image');
      const data = await res.json();
      setFormData(prev => ({ ...prev, id_images: data.ids[0].toString() }));
      setImagePreview(`${API_BASE_URL}/images/${data.ids[0]}`);
    } catch (err) {
      alert('Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = () => {
    setImagePreview(undefined);
    setFormData(prev => ({ ...prev, id_images: '' }));
    setCroppedBlob(null);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
            <div className="text-lg">Loading user data...</div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-4">
        <div className="flex items-center space-x-4 mb-4">
          <Button
            variant="outline"
            onClick={() => router.push('/users')}
            className="flex items-center space-x-2"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Users</span>
          </Button>
          <h1 className="text-3xl font-bold">Edit User</h1>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <div className="bg-white rounded-lg shadow-md p-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name" className="text-base">Name</Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="Enter name"
                    className="w-full mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="email" className="text-base">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    placeholder="Enter email"
                    className="w-full mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="password" className="text-base">Password (leave blank to keep current)</Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter new password"
                    className="w-full mt-1"
                  />
                  {passwordError && (
                    <div className="text-red-500 text-sm mt-1">{passwordError}</div>
                  )}
                </div>

                <div>
                  <Label htmlFor="phone" className="text-base">Phone</Label>
                  <Input
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    required
                    placeholder="Enter phone number"
                    className="w-full mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="NIPP" className="text-base">NIPP</Label>
                  <Input
                    id="NIPP"
                    name="NIPP"
                    value={formData.NIPP}
                    onChange={handleChange}
                    required
                    placeholder="Enter NIPP"
                    className="w-full mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="profile_image">Profile Image</Label>
                  <Input
                    id="profile_image"
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    disabled={uploading}
                  />
                  <CropImageModal
                    open={showCropper}
                    image={rawImage ?? null}
                    onClose={() => setShowCropper(false)}
                    onCropComplete={handleCropComplete}
                  />
                  {imagePreview ? (
                    <div className="mt-2 flex items-center space-x-2">
                      <div className="relative">
                        <Image 
                          src={imagePreview} 
                          alt="Profile Preview" 
                          width={80} 
                          height={80} 
                          className="rounded-full object-cover" 
                          unoptimized
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={handleRemoveImage}
                          className="absolute -top-2 -right-2 h-6 w-6 bg-white border border-gray-300 rounded-full hover:bg-red-50"
                        >
                          <X className="h-3 w-3 text-red-500" />
                        </Button>
                      </div>
                      <span className="text-sm text-gray-500">Click X to remove</span>
                    </div>
                  ) : (
                    <div className="mt-2 text-sm text-gray-500">
                      No profile image selected
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="id_department" className="text-base">Department</Label>
                  <Select
                    value={formData.id_department}
                    onValueChange={(value) => handleSelectChange('id_department', value)}
                  >
                    <SelectTrigger className="w-full mt-1">
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((department) => (
                        <SelectItem key={department.id_department} value={department.id_department.toString()}>
                          {department.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="id_role" className="text-base">Role</Label>
                  <Select
                    value={formData.id_role}
                    onValueChange={(value) => handleSelectChange('id_role', value)}
                  >
                    <SelectTrigger className="w-full mt-1">
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      {roles.map((role) => (
                        <SelectItem key={role.id_role} value={role.id_role.toString()}>
                          {role.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="status" className="text-base">Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) => handleSelectChange('status', value)}
                  >
                    <SelectTrigger className="w-full mt-1">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/users')}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Updating...' : 'Update User'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
} 