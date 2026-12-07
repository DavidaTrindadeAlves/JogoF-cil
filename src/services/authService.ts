import type { Session, User } from "@supabase/supabase-js";
import { requireSupabase } from "../lib/supabase";
import type { PlayerPosition, Profile } from "../types/database";

export const authService = {
  async getSession(): Promise<Session | null> {
    const client = requireSupabase();
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    return data.session;
  },

  onSessionChange(callback: (session: Session | null) => void) {
    const client = requireSupabase();
    return client.auth.onAuthStateChange((_event, session) => callback(session));
  },

  async signUp(name: string, email: string, password: string, position: PlayerPosition): Promise<{ user: User; session: Session | null }> {
    const client = requireSupabase();
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: { data: { name: name.trim(), position } },
    });
    if (error) throw error;
    if (!data.user) throw new Error("O serviço de autenticação não retornou o usuário.");
    return { user: data.user, session: data.session };
  },

  async signIn(email: string, password: string) {
    const { data, error } = await requireSupabase().auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!data.session) throw new Error("O login foi aceito, mas a sessão não foi criada.");
    return data.session;
  },

  async signOut() {
    const { error } = await requireSupabase().auth.signOut();
    if (error) throw error;
  },

  async requestPasswordReset(email: string, redirectTo: string) {
    const { error } = await requireSupabase().auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;
  },

  async updatePassword(password: string) {
    const { error } = await requireSupabase().auth.updateUser({ password });
    if (error) throw error;
  },

  async getProfile(userId: string): Promise<Profile> {
    const { data, error } = await requireSupabase().from("profiles").select("*").eq("id", userId).single();
    if (error) throw error;
    return data;
  },

  async listProfiles(userIds: string[]): Promise<Profile[]> {
    if (userIds.length === 0) return [];
    const { data, error } = await requireSupabase().from("profiles").select("*").in("id", [...new Set(userIds)]);
    if (error) throw error;
    return data;
  },

  async updateProfile(userId: string, name: string, nickname: string | null, position: PlayerPosition) {
    const { data, error } = await requireSupabase()
      .from("profiles")
      .update({ name: name.trim(), nickname: nickname?.trim() || null, position })
      .eq("id", userId)
      .select()
      .single();
    if (error) throw error;
    return data;
  },
};
