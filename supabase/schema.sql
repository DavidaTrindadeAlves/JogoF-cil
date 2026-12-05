create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  nickname text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pickup_games (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.profiles(id) on delete restrict,
  name text not null check (char_length(trim(name)) between 2 and 90),
  starts_at timestamptz not null,
  location text not null check (char_length(trim(location)) between 2 and 200),
  description text,
  max_players integer not null check (max_players between 2 and 100),
  players_per_team integer not null check (players_per_team between 1 and 30),
  visibility text not null check (visibility in ('public', 'private')),
  join_policy text not null default 'automatic' check (join_policy in ('automatic', 'approval')),
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'finished', 'canceled')),
  invite_token text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.pickup_games(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('requested', 'selected', 'confirmed', 'waitlisted', 'rejected', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (game_id, user_id)
);

create table if not exists public.game_staff (
  game_id uuid not null references public.pickup_games(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('co-organizer', 'scorekeeper')),
  created_at timestamptz not null default now(),
  primary key (game_id, user_id)
);

create table if not exists public.game_teams (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.pickup_games(id) on delete cascade,
  name text not null,
  color text not null default '#2367df',
  created_at timestamptz not null default now(),
  unique (game_id, name)
);

create table if not exists public.team_players (
  team_id uuid not null references public.game_teams(id) on delete cascade,
  participant_id uuid not null references public.participants(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (team_id, participant_id),
  unique (participant_id)
);

create table if not exists public.game_events (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.pickup_games(id) on delete cascade,
  team_id uuid references public.game_teams(id) on delete set null,
  event_type text not null check (event_type in ('goal', 'own_goal', 'great_save', 'penalty_saved', 'yellow_card', 'red_card', 'match_started', 'match_ended')),
  player_id uuid references public.profiles(id) on delete set null,
  assisted_by uuid references public.profiles(id) on delete set null,
  minute integer check (minute between 0 and 300),
  notes text,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  check (assisted_by is null or assisted_by <> player_id)
);

create index if not exists pickup_games_public_schedule_idx
  on public.pickup_games (starts_at) where visibility = 'public' and status = 'scheduled';
create index if not exists participants_user_status_idx on public.participants (user_id, status);
create index if not exists participants_game_status_idx on public.participants (game_id, status);
create index if not exists game_events_timeline_idx on public.game_events (game_id, created_at);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
drop trigger if exists pickup_games_set_updated_at on public.pickup_games;
create trigger pickup_games_set_updated_at before update on public.pickup_games
for each row execute function public.set_updated_at();
drop trigger if exists participants_set_updated_at on public.participants;
create trigger participants_set_updated_at before update on public.participants
for each row execute function public.set_updated_at();

create or replace function public.validate_pickup_game()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.players_per_team > new.max_players then
    raise exception 'Jogadores por time não pode ser maior que o limite da pelada.';
  end if;
  if new.status = 'scheduled' and new.starts_at <= now() then
    raise exception 'A data e o horário da pelada precisam estar no futuro.';
  end if;
  if tg_op = 'UPDATE' then
    if new.organizer_id <> old.organizer_id then
      raise exception 'O organizador da pelada não pode ser alterado.';
    end if;
    if new.status <> old.status and not (
      (new.status = 'canceled' and old.status in ('scheduled', 'live'))
      or (old.status = 'scheduled' and new.status = 'live' and exists (
        select 1 from public.game_events where game_id = old.id and event_type = 'match_started'
      ))
      or (old.status = 'live' and new.status = 'finished' and exists (
        select 1 from public.game_events where game_id = old.id and event_type = 'match_ended'
      ))
    ) then
      raise exception 'A situação da partida deve ser atualizada pelos eventos correspondentes.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists pickup_games_validate on public.pickup_games;
create trigger pickup_games_validate before insert or update on public.pickup_games
for each row execute function public.validate_pickup_game();

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1)));
  return new;
end;
$$;

drop trigger if exists create_profile_after_signup on auth.users;
create trigger create_profile_after_signup
after insert on auth.users
for each row execute function public.create_profile_for_new_user();

create or replace function public.can_manage_game(target_game_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.pickup_games g
    where g.id = target_game_id and g.organizer_id = (select auth.uid())
  ) or exists (
    select 1 from public.game_staff s
    where s.game_id = target_game_id
      and s.user_id = (select auth.uid())
      and s.role = 'co-organizer'
  );
$$;

