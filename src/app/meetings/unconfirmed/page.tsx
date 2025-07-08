"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";

interface Meeting {
  id_meeting: number;
  title: string;
  description: string;
  start_datetime: string;
  end_datetime: string;
  room_name: string;
  pic_name: string;
  status: string;
  participants?: number;
  external?: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

export default function UnconfirmedMeetingsPage() {
  const router = useRouter();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMeetings = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        router.push("/login");
        return;
      }
      const response = await fetch(`${API_BASE_URL}/meeting-approval`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
      if (!response.ok) throw new Error("Failed to fetch meetings");
      const data = await response.json();
      setMeetings(data);
      setError(null);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to fetch meetings");
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id: number, status: "confirmed" | "canceled") => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        router.push("/login");
        return;
      }
      const response = await fetch(`${API_BASE_URL}/meeting-approval/${id}/status`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update status");
      }
      await fetchMeetings();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Failed to update status");
    }
  };

  useEffect(() => {
    fetchMeetings();
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Unconfirmed Meetings</h1>
        {error && <div className="text-red-500">{error}</div>}
        {loading ? (
          <div className="text-center py-8 text-gray-500">Loading...</div>
        ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-1/5">Title</TableHead>
                <TableHead className="w-1/6">Description</TableHead>
                <TableHead className="w-1/8">Start Time</TableHead>
                <TableHead className="w-1/8">End Time</TableHead>
                <TableHead className="w-1/12">Room</TableHead>
                <TableHead className="w-1/12">PIC</TableHead>
                <TableHead className="w-20 text-center">Attendees</TableHead>
                <TableHead className="w-1/12">Status</TableHead>
                <TableHead className="w-1/8">Partner Info</TableHead>
                <TableHead className="w-1/12">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {meetings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center py-8 text-gray-500">
                    No unconfirmed meetings found
                  </TableCell>
                </TableRow>
              ) : (
                meetings.map((meeting) => (
                  <TableRow key={meeting.id_meeting}>
                    <TableCell className="font-medium">{meeting.title}</TableCell>
                    <TableCell className="max-w-32 truncate">{meeting.description}</TableCell>
                    <TableCell>{new Date(meeting.start_datetime).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short", hour12: false })}</TableCell>
                    <TableCell>{new Date(meeting.end_datetime).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short", hour12: false })}</TableCell>
                    <TableCell>{meeting.room_name}</TableCell>
                    <TableCell>{meeting.pic_name}</TableCell>
                    <TableCell className="text-center">{meeting.participants ?? '-'}</TableCell>
                    <TableCell>
                      <span className="px-2 py-1 rounded-full text-xs bg-yellow-100 text-yellow-800">
                        {meeting.status}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        meeting.external ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {meeting.external || 'Internal'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleAction(meeting.id_meeting, "confirmed")}
                        >
                          Confirm
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleAction(meeting.id_meeting, "canceled")}
                        >
                          Cancel
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        )}
      </div>
    </DashboardLayout>
  );
} 