import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

type AppRole = 'admin' | 'moderator' | 'super_admin';

interface SignInResult {
  error: Error | null;
  notAdmin?: boolean;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  userRole: AppRole | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<SignInResult>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [userRole, setUserRole] = useState<AppRole | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        // Defer admin check with setTimeout to avoid deadlock
        if (session?.user) {
          setTimeout(() => {
            checkAdminRole(session.user.id);
          }, 0);
        } else {
          setIsAdmin(false);
          setIsSuperAdmin(false);
          setUserRole(null);
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        checkAdminRole(session.user.id);
      }
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const checkAdminRole = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('admin_roles')
        .select('role')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        console.error('Error checking admin role:', error);
        setIsAdmin(false);
        setIsSuperAdmin(false);
        setUserRole(null);
        return;
      }

      if (data) {
        const role = data.role as AppRole;
        setUserRole(role);
        setIsAdmin(true);
        setIsSuperAdmin(role === 'super_admin');
      } else {
        setIsAdmin(false);
        setIsSuperAdmin(false);
        setUserRole(null);
      }
    } catch (error) {
      console.error('Error checking admin role:', error);
      setIsAdmin(false);
      setIsSuperAdmin(false);
      setUserRole(null);
    }
  };

  const signIn = async (email: string, password: string): Promise<SignInResult> => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) {
        return { error };
      }

      // CRITICAL: Check if user is an admin
      if (data.user) {
        const { data: adminRole, error: roleError } = await supabase
          .from('admin_roles')
          .select('role')
          .eq('user_id', data.user.id)
          .maybeSingle();

        // If user is NOT in admin_roles table, deny access
        if (roleError || !adminRole) {
          // Sign out immediately - this is NOT an admin
          await supabase.auth.signOut();
          return { 
            error: new Error('Bu kirish faqat adminlar uchun. Mijozlar /customer-auth orqali kirishi kerak.'),
            notAdmin: true
          };
        }

        // Check admin profile status
        const { data: adminProfile } = await supabase
          .from('admin_profiles')
          .select('status')
          .eq('user_id', data.user.id)
          .maybeSingle();

        if (adminProfile?.status === 'disabled' || adminProfile?.status === 'blocked') {
          await supabase.auth.signOut();
          return { 
            error: new Error('Sizning admin akkountingiz bloklangan. Super admin bilan bog\'laning.')
          };
        }

        // Update admin state
        const role = adminRole.role as AppRole;
        setUserRole(role);
        setIsAdmin(true);
        setIsSuperAdmin(role === 'super_admin');
      }

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setIsAdmin(false);
    setIsSuperAdmin(false);
    setUserRole(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      isAdmin,
      isSuperAdmin,
      userRole,
      isLoading,
      signIn,
      signOut,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
