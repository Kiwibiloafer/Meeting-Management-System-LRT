const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const getUserMenu = async () => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${BASE_URL}/api/menu/sidebar`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });
  if (!response.ok) throw new Error('Failed to fetch user menu');
  return response.json();
};

export const getAllMenus = async () => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${BASE_URL}/api/menu`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });
  if (!response.ok) throw new Error('Failed to fetch menus');
  return response.json();
};

export const getUserPermissions = async (roleId: number) => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${BASE_URL}/api/menu/permissions/${roleId}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });
  if (!response.ok) throw new Error('Failed to fetch user permissions');
  return response.json();
};

export const updateUserPermissions = async (roleId: number, data: any) => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${BASE_URL}/api/menu/permissions/${roleId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to update permissions');
  return response.json();
}; 