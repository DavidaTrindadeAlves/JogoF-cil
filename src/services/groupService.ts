import { requireSupabase } from "../lib/supabase";
import type {
  GameGroup, GroupGameRating, GroupMember, GroupMemberType, GroupPlayerRating, PickupGame, Profile,
} from "../types/database";

export type GroupMemberWithProfile = GroupMember & { profile: Profile | null };

export const groupService = {
  async listGroups(): Promise<GameGroup[]> {
    const { data, error } = await requireSupabase().from("game_groups").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },

  async listMyMemberships(userId: string): Promise<GroupMember[]> {
    const { data, error } = await requireSupabase().from("group_members").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },

  async getGroup(groupId: string): Promise<GameGroup> {
    const { data, error } = await requireSupabase().from("game_groups").select("*").eq("id", groupId).single();
    if (error) throw error;
    return data;
  },

  async getPrivateGroupByInvite(inviteCode: string): Promise<GameGroup> {
    const { data, error } = await requireSupabase().rpc("get_private_group_by_invite", { invite_code: inviteCode });
    if (error) throw error;
    const group = data[0];
    if (!group) throw new Error("Este convite de grupo não existe ou expirou.");
    return group;
  },

  async createGroup(input: Pick<GameGroup, "name" | "description" | "visibility">, ownerId: string): Promise<GameGroup> {
    const { data, error } = await requireSupabase()
      .from("game_groups")
      .insert({ ...input, owner_id: ownerId })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async requestMembership(groupId: string, inviteCode?: string) {
    const { data, error } = await requireSupabase().rpc("request_group_membership", {
      target_group_id: groupId,
      invite_code: inviteCode ?? null,
    });
    if (error) throw error;
    return data;
  },

  async listMembers(groupId: string): Promise<GroupMemberWithProfile[]> {
    const client = requireSupabase();
    const { data: members, error } = await client.from("group_members").select("*").eq("group_id", groupId).order("created_at");
    if (error) throw error;
    if (members.length === 0) return [];
    const { data: profiles, error: profileError } = await client
      .from("profiles")
      .select("*")
      .in("id", [...new Set(members.map((member) => member.user_id))]);
    if (profileError) throw profileError;
    const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
    return members.map((member) => ({ ...member, profile: profileById.get(member.user_id) ?? null }));
  },

  async reviewMembership(groupId: string, userId: string, approve: boolean) {
    const { error } = await requireSupabase().rpc("review_group_membership", {
      target_group_id: groupId,
      target_user_id: userId,
      approve,
    });
    if (error) throw error;
  },

  async updateMemberPayment(groupId: string, userId: string, paymentStatus: GroupMember["payment_status"], paidThrough: string | null) {
    const { error } = await requireSupabase().rpc("update_group_member_payment", {
      target_group_id: groupId,
      target_user_id: userId,
      next_payment_status: paymentStatus,
      next_paid_through: paidThrough,
    });
    if (error) throw error;
  },

  async updateMemberType(groupId: string, userId: string, memberType: GroupMemberType) {
    const { error } = await requireSupabase().rpc("set_group_member_type", {
      target_group_id: groupId,
      target_user_id: userId,
      next_member_type: memberType,
    });
    if (error) throw error;
  },

  async setAdmin(groupId: string, userId: string, makeAdmin: boolean) {
    const { error } = await requireSupabase().rpc("set_group_admin", {
      target_group_id: groupId,
      target_user_id: userId,
      make_admin: makeAdmin,
    });
    if (error) throw error;
  },

  async leaveGroup(groupId: string) {
    const { error } = await requireSupabase().rpc("leave_group", { target_group_id: groupId });
    if (error) throw error;
  },

  async listGroupGames(groupId: string): Promise<PickupGame[]> {
    const { data, error } = await requireSupabase()
      .from("pickup_games")
      .select("*")
      .eq("group_id", groupId)
      .neq("status", "canceled")
      .order("starts_at", { ascending: false });
    if (error) throw error;
    return data;
  },

  async listGroupRatings(groupId: string): Promise<GroupPlayerRating[]> {
    const { data, error } = await requireSupabase().from("group_player_ratings").select("*").eq("group_id", groupId).order("rating", { ascending: false });
    if (error) throw error;
    return data;
  },

  async listGameRatings(gameId: string): Promise<GroupGameRating[]> {
    const { data, error } = await requireSupabase().from("group_game_player_ratings").select("*").eq("game_id", gameId);
    if (error) throw error;
    return data;
  },

  async listMyVotes(gameId: string, voterId: string) {
    const { data, error } = await requireSupabase()
      .from("game_player_ratings")
      .select("player_id,stars")
      .eq("game_id", gameId)
      .eq("voter_id", voterId);
    if (error) throw error;
    return data;
  },

  async castVote(groupId: string, gameId: string, voterId: string, playerId: string, stars: number) {
    const { error } = await requireSupabase()
      .from("game_player_ratings")
      .upsert(
        { group_id: groupId, game_id: gameId, voter_id: voterId, player_id: playerId, stars },
        { onConflict: "game_id,voter_id,player_id" },
      );
    if (error) throw error;
  },
};
