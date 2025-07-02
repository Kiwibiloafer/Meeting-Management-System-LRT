const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const getRoles = async () => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${BASE_URL}/api/roles`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });
  if (!response.ok) throw new Error('Failed to fetch roles');
  return response.json();
};

export const deleteRole = async (roleId: number) => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${BASE_URL}/api/roles/${roleId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });
  if (!response.ok) throw new Error('Failed to delete role');
  return response.json();
};

export const getRole = async (roleId: number) => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${BASE_URL}/api/roles/${roleId}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });
  if (!response.ok) throw new Error('Failed to fetch role');
  return response.json();
};

export const addRole = async (data: { name: string }) => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${BASE_URL}/api/roles`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to create role');
  return response.json();
};

export const updateRole = async (roleId: number, data: { name: string }) => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${BASE_URL}/api/roles/${roleId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to update role');
  return response.json();
}; 