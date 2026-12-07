create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  nickname text,
  avatar_url text,
  position text check (position in ('goalkeeper', 'defender', 'midfielder', 'forward')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.game_groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  name text not null check (char_length(trim(name)) between 2 and 90),
  description text,
  visibility text not null check (visibility in ('public', 'private')),
  invite_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.game_groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  is_admin boolean not null default false,
  member_type text check (member_type in ('monthly', 'daily')),
  status text not null default 'pending' check (status in ('pending', 'active', 'rejected', 'left')),
  payment_status text not null default 'pending' check (payment_status in ('paid', 'pending')),
  paid_through date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table if not exists public.pickup_games (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.game_groups(id) on delete set null,
  organizer_id uuid not null references public.profiles(id) on delete restrict,
  name text not null check (char_length(trim(name)) between 2 and 90),
  starts_at timestamptz not null,
  location text not null check (char_length(trim(location)) between 2 and 200),
  description text,
  max_players integer not null check (max_players between 2 and 100),
  players_per_team integer not null check (players_per_team between 1 and 30),
  visibility text not null check (visibility in ('public', 'private')),
  join_policy text not null default 'automatic' check (join_policy in ('automatic', 'approval')),
  daily_signup_open boolean not null default false,
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'finished', 'canceled')),
  invite_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.pickup_games(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('requested', 'selected', 'confirmed', 'waitlisted', 'rejected', 'cancelled')),
  attendance_type text not null default 'daily' check (attendance_type in ('monthly', 'daily')),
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

create table if not exists public.game_fixtures (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.pickup_games(id) on delete cascade,
  home_team_id uuid not null references public.game_teams(id) on delete cascade,
  away_team_id uuid not null references public.game_teams(id) on delete cascade,
  home_goalkeeper_id uuid references public.profiles(id) on delete set null,
  away_goalkeeper_id uuid references public.profiles(id) on delete set null,
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'finished')),
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  check (home_team_id <> away_team_id),
  unique (game_id, home_team_id, away_team_id)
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
  fixture_id uuid references public.game_fixtures(id) on delete set null,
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

create table if not exists public.game_player_ratings (
  group_id uuid not null references public.game_groups(id) on delete cascade,
  game_id uuid not null references public.pickup_games(id) on delete cascade,
  voter_id uuid not null references public.profiles(id) on delete cascade,
  player_id uuid not null references public.profiles(id) on delete cascade,
  stars integer not null check (stars between 1 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (game_id, voter_id, player_id),
  check (voter_id <> player_id)
);

alter table public.pickup_games add column if not exists group_id uuid references public.game_groups(id) on delete set null;
alter table public.pickup_games add column if not exists daily_signup_open boolean not null default false;
alter table public.profiles add column if not exists position text check (position in ('goalkeeper', 'defender', 'midfielder', 'forward'));
alter table public.group_members add column if not exists is_admin boolean not null default false;
alter table public.group_members add column if not exists member_type text check (member_type in ('monthly', 'daily'));
alter table public.participants add column if not exists attendance_type text not null default 'daily'
  check (attendance_type in ('monthly', 'daily'));
alter table public.game_events add column if not exists fixture_id uuid references public.game_fixtures(id) on delete set null;
update public.group_members m
set is_admin = true
from public.game_groups g
where g.id = m.group_id and g.owner_id = m.user_id and m.status = 'active';
update public.group_members m
set member_type = 'monthly'
where m.role <> 'owner' and m.payment_status = 'paid' and m.member_type is null;
alter table public.game_groups alter column invite_token set default replace(gen_random_uuid()::text, '-', '');
alter table public.pickup_games alter column invite_token set default replace(gen_random_uuid()::text, '-', '');

create index if not exists pickup_games_public_schedule_idx
  on public.pickup_games (starts_at) where visibility = 'public' and status = 'scheduled';
create index if not exists pickup_games_group_schedule_idx on public.pickup_games (group_id, starts_at);
create index if not exists participants_user_status_idx on public.participants (user_id, status);
create index if not exists participants_game_status_idx on public.participants (game_id, status);
create index if not exists game_events_timeline_idx on public.game_events (game_id, created_at);
create index if not exists group_members_user_status_idx on public.group_members (user_id, status);
create index if not exists game_fixtures_game_created_idx on public.game_fixtures (game_id, created_at);
create index if not exists game_events_fixture_idx on public.game_events (fixture_id, created_at);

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
drop trigger if exists game_groups_set_updated_at on public.game_groups;
create trigger game_groups_set_updated_at before update on public.game_groups
for each row execute function public.set_updated_at();
drop trigger if exists group_members_set_updated_at on public.group_members;
create trigger group_members_set_updated_at before update on public.group_members
for each row execute function public.set_updated_at();
drop trigger if exists game_player_ratings_set_updated_at on public.game_player_ratings;
create trigger game_player_ratings_set_updated_at before update on public.game_player_ratings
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
  if new.group_id is not null and not public.can_manage_group(new.group_id) then
    if tg_op <> 'UPDATE' then
      raise exception 'Somente o dono do grupo pode associar peladas a ele.';
    end if;
    if new.group_id is distinct from old.group_id or not public.can_manage_game(old.id) then
      raise exception 'Somente o dono do grupo pode associar peladas a ele.';
    end if;
  end if;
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
  insert into public.profiles (id, name, position)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'position'
  );
  return new;
