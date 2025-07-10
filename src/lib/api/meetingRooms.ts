const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const getMeetingRooms = async () => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${BASE_URL}/api/meeting-rooms`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });
  if (!response.ok) throw new Error('Failed to fetch meeting rooms');
  return response.json();
};

export const getMeetingRoom = async (roomId: number) => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${BASE_URL}/api/meeting-rooms/${roomId}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });
  if (!response.ok) throw new Error('Failed to fetch meeting room');
  return response.json();
};

export const getMeetingRoomAvailability = async (roomId: number, date?: string) => {
  const token = localStorage.getItem('token');
  const url = date 
    ? `${BASE_URL}/api/meeting-rooms/${roomId}/availability?date=${date}`
    : `${BASE_URL}/api/meeting-rooms/${roomId}/availability`;
    
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });
  if (!response.ok) throw new Error('Failed to fetch meeting room availability');
  return response.json();
}; 