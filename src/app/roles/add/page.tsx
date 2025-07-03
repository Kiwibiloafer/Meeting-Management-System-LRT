"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { addUser } from "@/lib/api/users";
import { getAllMenus, updateUserPermissions } from "@/lib/api/menu";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { addRole } from '@/lib/api/roles';

interface Permission {
  id_menu: number;
  menu: string;
  add_data: boolean;
  view_data: number;
  modify_data: number;
  remove_data: number;
}

export default function AddRolePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [permissions, setPermissions] = useState<Permission[]>([]);

  useEffect(() => {
    fetchMenus();
  }, []);

  const fetchMenus = async () => {
    try {
      const menus = await getAllMenus();
      const menusWithPermissions = menus.map((menu: any) => ({
        ...menu,
        add_data: false,
        view_data: 1,
        modify_data: 1,
        remove_data: 1,
      }));
      setPermissions(menusWithPermissions);
    } catch (error) {
      toast.error("Failed to fetch menus");
    }
  };

  const handlePermissionChange = (
    menuId: number,
    field: keyof Permission,
    value: number | boolean
  ) => {
    setPermissions((prev) =>
      prev.map((p) => {
        if (p.id_menu !== menuId) return p;
        // Jika view_data diubah ke 1, reset add/modify/remove
        if (field === 'view_data' && value === 1) {
          return {
            ...p,
            view_data: 1,
            add_data: false,
            modify_data: 1,
            remove_data: 1,
          };
        }
        // Jika mencoba mengubah add/modify/remove saat view_data === 1, abaikan
        if ((field === 'add_data' || field === 'modify_data' || field === 'remove_data') && p.view_data === 1) {
          return p;
        }
        return { ...p, [field]: value };
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const roleData = await addRole({ name });
      await updateUserPermissions(roleData.id_role, { permissions });
      toast.success("Role created successfully");
      router.push("/roles");
    } catch (error) {
      toast.error("Failed to create role");
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-10">
        <h1 className="text-2xl font-bold mb-6">Add Role</h1>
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
                    <Label htmlFor={`view-${permission.id_menu}`}>View</Label>
                    <input
                      type="checkbox"
                      id={`view-everyone-${permission.id_menu}`}
                      checked={permission.view_data === 2}
                      onChange={() => handlePermissionChange(permission.id_menu, 'view_data', permission.view_data === 2 ? 1 : 2)}
                    />
                    <Label htmlFor={`view-everyone-${permission.id_menu}`}>Everyone</Label>
                    <input
                      type="checkbox"
                      id={`view-self-${permission.id_menu}`}
                      checked={permission.view_data === 3}
                      onChange={() => handlePermissionChange(permission.id_menu, 'view_data', permission.view_data === 3 ? 1 : 3)}
                    />
                    <Label htmlFor={`view-self-${permission.id_menu}`}>Only Self</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id={`add-${permission.id_menu}`}
                      checked={permission.view_data === 1 ? false : permission.add_data}
                      disabled={permission.view_data === 1}
                      onCheckedChange={(checked) =>
                        handlePermissionChange(
                          permission.id_menu,
                          "add_data",
                          checked as boolean
                        )
                      }
                    />
                    <Label htmlFor={`add-${permission.id_menu}`}>Add</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Label htmlFor={`modify-${permission.id_menu}`}>Modify</Label>
                    <input
                      type="checkbox"
                      id={`modify-everyone-${permission.id_menu}`}
                      checked={permission.view_data === 1 ? false : permission.modify_data === 2}
                      disabled={permission.view_data === 1}
                      onChange={() => handlePermissionChange(permission.id_menu, 'modify_data', permission.modify_data === 2 ? 1 : 2)}
                    />
                    <Label htmlFor={`modify-everyone-${permission.id_menu}`}>Everyone</Label>
                    <input
                      type="checkbox"
                      id={`modify-self-${permission.id_menu}`}
                      checked={permission.view_data === 1 ? false : permission.modify_data === 3}
                      disabled={permission.view_data === 1}
                      onChange={() => handlePermissionChange(permission.id_menu, 'modify_data', permission.modify_data === 3 ? 1 : 3)}
                    />
                    <Label htmlFor={`modify-self-${permission.id_menu}`}>Only Self</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Label htmlFor={`remove-${permission.id_menu}`}>Remove</Label>
                    <input
                      type="checkbox"
                      id={`remove-everyone-${permission.id_menu}`}
                      checked={permission.view_data === 1 ? false : permission.remove_data === 2}
                      disabled={permission.view_data === 1}
                      onChange={() => handlePermissionChange(permission.id_menu, 'remove_data', permission.remove_data === 2 ? 1 : 2)}
                    />
                    <Label htmlFor={`remove-everyone-${permission.id_menu}`}>Everyone</Label>
                    <input
                      type="checkbox"
                      id={`remove-self-${permission.id_menu}`}
                      checked={permission.view_data === 1 ? false : permission.remove_data === 3}
                      disabled={permission.view_data === 1}
                      onChange={() => handlePermissionChange(permission.id_menu, 'remove_data', permission.remove_data === 3 ? 1 : 3)}
                    />
                    <Label htmlFor={`remove-self-${permission.id_menu}`}>Only Self</Label>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="flex gap-4">
            <Button type="submit">Create Role</Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/roles")}
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
} 