end;
$$;

drop trigger if exists create_profile_after_signup on auth.users;
create trigger create_profile_after_signup
after insert on auth.users
for each row execute function public.create_profile_for_new_user();

create or replace function public.add_group_owner_membership()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.group_members (group_id, user_id, role, is_admin, status, payment_status)
  values (new.id, new.owner_id, 'owner', true, 'active', 'paid');
  return new;
end;
$$;

drop trigger if exists game_groups_add_owner on public.game_groups;
create trigger game_groups_add_owner after insert on public.game_groups
for each row execute function public.add_group_owner_membership();

create or replace function public.can_manage_group(target_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.group_members m
    where m.group_id = target_group_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and m.is_admin
  );
$$;

create or replace function public.can_view_group(target_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.group_members m
    where m.group_id = target_group_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
  );
$$;

create or replace function public.get_private_group_by_invite(invite_code text)
returns setof public.game_groups
language sql
stable
security definer
set search_path = public
as $$
  select * from public.game_groups g
  where g.invite_token = invite_code and g.visibility = 'private';
$$;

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
  select exists (
    select 1 from public.pickup_games g
    where g.id = target_game_id
      and g.status <> 'canceled'
      and (
        public.can_manage_game(target_game_id)
        or public.can_record_game_event(target_game_id)
        or exists (
          select 1 from public.participants p
          where p.game_id = target_game_id and p.user_id = (select auth.uid())
        )
        or (g.group_id is not null and public.can_view_group(g.group_id))
        or g.visibility = 'public'
      )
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
    )
    or exists (
      select 1
      from public.group_members target_member
      join public.group_members viewer_member on viewer_member.group_id = target_member.group_id
      where target_member.user_id = target_user_id
        and target_member.status = 'active'
        and viewer_member.user_id = (select auth.uid())
        and viewer_member.status = 'active'
    )
    or exists (
      select 1
      from public.group_members target_member
      join public.game_groups g on g.id = target_member.group_id
      where target_member.user_id = target_user_id
        and g.owner_id = (select auth.uid())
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
  monthly_member boolean := false;
begin
  if auth.uid() is null then
    raise exception 'Faça login para participar desta pelada.';
  end if;

  select * into target_game from public.pickup_games where id = target_game_id for update;
  if not found or target_game.status = 'canceled' then
    raise exception 'Pelada não encontrada ou cancelada.';
  end if;
  if target_game.visibility = 'private'
    and target_game.invite_token is distinct from invite_code
    and (target_game.group_id is null or not public.can_view_group(target_game.group_id)) then
    raise exception 'Convite inválido para esta pelada privada.';
  end if;
  if target_game.status <> 'scheduled' then
    raise exception 'As inscrições desta pelada estão encerradas.';
  end if;
  if exists (select 1 from public.participants where game_id = target_game_id and user_id = auth.uid() and status not in ('cancelled', 'rejected')) then
    raise exception 'Você já está inscrito ou tem uma solicitação pendente.';
  end if;

  if target_game.group_id is not null then
    if exists (
      select 1 from public.group_members m
      where m.group_id = target_game.group_id
        and m.user_id = auth.uid()
        and m.status in ('active', 'pending')
        and m.role <> 'owner'
        and m.member_type is null
    ) then
      raise exception 'Aguarde um administrador classificar você como mensalista ou diarista.';
    end if;
    select exists (
      select 1 from public.group_members m
      where m.group_id = target_game.group_id
        and m.user_id = auth.uid()
        and m.status = 'active'
        and (
          m.role = 'owner'
          or (
            m.member_type = 'monthly'
            and m.payment_status = 'paid'
            and (m.paid_through is null or m.paid_through >= current_date)
          )
        )
    ) into monthly_member;

    if not monthly_member and not target_game.daily_signup_open then
      raise exception 'As vagas para diaristas ainda não foram liberadas pelo organizador.';
    end if;
  end if;

  select count(*) into occupied
  from public.participants
  where game_id = target_game_id and status in ('selected', 'confirmed');

  if occupied >= target_game.max_players then
    next_status := 'waitlisted';
  elsif target_game.group_id is not null and not monthly_member then
    next_status := 'requested';
  elsif target_game.join_policy = 'approval' then
    next_status := 'requested';
  else
    next_status := 'confirmed';
  end if;

  insert into public.participants (game_id, user_id, status, attendance_type)
  values (target_game_id, auth.uid(), next_status, case when monthly_member then 'monthly' else 'daily' end)
  on conflict (game_id, user_id) do update
  set status = excluded.status, attendance_type = excluded.attendance_type, updated_at = now();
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

create or replace function public.request_group_membership(target_group_id uuid, invite_code text default null)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  target_group public.game_groups%rowtype;
  next_status text;
  current_status text;
begin
  if auth.uid() is null then
    raise exception 'Entre na sua conta para solicitar acesso ao grupo.';
  end if;

  select * into target_group from public.game_groups where id = target_group_id;
  if not found then
    raise exception 'Grupo não encontrado.';
  end if;

  if target_group.visibility = 'private' then
    if target_group.invite_token is distinct from invite_code then
      raise exception 'Este convite de grupo é inválido.';
    end if;
    next_status := 'active';
  else
    next_status := 'pending';
  end if;

  select status into current_status from public.group_members
  where group_id = target_group_id and user_id = auth.uid();
  if current_status = 'active' or (current_status = 'pending' and next_status = 'pending') then
    return current_status;
  end if;

  insert into public.group_members (group_id, user_id, role, status, payment_status, paid_through)
  values (target_group_id, auth.uid(), 'member', next_status, 'pending', null)
  on conflict (group_id, user_id) do update
  set role = 'member', is_admin = false, member_type = null, status = excluded.status,
      payment_status = 'pending', paid_through = null, updated_at = now();
  return next_status;
end;
$$;

create or replace function public.set_group_member_type(
  target_group_id uuid,
  target_user_id uuid,
  next_member_type text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.can_manage_group(target_group_id) then
    raise exception 'Somente um administrador ativo pode classificar os membros.';
  end if;
  if next_member_type is null or next_member_type not in ('monthly', 'daily') then
    raise exception 'Classificação inválida.';
  end if;
  update public.group_members
  set member_type = next_member_type,
      payment_status = case when next_member_type = 'monthly' then payment_status else 'pending' end,
      paid_through = case when next_member_type = 'monthly' then paid_through else null end
  where group_id = target_group_id and user_id = target_user_id
    and status = 'active' and role <> 'owner';
  if not found then
    raise exception 'Membro ativo não encontrado.';
  end if;
end;
$$;

create or replace function public.set_group_admin(
  target_group_id uuid,
  target_user_id uuid,
  make_admin boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  current_owner uuid;
  next_owner uuid;
  other_admin_count integer;
begin
  if not public.can_manage_group(target_group_id) then
    raise exception 'Somente um administrador ativo pode gerenciar administradores.';
  end if;
  select owner_id into current_owner from public.game_groups where id = target_group_id for update;
  if not exists (
    select 1 from public.group_members
    where group_id = target_group_id and user_id = target_user_id and status = 'active'
  ) then
    raise exception 'O usuário precisa ser membro ativo do grupo.';
  end if;

  if make_admin then
    update public.group_members set is_admin = true
    where group_id = target_group_id and user_id = target_user_id;
    return;
  end if;

  if target_user_id = current_owner and target_user_id <> auth.uid() then
    raise exception 'O criador só pode sair de admin por escolha própria.';
  end if;
  select count(*) into other_admin_count
  from public.group_members
  where group_id = target_group_id and status = 'active'
    and is_admin and user_id <> target_user_id;
  if other_admin_count = 0 then
    raise exception 'Nomeie outro administrador antes de remover o último admin.';
  end if;

  if target_user_id = current_owner then
    select user_id into next_owner
    from public.group_members
    where group_id = target_group_id and status = 'active'
      and is_admin and user_id <> target_user_id
    order by created_at, user_id
    limit 1;
    update public.game_groups set owner_id = next_owner where id = target_group_id;
    update public.group_members set role = 'member'
    where group_id = target_group_id and user_id = target_user_id;
    update public.group_members set role = 'owner'
    where group_id = target_group_id and user_id = next_owner;
  end if;
  update public.group_members set is_admin = false
  where group_id = target_group_id and user_id = target_user_id;
end;
$$;

create or replace function public.leave_group(target_group_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  current_owner uuid;
  next_owner uuid;
  member_is_admin boolean;
begin
  select owner_id into current_owner from public.game_groups where id = target_group_id for update;
  select is_admin into member_is_admin
  from public.group_members
  where group_id = target_group_id and user_id = auth.uid() and status = 'active'
  for update;
  if not found then
    raise exception 'Você não é um membro ativo deste grupo.';
  end if;
  if member_is_admin then
    select user_id into next_owner
    from public.group_members
    where group_id = target_group_id and status = 'active'
      and is_admin and user_id <> auth.uid()
    order by created_at, user_id
    limit 1;
    if next_owner is null then
      raise exception 'Nomeie outro administrador antes de sair do grupo.';
    end if;
  end if;
  if current_owner = auth.uid() then
    update public.game_groups set owner_id = next_owner where id = target_group_id;
    update public.group_members set role = 'member'
    where group_id = target_group_id and user_id = auth.uid();
    update public.group_members set role = 'owner'
    where group_id = target_group_id and user_id = next_owner;
  end if;
  update public.group_members
  set status = 'left', is_admin = false, updated_at = now()
  where group_id = target_group_id and user_id = auth.uid();
end;
$$;

create or replace function public.review_group_membership(target_group_id uuid, target_user_id uuid, approve boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.can_manage_group(target_group_id) then
    raise exception 'Somente o dono do grupo pode aprovar solicitações.';
  end if;
  update public.group_members
  set status = case when approve then 'active' else 'rejected' end,
      payment_status = case when approve then 'pending' else payment_status end
  where group_id = target_group_id and user_id = target_user_id and status = 'pending';
  if not found then
    raise exception 'Solicitação não encontrada ou já analisada.';
  end if;
end;
$$;

create or replace function public.update_group_member_payment(
  target_group_id uuid,
  target_user_id uuid,
  next_payment_status text,
  next_paid_through date default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.can_manage_group(target_group_id) then
    raise exception 'Somente o dono do grupo pode atualizar mensalidades.';
  end if;
  if next_payment_status not in ('paid', 'pending') then
    raise exception 'Situação de pagamento inválida.';
  end if;
  update public.group_members
  set payment_status = next_payment_status,
      paid_through = case when next_payment_status = 'paid' then next_paid_through else null end
  where group_id = target_group_id and user_id = target_user_id
    and status = 'active' and role <> 'owner' and member_type = 'monthly';
  if not found then
    raise exception 'Mensalista ativo não encontrado.';
  end if;
end;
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
  else
    delete from public.team_players where participant_id = target_participant_id;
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
  current_fixture public.game_fixtures%rowtype;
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
    if exists (select 1 from public.game_fixtures where game_id = new.game_id and status = 'live') then
      raise exception 'Encerre os confrontos em andamento antes de encerrar a pelada.';
    end if;
  elsif current_game.status <> 'live' then
    raise exception 'Registre o início da partida antes dos acontecimentos do jogo.';
  end if;

  if new.event_type not in ('match_started', 'match_ended')
    and new.fixture_id is null
    and exists (select 1 from public.game_fixtures where game_id = new.game_id) then
    raise exception 'Associe o evento a um confronto desta pelada.';
  end if;
  if new.fixture_id is not null then
    select * into current_fixture
    from public.game_fixtures
    where id = new.fixture_id and game_id = new.game_id;
    if not found or current_fixture.status <> 'live' then
      raise exception 'Selecione um confronto que esteja em andamento.';
    end if;
    if new.team_id is not null and new.team_id not in (current_fixture.home_team_id, current_fixture.away_team_id) then
      raise exception 'O time do evento não participa deste confronto.';
    end if;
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

create or replace function public.validate_game_fixture()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  current_game public.pickup_games%rowtype;
begin
  select * into current_game from public.pickup_games where id = new.game_id;
  if not found or current_game.status in ('finished', 'canceled') then
    raise exception 'A pelada não está disponível para novos confrontos.';
  end if;
  if not exists (
    select 1 from public.game_teams
    where id = new.home_team_id and game_id = new.game_id
  ) or not exists (
    select 1 from public.game_teams
    where id = new.away_team_id and game_id = new.game_id
  ) then
    raise exception 'Os dois times precisam pertencer a esta pelada.';
  end if;
  if new.home_goalkeeper_id is not null and not exists (
    select 1 from public.participants p
    join public.profiles pr on pr.id = p.user_id
    where p.game_id = new.game_id and p.user_id = new.home_goalkeeper_id
      and p.status in ('selected', 'confirmed') and pr.position = 'goalkeeper'
  ) then
    raise exception 'O goleiro do mandante precisa ser goleiro confirmado nesta pelada.';
  end if;
  if new.away_goalkeeper_id is not null and not exists (
    select 1 from public.participants p
    join public.profiles pr on pr.id = p.user_id
    where p.game_id = new.game_id and p.user_id = new.away_goalkeeper_id
      and p.status in ('selected', 'confirmed') and pr.position = 'goalkeeper'
  ) then
    raise exception 'O goleiro do visitante precisa ser goleiro confirmado nesta pelada.';
  end if;
  if new.home_goalkeeper_id is not null and new.home_goalkeeper_id = new.away_goalkeeper_id then
    raise exception 'O mesmo goleiro não pode defender os dois times no mesmo confronto.';
  end if;
  if tg_op = 'UPDATE' then
    if old.status <> new.status and not (
      (old.status = 'scheduled' and new.status = 'live' and current_game.status = 'live')
      or (old.status = 'live' and new.status = 'finished')
    ) then
      raise exception 'O confronto deve ser iniciado e encerrado na ordem correta.';
    end if;
    if old.status <> 'scheduled' and (
      new.home_team_id is distinct from old.home_team_id
      or new.away_team_id is distinct from old.away_team_id
      or new.home_goalkeeper_id is distinct from old.home_goalkeeper_id
      or new.away_goalkeeper_id is distinct from old.away_goalkeeper_id
    ) then
      raise exception 'Times e goleiros não podem ser alterados após o início do confronto.';
    end if;
    if old.status = 'scheduled' and new.status = 'live' then
      if exists (
        select 1 from public.game_fixtures
        where game_id = new.game_id and id <> new.id and status = 'live'
      ) then
        raise exception 'Encerre o confronto atual antes de iniciar outro.';
      end if;
      new.started_at = now();
    elsif old.status = 'live' and new.status = 'finished' then
      new.finished_at = now();
    end if;
  elsif new.status <> 'scheduled' then
    raise exception 'Um confronto novo deve começar agendado.';
  end if;
  return new;
end;
$$;

drop trigger if exists game_fixtures_validate on public.game_fixtures;
create trigger game_fixtures_validate before insert or update on public.game_fixtures
for each row execute function public.validate_game_fixture();

create or replace function public.clear_invalid_team_assignment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status not in ('selected', 'confirmed') then
    delete from public.team_players where participant_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists participants_clear_team_assignment on public.participants;
create trigger participants_clear_team_assignment after update of status on public.participants
for each row execute function public.clear_invalid_team_assignment();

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

create or replace view public.group_game_player_ratings
with (security_invoker = false)
as
select r.group_id, r.game_id, r.player_id,
  count(*)::integer as vote_count,
  round(avg(r.stars), 2) as average_stars,
  round(1 + ((avg(r.stars) - 1) * 98 / 9))::integer as rating
from public.game_player_ratings r
where public.can_view_group(r.group_id)
group by r.group_id, r.game_id, r.player_id;

create or replace view public.group_player_ratings
with (security_invoker = false)
as
with active_members as (
  select m.group_id, m.user_id as player_id
  from public.group_members m
  where m.status = 'active'
), vote_totals as (
  select r.group_id, r.player_id,
    count(*)::integer as vote_count,
    round(avg(r.stars), 2) as average_stars,
    round(1 + ((avg(r.stars) - 1) * 98 / 9))::integer as rating
  from public.game_player_ratings r
  group by r.group_id, r.player_id
)
select m.group_id, m.player_id,
  coalesce(v.vote_count, 0)::integer as vote_count,
  v.average_stars,
  coalesce(v.rating, 50)::integer as rating
from active_members m
left join vote_totals v on v.group_id = m.group_id and v.player_id = m.player_id
where public.can_view_group(m.group_id);

alter table public.profiles enable row level security;
alter table public.game_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.pickup_games enable row level security;
alter table public.participants enable row level security;
alter table public.game_staff enable row level security;
alter table public.game_teams enable row level security;
alter table public.game_fixtures enable row level security;
alter table public.team_players enable row level security;
alter table public.game_events enable row level security;
alter table public.game_player_ratings enable row level security;

drop policy if exists "Public and member groups are readable" on public.game_groups;
drop policy if exists "Authenticated users can create groups as owner" on public.game_groups;
drop policy if exists "Group owners can update their groups" on public.game_groups;
drop policy if exists "Group members and owners can read membership" on public.group_members;
drop policy if exists "Profiles are visible to self and shared game participants" on public.profiles;
drop policy if exists "Users can update their own profile" on public.profiles;
drop policy if exists "Public games and accessible private games can be read" on public.pickup_games;
drop policy if exists "Authenticated users can create games as themselves" on public.pickup_games;
drop policy if exists "Game managers can update games" on public.pickup_games;
drop policy if exists "Game participants are visible to game members" on public.participants;
drop policy if exists "Game staff are visible to game members" on public.game_staff;
drop policy if exists "Game managers can manage staff" on public.game_staff;
drop policy if exists "Teams are visible to game members" on public.game_teams;
drop policy if exists "Game managers can manage teams" on public.game_teams;
drop policy if exists "Fixtures are visible to game members" on public.game_fixtures;
drop policy if exists "Game managers can manage fixtures" on public.game_fixtures;
drop policy if exists "Team assignments are visible to game members" on public.team_players;
drop policy if exists "Game managers can manage team assignments" on public.team_players;
drop policy if exists "Game events are visible to game members" on public.game_events;
drop policy if exists "Game managers can record events" on public.game_events;
drop policy if exists "Only group members can read group ratings" on public.game_player_ratings;
drop policy if exists "Game participants can rate other participants after group games" on public.game_player_ratings;
drop policy if exists "Voters can change their vote while group rating is available" on public.game_player_ratings;

create policy "Public and member groups are readable"
on public.game_groups for select to anon, authenticated
using (
  visibility = 'public'
  or owner_id = (select auth.uid())
  or public.can_view_group(id)
);
create policy "Authenticated users can create groups as owner"
on public.game_groups for insert to authenticated
with check (owner_id = (select auth.uid()));
create policy "Group owners can update their groups"
on public.game_groups for update to authenticated
using (public.can_manage_group(id)) with check (public.can_manage_group(id));

create policy "Group members and owners can read membership"
on public.group_members for select to authenticated
using (
  public.can_manage_group(group_id)
  or user_id = (select auth.uid())
  or (status = 'active' and public.can_view_group(group_id))
);

create policy "Profiles are visible to self and shared game participants"
on public.profiles for select to authenticated using (public.can_view_profile(id));
create policy "Users can update their own profile"
on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Public games and accessible private games can be read"
on public.pickup_games for select to anon, authenticated
using ((visibility = 'public' and status <> 'canceled') or public.can_view_game(id));
create policy "Authenticated users can create games as themselves"
on public.pickup_games for insert to authenticated
with check (organizer_id = (select auth.uid()) and (group_id is null or public.can_manage_group(group_id)));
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

create policy "Fixtures are visible to game members"
on public.game_fixtures for select to anon, authenticated
using (public.can_view_game(game_id));
create policy "Game managers can manage fixtures"
on public.game_fixtures for all to authenticated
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

create policy "Only group members can read group ratings"
on public.game_player_ratings for select to authenticated
using (voter_id = (select auth.uid()));
create policy "Game participants can rate other participants after group games"
on public.game_player_ratings for insert to authenticated
with check (
  voter_id = (select auth.uid())
  and exists (
    select 1 from public.pickup_games g
    where g.id = game_player_ratings.game_id
      and g.group_id = game_player_ratings.group_id
      and g.status = 'finished'
  )
  and exists (
    select 1 from public.participants p
    where p.game_id = game_player_ratings.game_id
      and p.user_id = game_player_ratings.voter_id
      and p.status in ('selected', 'confirmed')
  )
  and exists (
    select 1 from public.participants p
    where p.game_id = game_player_ratings.game_id
      and p.user_id = game_player_ratings.player_id
      and p.status in ('selected', 'confirmed')
  )
);
create policy "Voters can change their vote while group rating is available"
on public.game_player_ratings for update to authenticated
using (voter_id = (select auth.uid()))
with check (
  voter_id = (select auth.uid())
  and exists (
    select 1 from public.pickup_games g
    where g.id = game_player_ratings.game_id
      and g.group_id = game_player_ratings.group_id
      and g.status = 'finished'
  )
  and exists (
    select 1 from public.participants p
    where p.game_id = game_player_ratings.game_id
      and p.user_id = game_player_ratings.voter_id
      and p.status in ('selected', 'confirmed')
  )
  and exists (
    select 1 from public.participants p
    where p.game_id = game_player_ratings.game_id
      and p.user_id = game_player_ratings.player_id
      and p.status in ('selected', 'confirmed')
  )
);

grant execute on function public.get_private_group_by_invite(text) to anon, authenticated;
grant execute on function public.request_group_membership(uuid, text) to authenticated;
grant execute on function public.review_group_membership(uuid, uuid, boolean) to authenticated;
grant execute on function public.update_group_member_payment(uuid, uuid, text, date) to authenticated;
grant execute on function public.set_group_member_type(uuid, uuid, text) to authenticated;
grant execute on function public.set_group_admin(uuid, uuid, boolean) to authenticated;
grant execute on function public.leave_group(uuid) to authenticated;
grant execute on function public.join_pickup_game(uuid, text) to authenticated;
grant execute on function public.get_private_game_by_invite(text) to anon, authenticated;
grant execute on function public.manage_game_participant(uuid, text) to authenticated;
grant execute on function public.can_manage_game(uuid) to anon, authenticated;
grant execute on function public.can_record_game_event(uuid) to anon, authenticated;
grant execute on function public.can_manage_group(uuid) to anon, authenticated;
grant execute on function public.can_view_group(uuid) to anon, authenticated;
grant execute on function public.can_view_game(uuid) to anon, authenticated;
grant execute on function public.can_view_profile(uuid) to authenticated;
grant select on public.profiles to authenticated;
grant update on public.profiles to authenticated;
grant select on public.game_groups to anon, authenticated;
grant insert, update on public.game_groups to authenticated;
grant select on public.group_members to authenticated;
grant select on public.pickup_games to anon, authenticated;
grant insert, update on public.pickup_games to authenticated;
grant select on public.participants to authenticated;
grant select on public.game_staff to authenticated;
grant insert, update, delete on public.game_staff to authenticated;
grant select on public.game_teams to anon, authenticated;
grant insert, update, delete on public.game_teams to authenticated;
grant select on public.game_fixtures to anon, authenticated;
grant insert, update on public.game_fixtures to authenticated;
grant select, insert, update, delete on public.team_players to authenticated;
grant select on public.game_events to anon, authenticated;
grant insert on public.game_events to authenticated;
grant select on public.game_scoreboard, public.player_statistics to authenticated;
grant select, insert, update on public.game_player_ratings to authenticated;
grant select on public.group_game_player_ratings, public.group_player_ratings to authenticated;

do $$
declare
  table_name text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach table_name in array array['pickup_games', 'participants', 'game_events', 'game_fixtures', 'group_members', 'game_player_ratings'] loop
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
