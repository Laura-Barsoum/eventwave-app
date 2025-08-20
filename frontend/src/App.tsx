import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Calendar, Check, Ticket, Clock, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import { Routes, Route, useNavigate, useParams, Link, BrowserRouter as Router, Navigate, useLocation } from 'react-router-dom';
import { useAuth, AuthProvider } from './contexts/AuthContext';
import { useTheme, ThemeProvider } from './contexts/ThemeContext';
import { useSiteSettings } from './contexts/SiteSettingsContext';
import { FaTicketAlt, FaSun, FaMoon, FaSignOutAlt } from 'react-icons/fa';
import { Reviews } from './components/Reviews';
import { Chatbot } from './components/Chatbot';
// Add new interface for Event
interface Event {
  id: number;
  title: string;
  description: string;
  event_date: string;
  date: string;
  location: string;
  full_price_tickets: number;
  full_price: number;
  concession_tickets: number;
  concession_price: number;
  created_at: string;
  updated_at: string;
  booked?: boolean;
  ticket_types: {
    id: string;
    name: string;
    price: number;
    quantity: number;
  }[];
  venue: string;
  published_at: string;
}

// Add new interface for SiteSettings
interface SiteSettings {
  site_name: string;
  site_description: string;
  primary_color: string;
  secondary_color: string;
}

// Add interface for AuthUser
interface AuthUser {
  id: number;
  name: string;
  role: 'admin' | 'user';
}

// Update AuthContextType interface
interface AuthContextType {
  user: AuthUser | null;
  login: (email: string, password: string, role: 'admin' | 'user') => Promise<void>;
  logout: () => Promise<void>;
  siteSettings: SiteSettings | null;
}

const cn = (...classes: (string | boolean | undefined)[]) => {
  return classes.filter(Boolean).join(' ');
};

const EventCountdown = React.memo(({ eventDate, darkMode }: { eventDate: string, darkMode: boolean }) => {
  const [displayTime, setDisplayTime] = useState<{value: number, unit: string} | null>(null);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date().getTime();
      const distance = new Date(eventDate).getTime() - now;
      
      if (distance <= 0) {
        return null;
      }

      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      if (days > 0) {
        return { value: days, unit: days === 1 ? 'day' : 'days' };
      }

      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      if (hours > 0) {
        return { value: hours, unit: hours === 1 ? 'hour' : 'hours' };
      }

      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      if (minutes > 0) {
        return { value: minutes, unit: minutes === 1 ? 'minute' : 'minutes' };
      }

      const seconds = Math.floor((distance % (1000 * 60)) / 1000);
      return { value: seconds, unit: seconds === 1 ? 'second' : 'seconds' };
    };

    setDisplayTime(calculateTimeLeft());
    const timer = setInterval(() => setDisplayTime(calculateTimeLeft()), 1000);
    return () => clearInterval(timer);
  }, [eventDate]);

  if (!displayTime) {
    return (
      <div className={`mt-4 ${darkMode ? 'bg-gray-800 text-gray-100' : 'bg-gray-100 text-gray-800'} rounded-lg p-3`}>
        <div className="flex items-center gap-2">
          <Clock className={`w-4 h-4 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`} />
          <span className="text-sm font-medium">Starting soon</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`mt-4 ${darkMode ? 'bg-gray-800 text-gray-100' : 'bg-gray-100 text-gray-800'} rounded-lg p-3`}>
      <div className="flex items-center gap-2 mb-2">
        <Clock className={`w-4 h-4 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`} />
        <span className="text-sm font-medium">Starts in:</span>
      </div>
      <div className="text-center">
        <div className="text-lg font-bold">{displayTime.value} {displayTime.unit}</div>
      </div>
    </div>
  );
});

