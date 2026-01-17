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
  status: string;
}

interface CustomerAuthContextType {
  user: User | null;
  session: Session | null;
  customer: CustomerProfile | null;
  isLoading: boolean;
  isBlocked: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null; blocked?: boolean; pending?: boolean; rejected?: boolean }>;
  signUp: (email: string, password: string, fullName: string, phone: string) => Promise<{ error: Error | null; pendingApproval?: boolean }>;
  signOut: () => Promise<void>;
  refreshCustomer: () => Promise<void>;
}

const CustomerAuthContext = createContext<CustomerAuthContextType | undefined>(undefined);

export const CustomerAuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBlocked, setIsBlocked] = useState(false);

  const fetchCustomerProfile = async (userId: string): Promise<CustomerProfile | null> => {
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
      
      if (data) {
        // Check if account is blocked
        if (data.status === 'blocked' || data.status === 'inactive') {
          setIsBlocked(true);
          return null;
        }
        setIsBlocked(false);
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
          setIsBlocked(false);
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

  const signIn = async (email: string, password: string): Promise<{ error: Error | null; blocked?: boolean; pending?: boolean; rejected?: boolean }> => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        // Provide user-friendly error messages
        if (error.message.includes('Invalid login credentials')) {
          return { error: new Error('Login yoki parol noto\'g\'ri') };
        }
        if (error.message.includes('Email not confirmed')) {
          return { error: new Error('Emailingiz tasdiqlanmagan. Emailingizni tekshiring.') };
        }
        return { error };
      }

      // Check if customer profile exists and check status
      if (data.user) {
        const { data: customerData } = await supabase
          .from('customers')
          .select('status')
          .eq('user_id', data.user.id)
          .maybeSingle();

        if (customerData) {
          // Check if account is pending approval
          if (customerData.status === 'pending') {
            await supabase.auth.signOut();
            return { 
              error: new Error('Akkountingiz hali admin tomonidan tasdiqlanmagan. Iltimos, kuting.'), 
              pending: true 
            };
          }

          // Check if account is rejected
          if (customerData.status === 'rejected') {
            await supabase.auth.signOut();
            return { 
              error: new Error('Akkountingiz rad etilgan. Admin bilan bog\'laning.'), 
              rejected: true 
            };
          }

          // Check if account is blocked
          if (customerData.status === 'blocked' || customerData.status === 'inactive') {
            await supabase.auth.signOut();
            return { 
              error: new Error('Akkountingiz vaqtincha bloklangan. Administrator bilan bog\'laning.'), 
              blocked: true 
            };
          }
        }
        
        const profile = await fetchCustomerProfile(data.user.id);
        setCustomer(profile);
      }

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signUp = async (email: string, password: string, fullName: string, phone: string): Promise<{ error: Error | null; pendingApproval?: boolean }> => {
    try {
      // Check if phone number already exists
      const { data: existingCustomer } = await supabase
        .from('customers')
        .select('id, status')
        .eq('phone', phone)
        .maybeSingle();

      if (existingCustomer) {
        if (existingCustomer.status === 'pending') {
          return { error: new Error('Bu telefon raqami ro\'yxatdan o\'tgan va admin tasdiqlashini kutmoqda') };
        }
        if (existingCustomer.status === 'rejected') {
          return { error: new Error('Bu telefon raqami bilan ro\'yxatdan o\'tish rad etilgan. Admin bilan bog\'laning.') };
        }
        return { error: new Error('Bu telefon raqami allaqachon ro\'yxatdan o\'tgan') };
      }

      const redirectUrl = `${window.location.origin}/cabinet`;
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
        },
      });

      if (error) {
        if (error.message.includes('User already registered')) {
          return { error: new Error('Bu email allaqachon ro\'yxatdan o\'tgan') };
        }
        return { error };
      }

      // Create customer profile with status = "pending" (awaiting admin approval)
      if (data.user) {
        const { error: customerError } = await supabase
          .from('customers')
          .insert({
            user_id: data.user.id,
            full_name: fullName,
            phone,
            status: 'pending', // IMPORTANT: Set to pending for admin approval
            total_debt: 0,
            total_paid: 0,
            remaining_debt: 0,
          });

        if (customerError) {
          console.error('Error creating customer profile:', customerError);
          return { error: new Error('Profil yaratishda xatolik yuz berdi') };
        }

        // Sign out immediately - user cannot login until approved
        await supabase.auth.signOut();
      }

      return { error: null, pendingApproval: true };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setCustomer(null);
    setIsBlocked(false);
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
      isBlocked,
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
