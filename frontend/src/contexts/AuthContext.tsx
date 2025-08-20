import React, { createContext, useContext, useState, useEffect } from 'react';

interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'user';
}

interface SiteSettings {
  site_name: string;
  site_description: string;
  contact_email: string;
  max_tickets_per_booking: number;
  booking_deadline_hours: number;
  primary_color: string;
  secondary_color: string;
}

interface AuthContextType {
  user: User | null;
  siteSettings: SiteSettings | null;
  login: (email: string, password: string, portal: 'admin' | 'user') => Promise<void>;
  signup: (name: string, email: string, password: string, portal: 'admin' | 'user') => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);

  useEffect(() => {
    // Check if user is logged in
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/me', {
          credentials: 'include' // Important for session cookies
        });
        
        if (response.ok) {
          const userData = await response.json();
          if (userData && typeof userData === 'object') {
            setUser(userData);
          }
        }
      } catch (error) {
        console.error('Error checking auth status:', error);
      }
    };

    // Fetch site settings
    const fetchSettings = async () => {
      try {
        const response = await fetch('/api/settings', {
          credentials: 'include'
        });
        
        if (response.ok) {
          const settings = await response.json();
          if (settings && typeof settings === 'object') {
            setSiteSettings(settings);
          }
        }
      } catch (error) {
        console.error('Error fetching site settings:', error);
      }
    };

    checkAuth();
    fetchSettings();
  }, []);

  const login = async (email: string, password: string, portal: 'admin' | 'user') => {
    try {
      // Email validation
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailRegex.test(email)) {
        throw new Error('Please enter a valid email address');
      }

      const response = await fetch('/auth/signin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ 
          email, 
          password, 
          portal,
          redirect: portal === 'admin' ? '/admin' : '/'
        }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      if (data.success && data.user) {
        // Ensure the user object has the correct role
        const user = {
          ...data.user,
          role: data.user.role as 'admin' | 'user'
        };
        setUser(user);
        
        // Navigate to the appropriate page
        if (data.redirect) {
          window.location.href = data.redirect;
        } else {
          window.location.href = portal === 'admin' ? '/admin' : '/';
        }
      } else {
        throw new Error(data.message || 'Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const signup = async (name: string, email: string, password: string, portal: 'admin' | 'user') => {
    try {
      // Email validation
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailRegex.test(email)) {
        throw new Error('Please enter a valid email address');
      }

      const response = await fetch('/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ 
          name, 
          email, 
          password, 
          portal,
          redirect: portal === 'admin' ? '/admin' : '/'
        }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Signup failed');
      }

      if (data.success) {
        // Set the user data from the response
        if (data.user) {
          setUser(data.user);
        }
        window.location.href = data.redirect || (portal === 'admin' ? '/admin' : '/');
      } else {
        throw new Error(data.message || 'Signup failed');
      }
    } catch (error) {
      console.error('Signup error:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      const response = await fetch('/auth/logout', {
        method: 'POST',
        credentials: 'include'
      });
      
      if (response.ok) {
        setUser(null);
        // Redirect to login page
        window.location.href = '/auth/signin?portal=user';
      } else {
        throw new Error('Logout failed');
      }
    } catch (error) {
      console.error('Logout error:', error);
      // Even if there's an error, clear the user state and redirect
      setUser(null);
      window.location.href = '/auth/signin?portal=user';
    }
  };

  return (
    <AuthContext.Provider value={{ user, siteSettings, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
} 