export type Profile = {
  id: string;
  name: string;
  nickname: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

export type PickupGame = {
  id: string;
  organizer_id: string;
  name: string;
  starts_at: string;
  location: string;
  description: string | null;
  max_players: number;
  players_per_team: number;
  visibility: "public" | "private";
  join_policy: "automatic" | "approval";
  status: "scheduled" | "live" | "finished" | "canceled";
  invite_token: string;
  created_at: string;
  updated_at: string;
};

export type Participant = {
  id: string;
  game_id: string;
  user_id: string;
  status: "requested" | "selected" | "confirmed" | "waitlisted" | "rejected" | "cancelled";
  created_at: string;
  updated_at: string;
};

export type GameTeam = {
  id: string;
  game_id: string;
  name: string;
  color: string;
  created_at: string;
};

export type TeamPlayer = {
  team_id: string;
  participant_id: string;
  created_at: string;
};

export type GameEvent = {
  id: string;
  game_id: string;
  team_id: string | null;
  event_type: "goal" | "own_goal" | "great_save" | "penalty_saved" | "yellow_card" | "red_card" | "match_started" | "match_ended";
  player_id: string | null;
  assisted_by: string | null;
  minute: number | null;
  notes: string | null;
  created_by: string;
  created_at: string;
};

type Table<Row, Insert, Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile, Pick<Profile, "id" | "name"> & Partial<Omit<Profile, "id" | "name">>>;
      pickup_games: Table<PickupGame, Omit<PickupGame, "id" | "created_at" | "updated_at" | "invite_token" | "status"> & Partial<Pick<PickupGame, "id" | "created_at" | "updated_at" | "invite_token" | "status">>>;
      participants: Table<Participant, Omit<Participant, "id" | "created_at" | "updated_at"> & Partial<Pick<Participant, "id" | "created_at" | "updated_at">>>;
      game_teams: Table<GameTeam, Omit<GameTeam, "id" | "created_at"> & Partial<Pick<GameTeam, "id" | "created_at">>>;
      team_players: Table<TeamPlayer, Omit<TeamPlayer, "created_at"> & Partial<Pick<TeamPlayer, "created_at">>>;
      game_events: Table<GameEvent, Omit<GameEvent, "id" | "created_at"> & Partial<Pick<GameEvent, "id" | "created_at">>>;
    };
    Views: {
      player_statistics: {
        Row: {
          player_id: string;
          appearances: number;
          goals: number;
          assists: number;
          great_saves: number;
          penalties_saved: number;
          yellow_cards: number;
          red_cards: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      join_pickup_game: {
        Args: { target_game_id: string; invite_code?: string | null };
        Returns: Participant["status"];
      };
      get_private_game_by_invite: {
        Args: { invite_code: string };
        Returns: PickupGame[];
      };
      manage_game_participant: {
        Args: { target_participant_id: string; next_status: Participant["status"] };
        Returns: undefined;
      };
      can_manage_game: {
        Args: { target_game_id: string };
        Returns: boolean;
      };
      can_record_game_event: {
        Args: { target_game_id: string };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