const EventCard = React.memo(({ event, theme, onNavigate, siteSettings }: { 
  event: Event, 
  theme: 'light' | 'dark',
  onNavigate: (path: string) => void,
  siteSettings: SiteSettings
}) => {
  return (
    <motion.div
      initial={{}}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div className={cn(
        'rounded-xl border',
        theme === 'light' ? 'bg-white border-gray-200' : 'bg-gray-800 border-gray-700',
        'shadow-sm hover:shadow-md transition-shadow h-full flex flex-col'
      )}>
        <div 
          className="w-full h-40 flex items-center justify-center relative"
          style={{
            background: `linear-gradient(135deg, ${siteSettings.primary_color} 0%, ${siteSettings.secondary_color} 100%)`
          }}
        >
          <Ticket className="w-12 h-12 text-white/80" strokeWidth={1.5} />
          {event.booked && (
            <div className={`absolute top-2 right-2 ${theme === 'light' ? 'bg-white' : 'bg-gray-900'} px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm text-xs`}>
              <Check className="w-3 h-3 text-green-500" />
              <span className={`font-bold ${theme === 'light' ? 'text-gray-800' : 'text-gray-100'}`}>BOOKED</span>
            </div>
          )}
        </div>
        
        <div className="p-4 flex flex-col flex-grow">
          <h3 className={`font-bold mb-1 line-clamp-1 ${theme === 'light' ? 'text-gray-900' : 'text-gray-100'}`}>
            {event.title}
          </h3>
          <p className={`text-sm mb-2 line-clamp-2 ${theme === 'light' ? 'text-gray-600' : 'text-gray-400'}`}>
            {event.description}
          </p>
          
          <div className="mt-auto">
            <div className={`flex items-center gap-2 text-sm mb-2 ${theme === 'light' ? 'text-gray-600' : 'text-gray-400'}`}>
              <Calendar className={`w-4 h-4 ${theme === 'light' ? 'text-gray-600' : 'text-gray-400'}`} />
              <span>
                {new Date(event.date).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                })}
                {' • '}
                {new Date(event.date).toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </span>
            </div>
            <div className={`flex items-center gap-2 text-sm mb-3 ${theme === 'light' ? 'text-gray-600' : 'text-gray-400'}`}>
              <MapPin className={`w-4 h-4 ${theme === 'light' ? 'text-gray-600' : 'text-gray-400'}`} />
              <span className="line-clamp-1">{event.location}</span>
            </div>
            
            <EventCountdown eventDate={event.date} darkMode={theme === 'dark'} />
            
            <div className="mt-4">
              {event.booked ? (
                <button 
                  className={`w-full py-2 rounded-lg font-medium ${theme === 'light' ? 'bg-green-100 text-green-800' : 'bg-green-900/30 text-green-300'}`}
                  onClick={() => onNavigate(`/ticket/${event.id}`)}
                >
                  View Ticket
                </button>
              ) : (
                <button 
                  className="w-full py-2 rounded-lg font-medium text-white"
                  style={{
                    background: `linear-gradient(135deg, ${siteSettings.primary_color} 0%, ${siteSettings.secondary_color} 100%)`
                  }}
                  onClick={() => window.location.href = `/events/${event.id}`}
                >
                  Book Now
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
});

// Add new AttendeeHomePage component
const AttendeeHomePage: React.FC = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();
  const { theme } = useTheme();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch site settings
        const settingsResponse = await fetch('/api/settings', {
          method: 'GET',
          credentials: 'include',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          }
        });

        if (!settingsResponse.ok) {
          throw new Error('Failed to fetch site settings');
        }

        const settingsData = await settingsResponse.json();
        if (!settingsData || typeof settingsData !== 'object') {
          throw new Error('Invalid site settings data');
        }
        setSiteSettings(settingsData);

        // Fetch events
        const eventsResponse = await fetch('/api/events', {
          method: 'GET',
          credentials: 'include',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          }
        });

        if (!eventsResponse.ok) {
          throw new Error('Failed to fetch events');
        }

        const eventsData = await eventsResponse.json();
        if (!Array.isArray(eventsData)) {
          throw new Error('Invalid events data');
        }
        // Deduplicate events by id
        const uniqueEvents = Array.from(new Map(eventsData.map(e => [e.id, e])).values());
        // Sort events by date (next event first)
        const sortedEvents = uniqueEvents.sort((a: Event, b: Event) => 
          new Date(a.date).getTime() - new Date(b.date).getTime()
        );
        setEvents(sortedEvents);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError(err instanceof Error ? err.message : 'An error occurred while fetching data');
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchData();
    }
  }, [user]);

  const filteredEvents = useMemo(() => {
    return events.filter((event: Event) => {
      const searchLower = searchQuery.toLowerCase();
      return (
        event.title.toLowerCase().includes(searchLower) ||
        event.description.toLowerCase().includes(searchLower) ||
        event.location.toLowerCase().includes(searchLower)
      );
    });
  }, [events, searchQuery]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-red-500 text-center">
          <p className="text-xl font-bold mb-2">Error</p>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {siteSettings && (
          <div className="mb-8">
            <h1 
              className="text-4xl font-bold mb-4 text-gray-900 dark:text-white"
              style={{
                background: `linear-gradient(135deg, ${siteSettings.primary_color} 0%, ${siteSettings.secondary_color} 100%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}
            >
              {siteSettings.site_name}
            </h1>
            <p className="text-lg text-gray-600 dark:text-gray-400">
              {siteSettings.site_description}
            </p>
          </div>
        )}

        {/* Search Section */}
        <div className="mb-6">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events..."
              className={`w-full px-4 py-3 rounded-lg border ${
                theme === 'light' 
                  ? 'bg-white border-gray-300 text-gray-900 placeholder-gray-500' 
                  : 'bg-gray-800 border-gray-700 text-white placeholder-gray-400'
              } focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-colors`}
            />
            <div className="absolute inset-y-0 right-0 flex items-center pr-3">
              <svg
                className={`h-5 w-5 ${
                  theme === 'light' ? 'text-gray-400' : 'text-gray-500'
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Events Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map(event => (
            <EventCard 
              key={event.id} 
              event={event} 
              theme={theme} 
              onNavigate={navigate}
              siteSettings={siteSettings!}
            />
          ))}
        </div>

        {/* Empty State */}
        {filteredEvents.length === 0 && (
          <div className="text-center py-12">
            <div className="bg-white dark:bg-gray-800 rounded-xl p-8 max-w-md mx-auto">
              <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-gray-100">
                No events found
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                {searchQuery
                  ? 'No events match your search criteria'
                  : 'No events available at the moment'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Update LoginPage component
const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Get portal from URL query parameter, default to 'user' if not specified
  const portal = new URLSearchParams(location.search).get('portal') || 'user';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      await login(email, password, portal as 'admin' | 'user');
      // After successful login, navigate based on portal
      if (portal === 'admin') {
        window.location.href = '/admin';
      } else {
        // For attendee, stay in the React app
        navigate('/');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred during sign in');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-950 dark:to-gray-900 px-4">
      <div className="max-w-md w-full space-y-8 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm p-8 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700">
        <div>
          <h2 className="text-3xl font-bold text-center gradient-text">Welcome back</h2>
          <p className="mt-2 text-center text-gray-600 dark:text-gray-400">
            Sign in to your {portal === 'admin' ? 'Organiser' : 'Attendee'} account
          </p>
        </div>

        {error && (
          <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg relative" role="alert">
            <span className="block sm:inline">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <input
                id="remember-me"
                name="remember-me"
                type="checkbox"
                className="h-4 w-4 text-orange-500 focus:ring-orange-500 border-gray-300 rounded"
              />
              <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                Remember me
              </label>
            </div>
            <a href="/auth/forgot-password" className="text-sm text-orange-500 hover:text-orange-600 dark:text-purple-400 dark:hover:text-purple-300">
              Forgot password?
            </a>
          </div>

          <button
            type="submit"
            className="w-full py-3 px-4 bg-gradient-to-r from-orange-500 to-purple-600 text-white font-medium rounded-lg hover:from-orange-600 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 transition-all duration-200"
          >
            Sign In
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
          Don't have an account?{' '}
          <a href={`/auth/signup?portal=${portal}`} className="text-orange-500 hover:text-orange-600 dark:text-purple-400 dark:hover:text-purple-300 font-medium">
            Sign up
          </a>
        </p>
      </div>
    </div>
  );
};

const SignupPage: React.FC = () => {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="max-w-md w-full p-6">
        <h1 className="text-2xl font-bold text-center mb-6">Sign Up</h1>
        {/* Add signup form here */}
      </div>
    </div>
  );
};

const ProfilePage: React.FC = () => {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="max-w-md w-full p-6">
        <h1 className="text-2xl font-bold text-center mb-6">Profile</h1>
        {/* Add profile content here */}
      </div>
    </div>
  );
};

function EventPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ticketQuantities, setTicketQuantities] = useState<{ [key: string]: number }>({});
  const [attendeeName, setAttendeeName] = useState('');
  const [bookingError, setBookingError] = useState<string | null>(null);

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const response = await fetch(`/api/events/${id}`, {
          credentials: 'include'
        });
        if (!response.ok) {
          throw new Error('Event not found');
        }
        const data = await response.json();
        setEvent(data);
        // Initialize ticket quantities to 0
        const initialQuantities: { [key: string]: number } = {};
        data.ticket_types.forEach((type: { id: string }) => {
          initialQuantities[type.id] = 0;
        });
        setTicketQuantities(initialQuantities);
      } catch (err) {
        setError('Failed to load event details');
        console.error('Error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [id]);

  const handleQuantityChange = (ticketTypeId: string, quantity: number) => {
    const ticketType = event?.ticket_types.find(type => type.id === ticketTypeId);
    if (ticketType && quantity >= 0 && quantity <= ticketType.quantity) {
      setTicketQuantities(prev => ({
        ...prev,
        [ticketTypeId]: quantity
      }));
    }
  };

  const calculateTotal = () => {
    return event?.ticket_types.reduce((total, type) => {
      return total + (type.price * (ticketQuantities[type.id] || 0));
    }, 0) || 0;
  };

  const handleBooking = async () => {
    if (!attendeeName.trim()) {
      setBookingError('Please enter your name');
      return;
    }

    const hasTickets = Object.values(ticketQuantities).some(qty => qty > 0);
    if (!hasTickets) {
      setBookingError('Please select at least one ticket');
      return;
    }

    try {
      const response = await fetch(`/api/events/${id}/book`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          attendee_name: attendeeName,
          tickets: Object.entries(ticketQuantities)
            .filter(([_, quantity]) => quantity > 0)
            .map(([ticketTypeId, quantity]) => ({
              ticket_type_id: ticketTypeId,
              quantity
            }))
        })
      });

      if (!response.ok) {
        throw new Error('Booking failed');
      }

      // Redirect to EJS events page after successful booking
      window.location.replace('/events');
    } catch (err) {
      setBookingError('Failed to book tickets. Please try again.');
      console.error('Error:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Error</h2>
          <p className="text-gray-600">{error || 'Event not found'}</p>
          <button
            onClick={() => navigate('/')}
            className="mt-4 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-950 dark:to-gray-900 text-gray-900 dark:text-gray-100">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold">Attendee Event Page</h1>
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
          >
            Back to Home
        </button>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 mb-8">
          <h2 className="text-3xl font-bold mb-4">{event.title}</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">{event.description}</p>
          
          <div className="grid grid-cols-2 gap-6 mb-8">
            <div>
              <h3 className="text-lg font-semibold mb-2">Event Details</h3>
              <p className="text-gray-600 dark:text-gray-400">
                <strong>Date:</strong> {new Date(event.event_date).toLocaleDateString()}
              </p>
              <p className="text-gray-600 dark:text-gray-400">
                <strong>Location:</strong> {event.venue}
              </p>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Your Name
              </label>
              <input
                type="text"
                value={attendeeName}
                onChange={(e) => setAttendeeName(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                placeholder="Enter your name"
              />
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">Select Tickets</h3>
              <div className="space-y-4">
                {event.ticket_types.map((type) => (
                  <div key={type.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div>
                      <h4 className="font-medium">{type.name}</h4>
                      <p className="text-gray-600 dark:text-gray-400">
                        £{type.price.toFixed(2)} each
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {type.quantity} available
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleQuantityChange(type.id, (ticketQuantities[type.id] || 0) - 1)}
                        className="px-3 py-1 bg-gray-200 dark:bg-gray-600 rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                        disabled={!ticketQuantities[type.id]}
                      >
                        -
                      </button>
                      <span className="w-8 text-center">{ticketQuantities[type.id] || 0}</span>
                      <button
                        onClick={() => handleQuantityChange(type.id, (ticketQuantities[type.id] || 0) + 1)}
                        className="px-3 py-1 bg-gray-200 dark:bg-gray-600 rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                        disabled={ticketQuantities[type.id] >= type.quantity}
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {bookingError && (
              <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
                {bookingError}
              </div>
            )}

            <div className="flex justify-between items-center pt-4 border-t border-gray-200 dark:border-gray-700">
              <div className="text-xl font-semibold">
                Total: £{calculateTotal().toFixed(2)}
              </div>
              <button
                onClick={handleBooking}
                className="px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white font-medium rounded-lg hover:from-orange-600 hover:to-orange-700 transition-all duration-200"
              >
                Book Tickets
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Placeholder components for admin pages
const AdminHomePage = () => <div>Admin Home Page</div>;
const AdminEditEventPage = () => <div>Admin Edit Event Page</div>;
const AdminSettingsPage = () => <div>Admin Settings Page</div>;

const App: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const { settings } = useSiteSettings();
  const [scrolled, setScrolled] = useState(false);

  const navigateTo = useCallback((path: string) => {
    // Get current theme to pass it to the backend
    const currentTheme = theme;
    
    // Handle server-side routes (EJS views)
    if (path === '/events' || path === '/recommendations' || path === '/user-bookings' || 
        path === '/admin/settings' || path === '/admin/events/new' || path === '/admin') {
      // For server-side routes, use window.location.href to ensure full page navigation
      window.location.href = `${path}?theme=${currentTheme}`;
      return;
    }
    
    // Handle authentication routes
    if (path === '/sign-in' || path === '/sign-up') {
      window.location.href = `/auth${path}?theme=${currentTheme}`;
      return;
    }
    
    // Handle React routes (client-side navigation)
    if (path.startsWith('/book/') || path.startsWith('/ticket/')) {
      navigate(path);
      return;
    }
    
    // Default fallback - use React Router for client-side routes
    navigate(path);
  }, [theme, navigate]);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await fetch('/api/settings');
        const data = await response.json();
        setSiteSettings(data);
      } catch (error) {
        console.error('Error fetching site settings:', error);
      }
    };
    fetchSettings();
    
    // Refresh settings every 30 seconds to ensure they're up to date
    const interval = setInterval(fetchSettings, 30000);
    
    // Refresh settings when user returns to the tab (after admin changes)
    const handleFocus = () => {
      fetchSettings();
    };
    window.addEventListener('focus', handleFocus);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const LogoutButton = () => {
    const handleLogout = async () => {
      try {
        const response = await fetch('/auth/logout', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          // Clear the user state
          await logout();
          // Redirect to login page
          window.location.href = '/auth/signin?portal=user';
        } else {
          throw new Error('Logout failed');
        }
      } catch (error) {
        console.error('Logout error:', error);
        // Even if there's an error, clear state and redirect
        await logout();
        window.location.href = '/auth/signin?portal=user';
      }
    };

    return (
      <button
        onClick={handleLogout}
        className="text-white bg-red-600 hover:bg-red-700 px-4 py-2 rounded-md transition-colors"
      >
        Logout
      </button>
    );
  };

  const renderNavItems = () => {
    if (!user) return null;

    if (user.role === 'admin') {
      return (
        <>
          <button
            onClick={() => navigateTo('/admin/settings')}
            className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-400 transition-colors"
          >
            Site Settings
          </button>
          <button
            onClick={() => navigateTo('/admin/events/new')}
            className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-400 transition-colors"
          >
            Organiser Edit Event
          </button>
          <LogoutButton />
        </>
      );
    }

    return (
      <>
        <button
          onClick={() => navigateTo('/events')}
          className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:text-orange-500 dark:hover:text-orange-400 transition-colors"
        >
          Events
        </button>
        <button
          onClick={() => navigateTo('/recommendations')}
          className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:text-orange-500 dark:hover:text-orange-400 transition-colors"
        >
          Recommendations
        </button>
        <button
          onClick={() => navigateTo('/user-bookings')}
          className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:text-orange-500 dark:hover:text-orange-400 transition-colors"
        >
          My Bookings
        </button>
        <LogoutButton />
      </>
    );
  };

  return (
    <div className={`min-h-screen ${theme === 'light' ? 'bg-gray-50' : 'bg-gray-900'}`}>
      {!user ? (
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      ) : (
        <>
          {/* Hero Section with Ticket Design */}
          <div className="relative h-[60vh]">
            {/* Orange Ticket Background (only for Hero) */}
            <div className={`absolute top-0 left-0 w-1/2 bg-gradient-to-br from-orange-500 to-orange-600 z-40 h-[60vh] flex items-center justify-center`}>
              {!scrolled && (
                <motion.div 
                  className="absolute transition-all duration-300 z-[1000]"
                  animate={{
                    position: 'absolute',
                    top: '50%', 
                    left: '50%', 
                    x: '-50%', 
                    y: '-50%', 
                    scale: 1,
                  }}
                  transition={{ duration: 0.3 }}
                >
                  <FaTicketAlt className="text-white text-7xl" />
                </motion.div>
              )}
            </div>

            {/* Purple Section */}
            <div className="relative z-10 ml-[50%] h-[60vh] bg-gradient-to-br from-purple-600 to-purple-700 flex items-center justify-center">
              <div className="text-center p-8">
                <h1 className="text-3xl md:text-5xl font-bold mb-4 text-white">
                  {siteSettings?.site_name || 'Your Complete Event Management Platform'}
                </h1>
                <p className="text-lg text-purple-100">
                  {siteSettings?.site_description || 'Discover, book, and manage events all in one place'}
                </p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className={`fixed top-0 left-0 w-full z-50 transition-colors duration-300 ${scrolled ? 'bg-orange-500 shadow-lg h-16' : 'bg-transparent h-[60vh]'}`}>
            <div className="container mx-auto px-4 py-2 flex justify-between items-center">
              <div className="flex items-center space-x-4 h-full">
                <div className={`flex items-center space-x-2 ${scrolled ? '' : 'hidden'}`}>
                  <FaTicketAlt className="text-white text-xl" />
                  <Link to="/" className="text-white font-bold text-xl flex items-center">
                    {siteSettings?.site_name || 'EventWave'}
                  </Link>
                </div>
                {!scrolled && (
                  <Link to="/" className="text-white font-bold text-xl flex items-center">
                    {siteSettings?.site_name || 'EventWave'}
                  </Link>
                )}
                {renderNavItems()}
              </div>
              <div className="flex items-center space-x-4">
                <button
                  onClick={toggleTheme}
                  className="p-2 rounded-full hover:bg-white/10 transition-colors"
                >
                  {theme === 'dark' ? <FaSun className="text-white" /> : <FaMoon className="text-white" />}
                </button>
              </div>
            </div>
          </nav>

          {/* Main Content */}
          <main className="relative z-10">
            <Routes>
              <Route path="/" element={<AttendeeHomePage />} />
              <Route path="/events" element={<AttendeeHomePage />} />
              <Route path="/events/:id" element={<EventPage />} />
              <Route path="/recommendations" element={<AttendeeHomePage />} />
              <Route path="/user-bookings" element={<AttendeeHomePage />} />
              <Route path="/admin" element={<AdminHomePage />} />
              <Route path="/admin/settings" element={<AdminSettingsPage />} />
              <Route path="/admin/events/new" element={<AdminEditEventPage />} />
              <Route path="/admin/events/:id" element={<AdminEditEventPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <div className="mt-4">
              <Reviews theme={theme} />
            </div>
          </main>
          <Chatbot theme={theme} />
        </>
      )}
    </div>
  );
};

const AppWrapper: React.FC = () => {
  return (
    <AuthProvider>
      <ThemeProvider>
        <Router>
          <App />
        </Router>
      </ThemeProvider>
    </AuthProvider>
  );
};

export default AppWrapper;