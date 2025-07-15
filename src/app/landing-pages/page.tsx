"use client";
import React, { useEffect, useState } from "react";

// Helper to format date as YYYY-MM-DD
function formatDate(date: Date) {
  return date.toISOString().split("T")[0];
}

const getWeekDates = () => {
  const today = new Date();
  const week: Date[] = [];
  for (let i = -today.getDay(); i < 7 - today.getDay(); i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    week.push(d);
  }
  return week;
};

const columns = [
  { key: "title", label: "Title" },
  { key: "time", label: "Time" },
  { key: "room", label: "Room" },
  { key: "location", label: "Location" },
  { key: "participants", label: "Participants" },
  { key: "pic", label: "PIC" },
  { key: "description", label: "Description" },
  { key: "partner", label: "Partner" },
];

export default function LandingPage() {
  const [selectedDate, setSelectedDate] = useState(formatDate(new Date()));
  const [meetings, setMeetings] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [locations, setLocations] = useState<any[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<string>("");
  const weekDates = getWeekDates();

  useEffect(() => {
    // Fetch locations
    fetch('http://localhost:3001/api/landing/locations')
      .then((res) => res.json())
      .then((data) => setLocations(data))
      .catch(() => setLocations([]));
  }, []);

  useEffect(() => {
    setLoading(true);
    fetch('http://localhost:3001/api/landing/meetings?date=' + selectedDate)
      .then((res) => res.json())
      .then((data) => setMeetings(data))
      .finally(() => setLoading(false));
  }, [selectedDate]);

  // Filter meetings by selectedLocation if set
  const filteredMeetings = selectedLocation
    ? meetings.filter((m) => m.location === selectedLocation)
    : meetings;

  return (
    <div className="p-6">
      <div className="flex justify-between mb-4">
        <div className="flex gap-2">
          {weekDates.map((date, idx) => {
            const dStr = formatDate(date);
            return (
              <button
                key={dStr}
                className={`px-4 py-2 rounded shadow border ${selectedDate === dStr ? "bg-blue-600 text-white" : "bg-white text-gray-800"}`}
                onClick={() => setSelectedDate(dStr)}
              >
                {date.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" })}
              </button>
            );
          })}
        </div>
        <div>
          <select
            className="border rounded px-3 py-2"
            value={selectedLocation}
            onChange={e => setSelectedLocation(e.target.value)}
          >
            <option value="">All Locations</option>
            {locations.map((loc: any) => (
              <option key={loc.id_location} value={loc.location}>{loc.location}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full border border-gray-200 rounded-lg">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} className="px-4 py-2 bg-gray-100 border-b text-left whitespace-nowrap">{col.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={columns.length} className="text-center py-8">Loading...</td></tr>
            ) : filteredMeetings.length === 0 ? (
              <tr><td colSpan={columns.length} className="text-center py-8">No meetings found.</td></tr>
            ) : (
              filteredMeetings.map((m) => (
                <tr key={m.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2">{m.title}</td>
                  <td className="px-4 py-2">{m.time ? new Date(m.time.split(' - ')[0]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' - ' + new Date(m.time.split(' - ')[1]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</td>
                  <td className="px-4 py-2">{m.room}</td>
                  <td className="px-4 py-2">{m.location}</td>
                  <td className="px-4 py-2">{m.participants}</td>
                  <td className="px-4 py-2">{m.pic}</td>
                  <td className="px-4 py-2">{m.description}</td>
                  <td className="px-4 py-2">{m.partner}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
} 