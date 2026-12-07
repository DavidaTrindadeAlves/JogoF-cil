import { requireSupabase } from "../lib/supabase";
import type { GameEvent, GameFixture, GameTeam, Participant, PickupGame, Profile } from "../types/database";

export type CreateGameInput = Pick<
  PickupGame,
  "name" | "starts_at" | "location" | "description" | "max_players" | "players_per_team" | "visibility" | "join_policy" | "group_id"
>;

export type ParticipantWithProfile = Participant & { profile: Profile | null };
export type MyGame = PickupGame & { participantStatus: Participant["status"] | null; isOrganizer: boolean };
export type TeamAssignment = { team_id: string; participant_id: string };

export const gameService = {
  async listPublicGames(): Promise<PickupGame[]> {
    const { data, error } = await requireSupabase()
      .from("pickup_games")
      .select("*")
      .eq("visibility", "public")
      .neq("status", "canceled")
      .gte("starts_at", new Date().toISOString())
      .order("starts_at");
    if (error) throw error;
    return data;
  },

  async listMyGames(userId: string): Promise<MyGame[]> {
    const client = requireSupabase();
    const [{ data: organized, error: organizedError }, { data: participation, error: participationError }] = await Promise.all([
      client.from("pickup_games").select("*").eq("organizer_id", userId).neq("status", "canceled"),
      client.from("participants").select("game_id,status").eq("user_id", userId).neq("status", "cancelled"),
    ]);
    if (organizedError) throw organizedError;
    if (participationError) throw participationError;

    const organizedGames = organized ?? [];
    const participationRows = participation ?? [];
    const ids = [...new Set([...organizedGames.map((game) => game.id), ...participationRows.map((entry) => entry.game_id)])];
    if (ids.length === 0) return [];
    const { data, error } = await client.from("pickup_games").select("*").in("id", ids).neq("status", "canceled").order("starts_at");
    if (error) throw error;
    const organizedIds = new Set(organizedGames.map((game) => game.id));
    const statusByGame = new Map(participationRows.map((entry) => [entry.game_id, entry.status]));
    return data.map((game) => ({
      ...game,
      isOrganizer: organizedIds.has(game.id),
      participantStatus: statusByGame.get(game.id) ?? null,
    }));
  },

  async getGame(id: string): Promise<PickupGame> {
    const { data, error } = await requireSupabase().from("pickup_games").select("*").eq("id", id).neq("status", "canceled").single();
    if (error) throw error;
    return data;
  },

  async getPermissions(gameId: string) {
    const client = requireSupabase();
    const [{ data: canManage, error: manageError }, { data: canRecordEvents, error: eventsError }] = await Promise.all([
      client.rpc("can_manage_game", { target_game_id: gameId }),
      client.rpc("can_record_game_event", { target_game_id: gameId }),
    ]);
    if (manageError) throw manageError;
    if (eventsError) throw eventsError;
    return { canManage, canRecordEvents };
  },

  async getGameByInvite(inviteCode: string): Promise<PickupGame> {
    const { data, error } = await requireSupabase().rpc("get_private_game_by_invite", { invite_code: inviteCode });
    if (error) throw error;
    const game = data[0];
    if (!game) throw new Error("Este convite não existe ou expirou.");
    return game;
  },

  async createGame(input: CreateGameInput, organizerId: string): Promise<PickupGame> {
    const { data, error } = await requireSupabase()
      .from("pickup_games")
      .insert({ ...input, organizer_id: organizerId })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async updateGame(id: string, input: CreateGameInput): Promise<PickupGame> {
    const { data, error } = await requireSupabase().from("pickup_games").update(input).eq("id", id).select().single();
    if (error) throw error;
    return data;
  },

  async cancelGame(id: string) {
    const { error } = await requireSupabase().from("pickup_games").update({ status: "canceled" }).eq("id", id);
    if (error) throw error;
  },

  async setDailySignupOpen(id: string, isOpen: boolean) {
    const { error } = await requireSupabase().from("pickup_games").update({ daily_signup_open: isOpen }).eq("id", id);
    if (error) throw error;
  },

  async joinGame(gameId: string, inviteCode?: string) {
    const { data, error } = await requireSupabase().rpc("join_pickup_game", {
      target_game_id: gameId,
      invite_code: inviteCode ?? null,
    });
    if (error) throw error;
    return data;
  },

  async listParticipants(gameId: string): Promise<ParticipantWithProfile[]> {
    const client = requireSupabase();
    const { data: participants, error } = await client.from("participants").select("*").eq("game_id", gameId).order("created_at");
    if (error) throw error;
    if (participants.length === 0) return [];
    const ids = [...new Set(participants.map((participant) => participant.user_id))];
    const { data: profiles, error: profileError } = await client.from("profiles").select("*").in("id", ids);
    if (profileError) throw profileError;
    const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
    return participants.map((participant) => ({ ...participant, profile: profileById.get(participant.user_id) ?? null }));
  },

  async updateParticipantStatus(participantId: string, status: Participant["status"]) {
    const { error } = await requireSupabase().rpc("manage_game_participant", {
      target_participant_id: participantId,
      next_status: status,
    });
    if (error) throw error;
  },

  async listTeams(gameId: string): Promise<GameTeam[]> {
    const { data, error } = await requireSupabase().from("game_teams").select("*").eq("game_id", gameId).order("created_at");
    if (error) throw error;
    return data;
  },

  async createTeam(gameId: string, name: string, color: string) {
    const { data, error } = await requireSupabase().from("game_teams").insert({ game_id: gameId, name, color }).select().single();
    if (error) throw error;
    return data;
  },

  async listTeamAssignments(gameId: string): Promise<TeamAssignment[]> {
    const client = requireSupabase();
    const teams = await this.listTeams(gameId);
    if (teams.length === 0) return [];
    const { data, error } = await client
      .from("team_players")
      .select("team_id, participant_id")
      .in("team_id", teams.map((team) => team.id));
    if (error) throw error;
    return data;
  },

  async assignParticipant(teamId: string, participantId: string) {
    const { error } = await requireSupabase()
      .from("team_players")
      .upsert({ team_id: teamId, participant_id: participantId }, { onConflict: "participant_id" });
    if (error) throw error;
  },

  async unassignParticipant(participantId: string) {
    const { error } = await requireSupabase().from("team_players").delete().eq("participant_id", participantId);
    if (error) throw error;
  },

  async listFixtures(gameId: string): Promise<GameFixture[]> {
    const { data, error } = await requireSupabase()
      .from("game_fixtures")
      .select("*")
      .eq("game_id", gameId)
      .order("created_at");
    if (error) throw error;
    return data;
  },

  async createFixture(gameId: string, homeTeamId: string, awayTeamId: string): Promise<GameFixture> {
    const { data, error } = await requireSupabase()
      .from("game_fixtures")
      .insert({ game_id: gameId, home_team_id: homeTeamId, away_team_id: awayTeamId })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async updateFixtureGoalkeepers(fixtureId: string, homeGoalkeeperId: string | null, awayGoalkeeperId: string | null) {
    const { error } = await requireSupabase()
      .from("game_fixtures")
      .update({ home_goalkeeper_id: homeGoalkeeperId, away_goalkeeper_id: awayGoalkeeperId })
      .eq("id", fixtureId);
    if (error) throw error;
  },

  async updateFixtureStatus(fixtureId: string, status: GameFixture["status"]) {
    const { error } = await requireSupabase()
      .from("game_fixtures")
      .update({ status })
      .eq("id", fixtureId);
    if (error) throw error;
  },

  async listEvents(gameId: string): Promise<GameEvent[]> {
    const { data, error } = await requireSupabase().from("game_events").select("*").eq("game_id", gameId).order("created_at");
    if (error) throw error;
    return data;
  },

  subscribeToGameUpdates(gameId: string, callback: () => void) {
    const client = requireSupabase();
    const channel = client.channel(`pickup-game-${gameId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "game_events", filter: `game_id=eq.${gameId}` }, callback)
      .on("postgres_changes", { event: "*", schema: "public", table: "participants", filter: `game_id=eq.${gameId}` }, callback)
      .on("postgres_changes", { event: "*", schema: "public", table: "game_fixtures", filter: `game_id=eq.${gameId}` }, callback)
      .on("postgres_changes", { event: "*", schema: "public", table: "pickup_games", filter: `id=eq.${gameId}` }, callback)
      .subscribe();
    return () => { void client.removeChannel(channel); };
  },

  async recordEvent(event: Omit<GameEvent, "id" | "created_at">) {
    const { data, error } = await requireSupabase().from("game_events").insert(event).select().single();
    if (error) throw error;
    return data;
  },

  async getPlayerStatistics(userId: string) {
    const { data, error } = await requireSupabase().from("player_statistics").select("*").eq("player_id", userId).maybeSingle();
    if (error) throw error;
    return data;
  },
};