create or replace function public.can_record_game_event(target_game_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.can_manage_game(target_game_id)
    or exists (
      select 1 from public.game_staff s
      where s.game_id = target_game_id
        and s.user_id = (select auth.uid())
        and s.role = 'scorekeeper'
    );
$$;

create or replace function public.can_view_game(target_game_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.can_manage_game(target_game_id)
    or public.can_record_game_event(target_game_id)
    or exists (
      select 1 from public.participants p
      where p.game_id = target_game_id and p.user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.pickup_games g
      where g.id = target_game_id and g.visibility = 'public' and g.status <> 'canceled'
    );
$$;

create or replace function public.can_view_profile(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select target_user_id = (select auth.uid())
    or exists (
      select 1
      from public.participants target
      join public.participants viewer on viewer.game_id = target.game_id
      where target.user_id = target_user_id
        and (viewer.user_id = (select auth.uid()) or public.can_record_game_event(target.game_id))
    )
    or exists (
      select 1
      from public.pickup_games g
      join public.participants viewer on viewer.game_id = g.id
      where g.organizer_id = target_user_id and viewer.user_id = (select auth.uid())
    )
    or exists (
      select 1
      from public.game_staff target_staff
      join public.participants viewer on viewer.game_id = target_staff.game_id
      where target_staff.user_id = target_user_id and viewer.user_id = (select auth.uid())
    );
$$;

create or replace function public.join_pickup_game(target_game_id uuid, invite_code text default null)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  target_game public.pickup_games%rowtype;
  occupied integer;
  next_status text;
begin
  if auth.uid() is null then
    raise exception 'Faça login para participar desta pelada.';
  end if;

  select * into target_game from public.pickup_games where id = target_game_id for update;
  if not found or target_game.status = 'canceled' then
    raise exception 'Pelada não encontrada ou cancelada.';
  end if;
  if target_game.visibility = 'private' and target_game.invite_token is distinct from invite_code then
    raise exception 'Convite inválido para esta pelada privada.';
  end if;
  if target_game.status <> 'scheduled' then
    raise exception 'As inscrições desta pelada estão encerradas.';
  end if;
  if exists (select 1 from public.participants where game_id = target_game_id and user_id = auth.uid() and status not in ('cancelled', 'rejected')) then
    raise exception 'Você já está inscrito ou tem uma solicitação pendente.';
  end if;

  select count(*) into occupied
  from public.participants
  where game_id = target_game_id and status in ('selected', 'confirmed');

  if occupied >= target_game.max_players then
    next_status := 'waitlisted';
  elsif target_game.join_policy = 'approval' then
    next_status := 'requested';
  else
    next_status := 'confirmed';
  end if;

  insert into public.participants (game_id, user_id, status)
  values (target_game_id, auth.uid(), next_status)
  on conflict (game_id, user_id) do update set status = excluded.status, updated_at = now();
  return next_status;
end;
$$;

create or replace function public.get_private_game_by_invite(invite_code text)
returns setof public.pickup_games
language sql
stable
security definer
set search_path = public
as $$
  select * from public.pickup_games g
  where g.invite_token = invite_code
    and g.visibility = 'private'
    and g.status <> 'canceled';
$$;

create or replace function public.manage_game_participant(target_participant_id uuid, next_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  target_participant public.participants%rowtype;
  target_game public.pickup_games%rowtype;
  occupied integer;
begin
  if next_status not in ('selected', 'confirmed', 'waitlisted', 'rejected', 'cancelled') then
    raise exception 'Status de inscrição inválido.';
  end if;
  select * into target_participant from public.participants where id = target_participant_id for update;
  if not found or not public.can_manage_game(target_participant.game_id) then
    raise exception 'Você não tem permissão para gerenciar esta inscrição.';
  end if;
  select * into target_game from public.pickup_games where id = target_participant.game_id for update;
  if next_status in ('selected', 'confirmed') then
    select count(*) into occupied from public.participants
    where game_id = target_game.id and status in ('selected', 'confirmed') and id <> target_participant_id;
    if occupied >= target_game.max_players then
      raise exception 'Não há vagas disponíveis nesta pelada.';
    end if;
  end if;
  update public.participants set status = next_status where id = target_participant_id;
end;
$$;

create or replace function public.validate_game_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  current_game public.pickup_games%rowtype;
begin
  select * into current_game from public.pickup_games where id = new.game_id for update;
  if not found or current_game.status in ('finished', 'canceled') then
    raise exception 'A partida não está disponível para novos eventos.';
  end if;
  if new.event_type = 'match_started' then
    if current_game.status <> 'scheduled' or exists (select 1 from public.game_events where game_id = new.game_id and event_type = 'match_started') then
      raise exception 'O início da partida já foi registrado.';
    end if;
  elsif new.event_type = 'match_ended' then
    if current_game.status <> 'live' or exists (select 1 from public.game_events where game_id = new.game_id and event_type = 'match_ended') then
      raise exception 'A partida precisa estar em andamento antes de ser encerrada.';
    end if;
  elsif current_game.status <> 'live' then
    raise exception 'Registre o início da partida antes dos acontecimentos do jogo.';
  end if;

  if new.event_type in ('goal', 'own_goal', 'great_save', 'penalty_saved', 'yellow_card', 'red_card') and new.player_id is null then
    raise exception 'Selecione o jogador envolvido no evento.';
  end if;
  if new.player_id is not null and not exists (
    select 1 from public.participants
    where game_id = new.game_id and user_id = new.player_id and status in ('selected', 'confirmed')
  ) then
    raise exception 'O jogador precisa estar confirmado nesta pelada.';
  end if;
  if new.assisted_by is not null and (
    new.event_type <> 'goal'
    or not exists (
      select 1 from public.participants
      where game_id = new.game_id and user_id = new.assisted_by and status in ('selected', 'confirmed')
    )
  ) then
    raise exception 'A assistência precisa ser de um participante confirmado.';
  end if;
  if new.team_id is not null and not exists (
    select 1 from public.game_teams where id = new.team_id and game_id = new.game_id
  ) then
    raise exception 'O time selecionado não pertence a esta pelada.';
  end if;
  if new.event_type in ('goal', 'own_goal') and new.team_id is null then
    raise exception 'Selecione o time que pontua.';
  end if;
  return new;
end;
$$;

drop trigger if exists game_events_validate on public.game_events;
create trigger game_events_validate before insert on public.game_events
for each row execute function public.validate_game_event();

create or replace function public.apply_game_event_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.event_type = 'match_started' then
    update public.pickup_games set status = 'live' where id = new.game_id;
  elsif new.event_type = 'match_ended' then
    update public.pickup_games set status = 'finished' where id = new.game_id;
  end if;
  return new;
end;
$$;

drop trigger if exists game_events_apply_status on public.game_events;
create trigger game_events_apply_status after insert on public.game_events
for each row execute function public.apply_game_event_status();

create or replace function public.validate_team_player()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  team_game_id uuid;
  participant_game_id uuid;
  participant_status text;
begin
  select game_id into team_game_id from public.game_teams where id = new.team_id;
  select game_id, status into participant_game_id, participant_status
  from public.participants where id = new.participant_id;
  if team_game_id is null or team_game_id <> participant_game_id then
    raise exception 'O jogador e o time precisam pertencer à mesma pelada.';
  end if;
  if participant_status not in ('selected', 'confirmed') then
    raise exception 'Só é possível escalar jogadores selecionados ou confirmados.';
  end if;
  return new;
end;
$$;

drop trigger if exists team_players_validate on public.team_players;
create trigger team_players_validate before insert or update on public.team_players
for each row execute function public.validate_team_player();

create or replace view public.game_scoreboard
with (security_invoker = true)
as
select t.game_id, t.id as team_id, t.name as team_name, t.color,
  count(e.id) filter (where e.event_type in ('goal', 'own_goal'))::integer as goals
from public.game_teams t
left join public.game_events e on e.team_id = t.id
group by t.game_id, t.id, t.name, t.color;

create or replace view public.player_statistics
with (security_invoker = true)
as
with appearances as (
  select p.user_id as player_id, count(*)::integer as appearances
  from public.participants p
  join public.pickup_games g on g.id = p.game_id
  where p.status in ('selected', 'confirmed')
    and g.status = 'finished'
    and exists (
      select 1 from public.game_events started
      where started.game_id = g.id and started.event_type = 'match_started'
    )
  group by p.user_id
), event_totals as (
  select e.player_id,
    count(*) filter (where e.event_type = 'goal')::integer as goals,
    count(*) filter (where e.event_type = 'great_save')::integer as great_saves,
    count(*) filter (where e.event_type = 'penalty_saved')::integer as penalties_saved,
    count(*) filter (where e.event_type = 'yellow_card')::integer as yellow_cards,
    count(*) filter (where e.event_type = 'red_card')::integer as red_cards
  from public.game_events e
  join public.pickup_games g on g.id = e.game_id and g.status = 'finished'
  where e.player_id is not null
  group by e.player_id
), assist_totals as (
  select e.assisted_by as player_id, count(*)::integer as assists
  from public.game_events e
  join public.pickup_games g on g.id = e.game_id and g.status = 'finished'
  where e.event_type = 'goal' and e.assisted_by is not null
  group by e.assisted_by
), all_players as (
  select player_id from appearances
  union select player_id from event_totals
  union select player_id from assist_totals
)
select ap.player_id,
  coalesce(a.appearances, 0)::integer as appearances,
  coalesce(et.goals, 0)::integer as goals,
  coalesce(ast.assists, 0)::integer as assists,
  coalesce(et.great_saves, 0)::integer as great_saves,
  coalesce(et.penalties_saved, 0)::integer as penalties_saved,
  coalesce(et.yellow_cards, 0)::integer as yellow_cards,
  coalesce(et.red_cards, 0)::integer as red_cards
from all_players ap
left join appearances a using (player_id)
left join event_totals et using (player_id)
left join assist_totals ast using (player_id);

alter table public.profiles enable row level security;
alter table public.pickup_games enable row level security;
alter table public.participants enable row level security;
alter table public.game_staff enable row level security;
alter table public.game_teams enable row level security;
alter table public.team_players enable row level security;
alter table public.game_events enable row level security;

create policy "Profiles are visible to self and shared game participants"
on public.profiles for select to authenticated using (public.can_view_profile(id));
create policy "Users can update their own profile"
on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Public games and accessible private games can be read"
on public.pickup_games for select to anon, authenticated
using ((visibility = 'public' and status <> 'canceled') or public.can_view_game(id));
create policy "Authenticated users can create games as themselves"
on public.pickup_games for insert to authenticated
with check (organizer_id = (select auth.uid()));
create policy "Game managers can update games"
on public.pickup_games for update to authenticated
using (public.can_manage_game(id)) with check (public.can_manage_game(id));

create policy "Game participants are visible to game members"
on public.participants for select to authenticated using (public.can_view_game(game_id));
create policy "Game staff are visible to game members"
on public.game_staff for select to authenticated using (public.can_view_game(game_id));
create policy "Game managers can manage staff"
on public.game_staff for all to authenticated
using (public.can_manage_game(game_id)) with check (public.can_manage_game(game_id));

create policy "Teams are visible to game members"
on public.game_teams for select to anon, authenticated using (public.can_view_game(game_id));
create policy "Game managers can manage teams"
on public.game_teams for all to authenticated
using (public.can_manage_game(game_id)) with check (public.can_manage_game(game_id));

create policy "Team assignments are visible to game members"
on public.team_players for select to authenticated
using (exists (select 1 from public.game_teams t where t.id = team_id and public.can_view_game(t.game_id)));
create policy "Game managers can manage team assignments"
on public.team_players for all to authenticated
using (exists (select 1 from public.game_teams t where t.id = team_id and public.can_manage_game(t.game_id)))
with check (exists (select 1 from public.game_teams t where t.id = team_id and public.can_manage_game(t.game_id)));

create policy "Game events are visible to game members"
on public.game_events for select to anon, authenticated using (public.can_view_game(game_id));
create policy "Game managers can record events"
on public.game_events for insert to authenticated
with check (created_by = (select auth.uid()) and public.can_record_game_event(game_id));

grant execute on function public.join_pickup_game(uuid, text) to authenticated;
grant execute on function public.get_private_game_by_invite(text) to anon, authenticated;
grant execute on function public.manage_game_participant(uuid, text) to authenticated;
grant execute on function public.can_manage_game(uuid) to anon, authenticated;
grant execute on function public.can_record_game_event(uuid) to anon, authenticated;
grant execute on function public.can_view_game(uuid) to anon, authenticated;
grant execute on function public.can_view_profile(uuid) to authenticated;
grant select on public.profiles to authenticated;
grant update on public.profiles to authenticated;
grant select on public.pickup_games to anon, authenticated;
grant insert, update on public.pickup_games to authenticated;
grant select on public.participants to authenticated;
grant select on public.game_staff to authenticated;
grant insert, update, delete on public.game_staff to authenticated;
grant select on public.game_teams to anon, authenticated;
grant insert, update, delete on public.game_teams to authenticated;
grant select, insert, update, delete on public.team_players to authenticated;
grant select on public.game_events to anon, authenticated;
grant insert on public.game_events to authenticated;
grant select on public.game_scoreboard, public.player_statistics to authenticated;

do $$
declare
  table_name text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach table_name in array array['pickup_games', 'participants', 'game_events'] loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = table_name
      ) then
        execute format('alter publication supabase_realtime add table public.%I', table_name);
      end if;
    end loop;
  end if;
end;
$$;
