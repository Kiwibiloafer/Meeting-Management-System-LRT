'use client';

import React from 'react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { addUser, updateUser, getUser } from '@/lib/api/users';
import { getAllMenus, getUserPermissions, updateUserPermissions } from '@/lib/api/menu';
import { getRole } from '@/lib/api/roles';
import { DashboardLayout } from '@/components/layout/DashboardLayout';

interface Permission {
  id_menu: number;
  menu: string;
  add_data: boolean;
  view_data: boolean;
  modify_data: boolean;
  remove_data: boolean;
}

export default function RoleForm({ params }: { params: Promise<{ action: string; id: string }> }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const { action, id } = React.use(params);
  const isEdit = action === 'edit';

  useEffect(() => {
    if (isEdit) {
      fetchRoleData();
    } else {
      fetchMenus();
    }
  }, [isEdit]);

  const fetchRoleData = async () => {
    try {
      const [roleData, permissionsData] = await Promise.all([
        getRole(parseInt(id)),
        getUserPermissions(parseInt(id)),
      ]);
      setName(roleData.name);
      setPermissions(permissionsData);
    } catch (error) {
      toast.error('Failed to fetch role data');
    }
  };

  const fetchMenus = async () => {
    try {
      const menus = await getAllMenus();
      const menusWithPermissions = menus.map((menu: any) => ({
        ...menu,
        add_data: false,
        view_data: false,
        modify_data: false,
        remove_data: false,
      }));
      setPermissions(menusWithPermissions);
    } catch (error) {
      toast.error('Failed to fetch menus');
    }
  };

  const handlePermissionChange = (
    menuId: number,
    field: keyof Permission,
    value: boolean
  ) => {
    setPermissions((prev) =>
      prev.map((p) =>
        p.id_menu === menuId ? { ...p, [field]: value } : p
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isEdit) {
        await Promise.all([
          updateUser(parseInt(id), {
            name,
            type: 'ROLE',
          }),
          updateUserPermissions(parseInt(id), { permissions }),
        ]);
      } else {
        const userData = await addUser({
          name,
          type: 'ROLE',
          password: Math.random().toString(36).slice(-8), // Generate random password
        });
        await updateUserPermissions(userData.id_role, { permissions });
      }

      toast.success(`Role ${isEdit ? 'updated' : 'created'} successfully`);
      router.push('/roles');
    } catch (error) {
      toast.error(`Failed to ${isEdit ? 'update' : 'create'} role`);
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-10">
        <h1 className="text-2xl font-bold mb-6">
          {isEdit ? 'Edit Role' : 'Add Role'}
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="name">Role Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {permissions.map((permission) => (
              <Card key={permission.id_menu}>
                <CardHeader>
                  <CardTitle>{permission.menu}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id={`view-${permission.id_menu}`}
                      checked={permission.view_data}
                      onCheckedChange={(checked) =>
                        handlePermissionChange(
                          permission.id_menu,
                          'view_data',
                          checked as boolean
                        )
                      }
                    />
                    <Label htmlFor={`view-${permission.id_menu}`}>View</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id={`add-${permission.id_menu}`}
                      checked={permission.add_data}
                      onCheckedChange={(checked) =>
                        handlePermissionChange(
                          permission.id_menu,
                          'add_data',
                          checked as boolean
                        )
                      }
                    />
                    <Label htmlFor={`add-${permission.id_menu}`}>Add</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id={`modify-${permission.id_menu}`}
                      checked={permission.modify_data}
                      onCheckedChange={(checked) =>
                        handlePermissionChange(
                          permission.id_menu,
                          'modify_data',
                          checked as boolean
                        )
                      }
                    />
                    <Label htmlFor={`modify-${permission.id_menu}`}>Modify</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id={`remove-${permission.id_menu}`}
                      checked={permission.remove_data}
                      onCheckedChange={(checked) =>
                        handlePermissionChange(
                          permission.id_menu,
                          'remove_data',
                          checked as boolean
                        )
                      }
                    />
                    <Label htmlFor={`remove-${permission.id_menu}`}>Remove</Label>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex gap-4">
            <Button type="submit">{isEdit ? 'Update' : 'Create'} Role</Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push('/roles')}
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
} 