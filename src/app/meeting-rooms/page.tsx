"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Building2, 
  Users, 
  Calendar, 
  MapPin, 
  Wifi, 
  Monitor, 
  Video, 
  Coffee,
  Search,
  Filter,
  RefreshCw,
  Clock,
  User
} from 'lucide-react';
import { getMeetingRooms } from '@/lib/api/meetingRooms';
import { getMeetingRoomAvailability } from '@/lib/api/meetingRooms';
import { format } from 'date-fns';

interface MeetingRoom {
  id: number;
  name: string;
  capacity: number;
  floor: number;
  description: string;
  image: string;
  location: {
    id: number;
    name: string;
  };
  facilities: Array<{
    id: number;
    name: string;
    icon: string;
  }>;
  status: 'available' | 'unavailable';
  todaysMeetings: Array<{
    id_meeting: number;
    title: string;
    start_datetime: string;
    end_datetime: string;
    status: string;
  }>;
  nextMeeting: {
    id_meeting: number;
    title: string;
    start_datetime: string;
    end_datetime: string;
    status: string;
  } | null;
  totalMeetings: number;
}

const facilityIcons: { [key: string]: any } = {
  'wifi': Wifi,
  'monitor': Monitor,
  'video': Video,
  'coffee': Coffee,
  'users': Users,
  'building': Building2,
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export default function MeetingRoomsPage() {
  const router = useRouter();
  const [meetingRooms, setMeetingRooms] = useState<MeetingRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedRoom, setSelectedRoom] = useState<MeetingRoom | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [roomSchedule, setRoomSchedule] = useState<any>(null);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<{start: string, end: string} | null>(null);
  const [bookingForm, setBookingForm] = useState({
    title: '',
    description: '',
    participants: '',
    partnerType: 'internal',
    partnerName: '',
  });
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingRange, setBookingRange] = useState<{ start: number | null; end: number | null }>({ start: null, end: null });
  const [hoverHour, setHoverHour] = useState<number | null>(null);
  const [hasExternal, setHasExternal] = useState(false);

  const fetchMeetingRooms = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getMeetingRooms();
      setMeetingRooms(data);
    } catch (error) {
      console.error('Error fetching meeting rooms:', error);
      setError(error instanceof Error ? error.message : 'Failed to fetch meeting rooms');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeetingRooms();
  }, []);

  // Fetch room schedule when modal is opened or date changes
  useEffect(() => {
    if (showModal && selectedRoom) {
      setScheduleLoading(true);
      getMeetingRoomAvailability(selectedRoom.id, format(selectedDate, 'yyyy-MM-dd'))
        .then(data => setRoomSchedule(data))
        .catch(() => setRoomSchedule(null))
        .finally(() => setScheduleLoading(false));
    }
  }, [showModal, selectedRoom, selectedDate]);

  // Update the timeSlots to represent 30-minute intervals from 08:00 to 17:00
  const timeSlots = Array.from({ length: 18 }, (_, i) => {
    const hour = 8 + Math.floor(i / 2);
    const minute = i % 2 === 0 ? '00' : '30';
    const start = `${hour.toString().padStart(2, '0')}:${minute}`;
    const endMinute = i % 2 === 0 ? '30' : '00';
    const endHour = i % 2 === 0 ? hour : hour + 1;
    const end = `${endHour.toString().padStart(2, '0')}:${endMinute}`;
    return { start, end };
  });

  // Helper: get slot status for the horizontal bar (30-min interval)
  const getSlotStatus = (slot: {start: string, end: string}) => {
    if (!roomSchedule) return 'available';
    const slotStart = new Date(`${format(selectedDate, 'yyyy-MM-dd')}T${slot.start}:00`);
    const slotEnd = new Date(`${format(selectedDate, 'yyyy-MM-dd')}T${slot.end}:00`);
    for (const meeting of roomSchedule.meetings || []) {
      const meetingStart = new Date(meeting.start_datetime);
      const meetingEnd = new Date(meeting.end_datetime);
      if (
        (slotStart >= meetingStart && slotStart < meetingEnd) ||
        (slotEnd > meetingStart && slotEnd <= meetingEnd) ||
        (slotStart <= meetingStart && slotEnd >= meetingEnd)
      ) {
        return 'full';
      }
    }
    return 'available';
  };

  // Helper: get hour status for the horizontal bar
  const getHourStatus = (room: MeetingRoom) => {
    const statuses: ('green' | 'yellow' | 'red')[] = [];
    const startHour = 8;
    const endHour = 17;
    for (let i = startHour; i < endHour; i++) {
      const slot = { start: `${i.toString().padStart(2, '0')}:00`, end: `${i.toString().padStart(2, '0')}:30` };
      if (getSlotStatus(slot) === 'full') {
        statuses.push('red');
      } else if (getSlotStatus(slot) === 'available') {
        statuses.push('green');
      } else {
        statuses.push('yellow');
      }
    }
    return statuses;
  };

  // Handle booking form submit - Updated to match book-meeting page logic
  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoom || bookingRange.start === null || bookingRange.end === null) return;
    
    setBookingLoading(true);
    setBookingError('');

    // Validation
    if (!bookingForm.title || !bookingForm.description || !bookingForm.participants) {
      setBookingError('Please fill in all required fields.');
      setBookingLoading(false);
      return;
    }

    if (isNaN(Number(bookingForm.participants))) {
      setBookingError('Please enter a valid number of participants.');
      setBookingLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      // Get the selected time slots
      const startSlot = timeSlots[Math.min(bookingRange.start, bookingRange.end)];
      const endSlot = timeSlots[Math.max(bookingRange.start, bookingRange.end)];

      // Create meeting using the same API structure as book-meeting page
      const meetingResponse = await fetch(`${API_BASE_URL}/meetings`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: bookingForm.title,
          description: bookingForm.description,
          start_datetime: `${format(selectedDate, 'yyyy-MM-dd')}T${startSlot.start}:00`,
          end_datetime: `${format(selectedDate, 'yyyy-MM-dd')}T${endSlot.end}:00`,
          id_room: selectedRoom.id,
          participants: parseInt(bookingForm.participants),
          external: hasExternal ? bookingForm.partnerName : null,
          status: 'unconfirmed'
        }),
      });

      if (!meetingResponse.ok) {
        const errorData = await meetingResponse.json();
        throw new Error(errorData.error || 'Failed to create meeting');
      }

      const meetingData = await meetingResponse.json();

      setBookingSuccess(true);
      setTimeout(() => {
        setShowModal(false);
        setBookingSuccess(false);
        setBookingRange({ start: null, end: null });
        setBookingForm({ title: '', description: '', participants: '', partnerType: 'internal', partnerName: '' });
        setHasExternal(false);
        fetchMeetingRooms();
      }, 1500);
    } catch (error) {
      console.error('Error creating meeting:', error);
      setBookingError(error instanceof Error ? error.message : 'Failed to create meeting');
    } finally {
      setBookingLoading(false);
    }
  };

  const filteredRooms = meetingRooms.filter(room => {
    const matchesSearch = room.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         room.location.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         room.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'unavailable':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'available':
        return 'Available';
      case 'unavailable':
        return 'Unavailable';
      default:
        return 'Unknown';
    }
  };

  const formatTime = (datetime: string) => {
    return new Date(datetime).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  };

  const getUniqueFloors = () => {
    const floors = [...new Set(meetingRooms.map(room => room.floor))];
    return floors.sort((a, b) => a - b);
  };

  const getRoomImages = (imageField: string | undefined) => {
    let images: string[] = ['/default-room.png'];
    if (imageField) {
      const ids = imageField.split(',').map(id => id.trim()).filter(Boolean);
      if (ids.length > 0) {
        images = ids.map(id => `${API_BASE_URL.replace('/api', '')}/api/images/${id}`);
      }
    }
    return images;
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
            <div className="text-lg">Loading meeting rooms...</div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-full space-y-4">
          <div className="text-red-500 text-center max-w-md">{error}</div>
          <Button
            onClick={fetchMeetingRooms}
            className="flex items-center space-x-2"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Retry</span>
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold">Meeting Rooms</h1>
          <div className="flex space-x-2">
            <Button
              onClick={fetchMeetingRooms}
              variant="outline"
              className="flex items-center space-x-2"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Refresh</span>
            </Button>
          </div>
        </div>

        {/* Filters: Search & Date Picker */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search rooms..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <input
            type="date"
            value={format(selectedDate, 'yyyy-MM-dd')}
            onChange={e => setSelectedDate(new Date(e.target.value))}
            className="border rounded px-3 py-2 text-sm"
          />
        </div>

        {/* Meeting Rooms Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredRooms.length === 0 ? (
            <div className="col-span-full text-center py-8 text-gray-500">
              No meeting rooms found
            </div>
          ) : (
            filteredRooms.map((room) => (
              <Card
                key={room.id}
                className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => { setSelectedRoom(room); setShowModal(true); }}
              >
                <div className="relative">
                  <div className="h-48 bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-950 dark:to-indigo-900 flex items-center justify-center overflow-hidden">
                    <img
                      src={getRoomImages(room.image)[0]}
                      alt={room.name}
                      className="w-full h-full object-cover"
                      onError={e => { e.currentTarget.onerror = null; e.currentTarget.src = '/default-room.png'; }}
                    />
                  </div>
                  <Badge 
                    className={`absolute top-2 right-2 ${room.status === 'available' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'}`}
                  >
                    {room.status === 'available' ? 'Available' : 'Unavailable'}
                  </Badge>
                </div>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">{room.name}</CardTitle>
                  <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                    <MapPin className="h-4 w-4 mr-1" />
                    {room.location.name} • Floor {room.floor}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center">
                      <Users className="h-4 w-4 mr-1 text-gray-500" />
                      <span>{room.capacity} people</span>
                    </div>
                  </div>
                  {room.description && (
                    <p className="text-sm text-gray-600 dark:text-gray-300 overflow-hidden text-ellipsis whitespace-nowrap">
                      {room.description}
                    </p>
                  )}
                  {/* Facilities */}
                  {room.facilities.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Facilities:
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {room.facilities.slice(0, 4).map((facility) => {
                          const IconComponent = facilityIcons[facility.icon?.toLowerCase?.()] || Building2;
                          return (
                            <Badge key={facility.id} variant="secondary" className="text-xs">
                              <IconComponent className="h-3 w-3 mr-1" />
                              {facility.name}
                            </Badge>
                          );
                        })}
                        {room.facilities.length > 4 && (
                          <Badge variant="secondary" className="text-xs">
                            +{room.facilities.length - 4} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Modal Pop-up */}
        {showModal && selectedRoom && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
            <div className="bg-white rounded-lg shadow-lg p-6 max-w-4xl w-full relative overflow-y-auto max-h-[90vh]">
              <button className="absolute top-2 right-2 text-gray-500 hover:text-gray-700" onClick={() => { setShowModal(false); setBookingRange({ start: null, end: null }); setBookingForm({ title: '', description: '', participants: '', partnerType: 'internal', partnerName: '' }); setSelectedSlot(null); setHasExternal(false); }}>&times;</button>
              {/* Gambar ruangan */}
              <div className="flex flex-col items-center">
                <img
                  src={getRoomImages(selectedRoom.image)[0]}
                  alt={selectedRoom.name}
                  className="w-full max-h-56 object-cover rounded mb-4"
                  onError={e => { e.currentTarget.onerror = null; e.currentTarget.src = '/default-room.png'; }}
                />
                <div className="flex items-center gap-2 mb-2">
                  <Building2 className="text-yellow-500 w-8 h-8" />
                  <span className="text-2xl font-bold">{selectedRoom.name}</span>
                </div>
                <div className="flex flex-wrap gap-4 text-gray-600 text-sm mb-2">
                  <span><MapPin className="inline w-4 h-4 mr-1" />Floor {selectedRoom.floor}</span>
                  <span><Users className="inline w-4 h-4 mr-1" />Capacity {selectedRoom.capacity} people</span>
                  <span><Calendar className="inline w-4 h-4 mr-1" />{format(selectedDate, 'dd/MM/yyyy')}</span>
                </div>
                {/* Fasilitas */}
                <div className="flex flex-wrap gap-2 mb-2">
                  {selectedRoom.facilities.map(facility => (
                    <Badge key={facility.id} variant="secondary" className="flex items-center gap-1 text-yellow-700 border-yellow-400 bg-yellow-50">
                      {facility.name}
                    </Badge>
                  ))}
                </div>
                {/* Bar jam */}
                <div className="px-8 mb-2">
  <div
    className="flex flex-row flex-wrap gap-2 mb-1 justify-center pt-2 pb-1"
    style={{
      scrollbarWidth: 'thin',
      scrollbarColor: typeof window !== 'undefined' && document.documentElement.classList.contains('dark') ? '#fde047 #23272e' : '#ffe082 #fff',
    }}
  >
    {timeSlots.map((slot, idx) => {
      let isInRange = false;
      if (bookingRange.start !== null) {
        let rangeStart = bookingRange.start;
        let rangeEnd = bookingRange.end !== null ? bookingRange.end : hoverHour;
        if (rangeEnd !== null) {
          const s = Math.min(rangeStart, rangeEnd);
          const e = Math.max(rangeStart, rangeEnd);
          const hasRed = timeSlots.slice(s, e + 1).some((slt) => getSlotStatus(slt) === 'full');
          if (!hasRed && idx >= s && idx <= e) {
            isInRange = true;
          }
        } else if (idx === rangeStart) {
          isInRange = true;
        }
      }
      const status = getSlotStatus(slot);
      return (
        <div key={idx} className="flex flex-col items-center">
          <button
            className={`w-12 h-6 rounded border text-xs font-semibold flex items-center justify-center transition
              ${status === 'available' ? 'bg-green-50 border-green-400 text-green-700 hover:bg-green-100' : ''}
              ${status === 'full' ? 'bg-red-200 border-red-400 text-red-700 cursor-not-allowed' : ''}
              ${isInRange ? 'ring-2 ring-yellow-400 border-yellow-400' : ''}
            `}
            disabled={status !== 'available'}
            onClick={() => {
              if (status === 'available') {
                if (bookingRange.start === null) {
                  setBookingRange({ start: idx, end: null });
                } else if (bookingRange.start !== null && bookingRange.end === null) {
                  setBookingRange({ start: bookingRange.start, end: idx });
                } else {
                  setBookingRange({ start: idx, end: null });
                }
              }
            }}
            onMouseEnter={() => setHoverHour(idx)}
            onMouseLeave={() => setHoverHour(null)}
          />
          <span className="text-[12px] mt-1">{slot.start}</span>
        </div>
      );
    })}
  </div>
  <div className="flex gap-4 mt-2 text-xs justify-center">
    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-400 inline-block"></span> Available</span>
    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-yellow-400 inline-block"></span> Selected</span>
    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-400 inline-block"></span> Full</span>
  </div>
</div>
                {/* Form booking jika slot dipilih */}
                {bookingRange.start !== null && bookingRange.end !== null && (
                  <form className="w-full max-w-lg mx-auto bg-yellow-50 rounded-lg p-4 mt-4" onSubmit={handleBook}>
                    <div className="mb-2">
                      <Label htmlFor="title">Title</Label>
                      <Input
                        id="title"
                        value={bookingForm.title}
                        onChange={e => setBookingForm(f => ({ ...f, title: e.target.value }))}
                        placeholder="Enter meeting title"
                        required
                      />
                    </div>
                    <div className="mb-2">
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={bookingForm.description}
                        onChange={e => setBookingForm(f => ({ ...f, description: e.target.value }))}
                        placeholder="Enter meeting description"
                        required
                      />
                    </div>
                    <div className="mb-2">
                      <Label htmlFor="participants">Participants</Label>
                      <Input
                        id="participants"
                        type="number"
                        min={1}
                        value={bookingForm.participants}
                        onChange={e => {
                          const value = e.target.value;
                          if (value === '' || /^\d+$/.test(value)) {
                            setBookingForm(f => ({ ...f, participants: value }));
                          }
                        }}
                        onKeyPress={(e) => {
                          if (!/[0-9]/.test(e.key)) {
                            e.preventDefault();
                          }
                        }}
                        required
                        placeholder="Number of participants"
                      />
                    </div>
                    <div className="mb-2">
                      <div className="flex items-center space-x-2 mb-2">
                        <Checkbox
                          id="has-external"
                          checked={hasExternal}
                          onCheckedChange={(checked) => {
                            setHasExternal(checked as boolean);
                            if (!checked) {
                              setBookingForm(f => ({ ...f, partnerName: '' }));
                            }
                          }}
                        />
                        <Label htmlFor="has-external">Include External Participants</Label>
                      </div>
                      <Input
                        id="external"
                        value={bookingForm.partnerName}
                        onChange={e => setBookingForm(f => ({ ...f, partnerName: e.target.value }))}
                        placeholder="Enter external participant names or details"
                        disabled={!hasExternal}
                      />
                    </div>
                    {bookingError && <div className="text-red-500 text-sm mb-2">{bookingError}</div>}
                    {bookingSuccess && <div className="text-green-600 text-sm mb-2">Booking successful!</div>}
                    <Button type="submit" className="w-full mt-2" disabled={bookingLoading}>
                      {bookingLoading ? 'Creating...' : 'Create Meeting'}
                    </Button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
} 