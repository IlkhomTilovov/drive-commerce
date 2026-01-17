import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

interface CustomerProfile {
  id: string;
  full_name: string;
  phone: string;
  city?: string;
  address?: string;
  passport_series?: string;
  passport_number?: string;
  total_debt: number;
  total_paid: number;
  remaining_debt: number;
}

interface CustomerAuthContextType {
  user: User | null;
  session: Session | null;
  customer: CustomerProfile | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName: string, phone: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshCustomer: () => Promise<void>;
}

const CustomerAuthContext = createContext<CustomerAuthContextType | undefined>(undefined);

export const CustomerAuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCustomerProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching customer profile:', error);
        return null;
      }
      return data;
    } catch (error) {
      console.error('Error fetching customer profile:', error);
      return null;
    }
  };

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        // Defer customer fetch with setTimeout to avoid deadlock
        if (session?.user) {
          setTimeout(() => {
            fetchCustomerProfile(session.user.id).then(setCustomer);
          }, 0);
        } else {
          setCustomer(null);
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        fetchCustomerProfile(session.user.id).then(setCustomer);
      }
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signUp = async (email: string, password: string, fullName: string, phone: string) => {
    const redirectUrl = `${window.location.origin}/cabinet`;
    
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
      },
    });

    if (error) {
      return { error };
    }

    // Create customer profile
    if (data.user) {
      const { error: customerError } = await supabase
        .from('customers')
        .insert({
          user_id: data.user.id,
          full_name: fullName,
          phone,
          status: 'active',
        });

      if (customerError) {
        console.error('Error creating customer profile:', customerError);
        return { error: new Error('Profil yaratishda xatolik') };
      }
    }

    return { error: null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setCustomer(null);
  };

  const refreshCustomer = async () => {
    if (user) {
      const profile = await fetchCustomerProfile(user.id);
      setCustomer(profile);
    }
  };

  return (
    <CustomerAuthContext.Provider value={{
      user,
      session,
      customer,
      isLoading,
      signIn,
      signUp,
      signOut,
      refreshCustomer,
    }}>
      {children}
    </CustomerAuthContext.Provider>
  );
};

export const useCustomerAuth = () => {
  const context = useContext(CustomerAuthContext);
  if (!context) {
    throw new Error('useCustomerAuth must be used within a CustomerAuthProvider');
  }
  return context;
};