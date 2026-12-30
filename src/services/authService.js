import { isSupabaseConfigured, supabase } from '../lib/supabaseClient.js';

export const authService = {
  isConfigured() {
    return isSupabaseConfigured && Boolean(supabase);
  },

  async getSession() {
    if (!this.isConfigured()) return { session: null, error: null };
    try {
      const { data, error } = await supabase.auth.getSession();
      return { session: data?.session || null, error };
    } catch (error) {
      return { session: null, error };
    }
  },

  onAuthStateChange(callback) {
    if (!this.isConfigured()) {
      return { data: { subscription: { unsubscribe: () => {} } } };
    }
    return supabase.auth.onAuthStateChange((_event, session) => {
      callback(session);
    });
  },

  async signInWithPassword(email, password) {
    if (!this.isConfigured()) {
      return {
        data: null,
        error: new Error(
          'Supabase credentials are not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable live authentication.'
        ),
      };
    }
    return supabase.auth.signInWithPassword({ email, password });
  },

  async signUp(email, password, fullName) {
    if (!this.isConfigured()) {
      return {
        data: null,
        error: new Error(
          'Supabase credentials are not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to create real accounts.'
        ),
      };
    }
    return supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
      },
    });
  },

  async signOut() {
    if (!this.isConfigured()) return { error: null };
    return supabase.auth.signOut();
  },
};
