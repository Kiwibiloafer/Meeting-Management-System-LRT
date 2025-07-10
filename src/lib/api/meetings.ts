export interface BookMeetingPayload {
  id_room: number;
  title: string;
  description: string;
  participants: number;
  start_datetime: string;
  end_datetime: string;
  external: string | null;
  status: string;
}

export async function bookMeeting(payload: BookMeetingPayload) {
  const response = await fetch('/api/meetings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to book meeting');
  }
  return response.json();
} 