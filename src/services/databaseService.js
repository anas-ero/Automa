import { isSupabaseConfigured, supabase } from '../lib/supabaseClient.js';

const STORAGE_PREFIX = 'flowkit_v1_';

export const databaseService = {
  isRemoteEnabled() {
    return isSupabaseConfigured && Boolean(supabase);
  },

  readLocal(key, fallback) {
    try {
      const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key}`);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  },

  writeLocal(key, value) {
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },

  removeLocal(key) {
    try {
      window.localStorage.removeItem(`${STORAGE_PREFIX}${key}`);
    } catch {
      // Ignore storage access errors in private browsing modes.
    }
  },

  async fetchProfileAndWorkspace(userId) {
    if (!this.isRemoteEnabled() || !userId) return null;
    try {
      const [profileRes, workspaceRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
        supabase.from('workspaces').select('*').eq('owner_id', userId).limit(1).maybeSingle(),
      ]);

      if (profileRes.error) throw profileRes.error;
      if (workspaceRes.error) throw workspaceRes.error;

      return {
        profile: profileRes.data,
        workspace: workspaceRes.data,
      };
    } catch (error) {
      console.error('Failed to load profile/workspace from Supabase:', error);
      return null;
    }
  },

  async updateProfileRemote(userId, updates) {
    if (!this.isRemoteEnabled() || !userId) return { data: null, error: null };
    return supabase
      .from('profiles')
      .update({
        full_name: updates.fullName,
        role: updates.role,
        timezone: updates.timezone,
        notification_preferences: updates.notificationPreferences,
        theme_preference: updates.themePreference,
      })
      .eq('id', userId)
      .select()
      .single();
  },

  async updateWorkspaceRemote(workspaceId, updates) {
    if (!this.isRemoteEnabled() || !workspaceId) return { data: null, error: null };
    return supabase
      .from('workspaces')
      .update({
        name: updates.name,
        slug: updates.slug,
        default_timezone: updates.defaultTimezone,
      })
      .eq('id', workspaceId)
      .select()
      .single();
  },
};
