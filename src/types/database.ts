export type PlayerPosition = "goalkeeper" | "defender" | "midfielder" | "forward";
export type GroupMemberType = "monthly" | "daily";
export type GroupCardTier = "Bronze" | "Prata" | "Ouro" | "Legends";
export const playerPositionLabels: Record<PlayerPosition, string> = {
  goalkeeper: "Goleiro",
  defender: "Zagueiro",
  midfielder: "Meio-campista",
  forward: "Atacante",
};

export type Profile = {
  id: string;
  name: string;
  nickname: string | null;
  avatar_url: string | null;
  position: PlayerPosition | null;
  created_at: string;
  updated_at: string;
};

export type GameGroup = {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  visibility: "public" | "private";
  invite_token: string;
  created_at: string;
  updated_at: string;
};

export type GroupMember = {
  group_id: string;
  user_id: string;
  role: "owner" | "member";
  is_admin: boolean;
  member_type: GroupMemberType | null;
  status: "pending" | "active" | "rejected" | "left";
  payment_status: "paid" | "pending";
  paid_through: string | null;
  created_at: string;
  updated_at: string;
};

export type PickupGame = {
  id: string;
  group_id: string | null;
  organizer_id: string;
  name: string;
  starts_at: string;
  location: string;
  description: string | null;
  max_players: number;
  players_per_team: number;
  visibility: "public" | "private";
  join_policy: "automatic" | "approval";
  daily_signup_open: boolean;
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
  attendance_type: "monthly" | "daily";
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

export type GameFixture = {
  id: string;
  game_id: string;
  home_team_id: string;
  away_team_id: string;
  home_goalkeeper_id: string | null;
  away_goalkeeper_id: string | null;
  status: "scheduled" | "live" | "finished";
  started_at: string | null;
  finished_at: string | null;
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
  fixture_id: string | null;
  team_id: string | null;
  event_type: "goal" | "own_goal" | "great_save" | "penalty_saved" | "yellow_card" | "red_card" | "match_started" | "match_ended";
  player_id: string | null;
  assisted_by: string | null;
  minute: number | null;
  notes: string | null;
  created_by: string;
  created_at: string;
};

export type GroupGameRating = {
  group_id: string;
  game_id: string;
  player_id: string;
  vote_count: number;
  average_stars: number;
  rating: number;
};

export type GroupPlayerRating = Omit<GroupGameRating, "game_id" | "average_stars"> & { average_stars: number | null };

export function getGroupCardTier(rating: number): GroupCardTier {
  if (rating >= 90) return "Legends";
  if (rating >= 75) return "Ouro";
  if (rating >= 60) return "Prata";
  return "Bronze";
}

export type GamePlayerRating = {
  group_id: string;
  game_id: string;
  voter_id: string;
  player_id: string;
  stars: number;
  created_at: string;
  updated_at: string;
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
      game_groups: Table<GameGroup, Omit<GameGroup, "id" | "created_at" | "updated_at" | "invite_token"> & Partial<Pick<GameGroup, "id" | "created_at" | "updated_at" | "invite_token">>>;
      group_members: Table<GroupMember, Pick<GroupMember, "group_id" | "user_id"> & Partial<Omit<GroupMember, "group_id" | "user_id">>>;
      pickup_games: Table<PickupGame, Omit<PickupGame, "id" | "created_at" | "updated_at" | "invite_token" | "status" | "daily_signup_open"> & Partial<Pick<PickupGame, "id" | "created_at" | "updated_at" | "invite_token" | "status" | "daily_signup_open">>>;
      participants: Table<Participant, Omit<Participant, "id" | "created_at" | "updated_at" | "attendance_type"> & Partial<Pick<Participant, "id" | "created_at" | "updated_at" | "attendance_type">>>;
      game_teams: Table<GameTeam, Omit<GameTeam, "id" | "created_at"> & Partial<Pick<GameTeam, "id" | "created_at">>>;
      game_fixtures: Table<GameFixture, Omit<GameFixture, "id" | "created_at" | "status" | "started_at" | "finished_at" | "home_goalkeeper_id" | "away_goalkeeper_id"> & Partial<Pick<GameFixture, "id" | "created_at" | "status" | "started_at" | "finished_at" | "home_goalkeeper_id" | "away_goalkeeper_id">>>;
      team_players: Table<TeamPlayer, Omit<TeamPlayer, "created_at"> & Partial<Pick<TeamPlayer, "created_at">>>;
      game_events: Table<GameEvent, Omit<GameEvent, "id" | "created_at"> & Partial<Pick<GameEvent, "id" | "created_at">>>;
      game_player_ratings: Table<GamePlayerRating, Omit<GamePlayerRating, "created_at" | "updated_at"> & Partial<Pick<GamePlayerRating, "created_at" | "updated_at">>>;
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
      group_game_player_ratings: {
        Row: GroupGameRating;
        Relationships: [];
      };
      group_player_ratings: {
        Row: GroupPlayerRating;
        Relationships: [];
      };
    };
    Functions: {
      get_private_group_by_invite: {
        Args: { invite_code: string };
        Returns: GameGroup[];
      };
      request_group_membership: {
        Args: { target_group_id: string; invite_code?: string | null };
        Returns: GroupMember["status"];
      };
      review_group_membership: {
        Args: { target_group_id: string; target_user_id: string; approve: boolean };
        Returns: undefined;
      };
      update_group_member_payment: {
        Args: { target_group_id: string; target_user_id: string; next_payment_status: GroupMember["payment_status"]; next_paid_through?: string | null };
        Returns: undefined;
      };
      set_group_member_type: {
        Args: { target_group_id: string; target_user_id: string; next_member_type: GroupMemberType };
        Returns: undefined;
      };
      set_group_admin: {
        Args: { target_group_id: string; target_user_id: string; make_admin: boolean };
        Returns: undefined;
      };
      leave_group: {
        Args: { target_group_id: string };
        Returns: undefined;
      };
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
      can_manage_group: {
        Args: { target_group_id: string };
        Returns: boolean;
      };
      can_view_group: {
        Args: { target_group_id: string };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
