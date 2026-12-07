import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowLeft, CalendarDays, Check, ChevronRight, Clock3, Copy, MapPin, Plus, Search, Share2,
  Shield, Star, Users, UsersRound, X,
} from "lucide-react";
import { Link, NavLink, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { authService } from "../services/authService";
import { gameService, type CreateGameInput, type MyGame, type ParticipantWithProfile } from "../services/gameService";
import { groupService } from "../services/groupService";
import { playerPositionLabels, type GameEvent, type GameFixture, type GameTeam, type GroupGameRating, type Participant, type PickupGame, type PlayerPosition, type Profile } from "../types/database";
import { ThemeToggle } from "../theme/ThemeContext";
import { GroupDetailPage, GroupsPage } from "./GroupPages";

const navigation = [
  { to: "/app", label: "Início", icon: Shield, end: true },
  { to: "/explore", label: "Explorar", icon: Search },
  { to: "/app/my-games", label: "Minhas Peladas", icon: CalendarDays },
  { to: "/app/games/new", label: "Criar", icon: Plus },
  { to: "/app/groups", label: "Grupos", icon: UsersRound },
  { to: "/app/profile", label: "Perfil", icon: Users },
];

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "?";
}

function displayDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  }).format(new Date(value));
}

function dateInputToday() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function statusLabel(status: PickupGame["status"]) {
  const labels: Record<PickupGame["status"], string> = {
    scheduled: "Próxima", live: "Em andamento", finished: "Finalizada", canceled: "Cancelada",
  };
  return labels[status];
}

function friendlyError(error: unknown) {
  return error instanceof Error ? error.message : "Não foi possível concluir a operação.";
}

function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="page-heading platform-heading">
      <div><p className="eyebrow">JOGOFACIL</p><h1>{title}</h1>{description && <p className="heading-description">{description}</p>}</div>
      {action}
    </div>
  );
}

function StatusBadge({ children }: { children: ReactNode }) {
  return <span className="status-badge">{children}</span>;
}

function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="empty-state"><div className="empty-state-icon"><CalendarDays size={23} /></div><h2>{title}</h2><p>{description}</p>{action}</div>;
}

function ActionMessage({ error, success }: { error: string; success: string }) {
  if (error) return <p className="form-message error" role="alert">{error}</p>;
  if (success) return <p className="form-message success" role="status"><Check size={17} />{success}</p>;
  return null;
}

function GameCard({
  game, badge, status, to,
}: {
  game: PickupGame;
  badge?: string;
  status?: string;
  to?: string;
}) {
  return (
    <Link className="game-card" to={to || `/games/${game.id}`}>
      <div className="game-card-top"><StatusBadge>{status || (game.visibility === "public" ? "Pública" : "Privada")}</StatusBadge><ChevronRight size={18} /></div>
      <h2>{game.name}</h2>
      {badge && <p className="game-card-status">{badge}</p>}
      <div className="game-card-line"><CalendarDays size={16} /><span>{displayDate(game.starts_at)}</span></div>
      <div className="game-card-line"><MapPin size={16} /><span>{game.location}</span></div>
      <div className="game-card-bottom"><span>Até {game.max_players} jogadores</span><span>{game.players_per_team} por time</span></div>
    </Link>
  );
}

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="public-shell">
      <header className="public-header">
        <Link className="auth-brand" to="/"><div className="brand-mark"><span /></div><strong>JogoFacil</strong></Link>
        <div className="public-header-actions"><ThemeToggle /><Link className="secondary-button" to="/login">Entrar</Link></div>
      </header>
      <main className="public-content">{children}</main>
    </div>
  );
}

export function PublicExplorePage() {
  return <ExplorePage />;
}

export function PlatformLayout() {
  const { session } = useAuth();
  const userName = session?.user.user_metadata.name || session?.user.email?.split("@")[0] || "Jogador";
  return (
    <div className="app-shell platform-shell">
      <aside className="sidebar">
        <Link className="brand" to="/app"><div className="brand-mark"><span /></div><strong>JogoFacil</strong></Link>
        <nav>
          {navigation.map((item) => {
            const Icon = item.icon;
            return <NavLink key={item.to} to={item.to} end={item.end}><Icon size={19} /><span>{item.label}</span></NavLink>;
          })}
        </nav>
      </aside>
      <main>
        <header className="topbar">
          <Link className="mobile-brand" to="/app"><div className="brand-mark"><span /></div><strong>JogoFacil</strong></Link>
          <div className="topbar-actions"><ThemeToggle /><Link className="profile-button profile-link" to="/app/profile" aria-label="Abrir perfil">{initials(userName)}</Link></div>
        </header>
        <div className="content platform-content">
          <Routes>
            <Route index element={<DashboardPage userName={userName} />} />
            <Route path="explore" element={<ExplorePage />} />
            <Route path="my-games" element={<MyGamesPage />} />
            <Route path="games/new" element={<GameFormPage />} />
            <Route path="games/:gameId" element={<GameDetailPage />} />
            <Route path="groups" element={<GroupsPage />} />
            <Route path="groups/:groupId" element={<GroupDetailPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="*" element={<Navigate to="/app" replace />} />
          </Routes>
        </div>
      </main>
      <nav className="bottom-nav" aria-label="Navegação principal">
        {navigation.map((item) => {
          const Icon = item.icon;
          return <NavLink key={item.to} to={item.to} end={item.end}><Icon size={20} /><span>{item.label}</span></NavLink>;
        })}
      </nav>
    </div>
  );
}

function DashboardPage({ userName }: { userName: string }) {
  const [games, setGames] = useState<MyGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { session } = useAuth();

  useEffect(() => {
    if (!session) return;
    gameService.listMyGames(session.user.id)
      .then(setGames)
      .catch((cause: unknown) => setError(friendlyError(cause)))
      .finally(() => setLoading(false));
  }, [session]);

  const upcoming = games.find((game) => game.status === "scheduled" && new Date(game.starts_at).getTime() >= Date.now());
  return (
    <div className="platform-page">
      <PageHeader title={`Olá, ${userName}`} description="Organize a próxima partida ou encontre uma pelada perto de você." action={<Link className="primary-button desktop-create" to="/app/games/new"><Plus size={18} /> Criar pelada</Link>} />
      {error && <div className="inline-error" role="alert">{error}</div>}
      {loading ? <div className="loading-card">Carregando suas peladas...</div> : error ? <div className="inline-error">Não foi possível consultar suas peladas enquanto o backend não estiver disponível.</div> : upcoming ? (
        <GameCard game={upcoming} badge={upcoming.isOrganizer ? "Você organiza" : upcoming.participantStatus || "Inscrito"} />
      ) : (
        <section className="match-card empty-match-card">
          <div className="match-status"><span /> Sua próxima partida</div>
          <h2>Sem pelada agendada</h2>
          <p className="empty-match-copy">Crie um jogo ou encontre uma partida pública para participar.</p>
          <div className="hero-actions"><Link className="match-action" to="/app/games/new"><Plus size={18} /> Criar pelada</Link><Link className="match-action secondary-action" to="/explore">Explorar peladas</Link></div>
        </section>
      )}
      <section className="platform-section">
        <div className="section-heading"><h2>Atalhos</h2></div>
        <div className="quick-grid">
          <Link to="/explore"><div className="quick-icon blue"><Search size={21} /></div><span>Explorar peladas</span></Link>
          <Link to="/app/my-games"><div className="quick-icon green"><CalendarDays size={21} /></div><span>Minhas peladas</span></Link>
          <Link to="/app/games/new"><div className="quick-icon purple"><Plus size={21} /></div><span>Criar pelada</span></Link>
        </div>
      </section>
      {!loading && games.length > 0 && (
        <section className="platform-section">
          <div className="section-heading"><h2>Suas partidas</h2><Link to="/app/my-games">Ver todas</Link></div>
          <div className="game-grid">{games.slice(0, 3).map((game) => <GameCard key={game.id} game={game} badge={game.isOrganizer ? "Você organiza" : game.participantStatus || "Inscrito"} />)}</div>
        </section>
      )}
    </div>
  );
}

function ExplorePage() {
  const [games, setGames] = useState<PickupGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    gameService.listPublicGames()
      .then(setGames)
      .catch((cause: unknown) => setError(friendlyError(cause)))
      .finally(() => setLoading(false));
  }, []);

  const filtered = games.filter((game) => `${game.name} ${game.location}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="platform-page">
      <PageHeader title="Explorar peladas" description="Partidas públicas com inscrições abertas." />
      <div className="search-box"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por nome ou local" /></div>
      {error && <div className="inline-error" role="alert">{error}</div>}
      {loading ? <div className="loading-card">Buscando partidas públicas...</div> : error ? null : filtered.length ? (
        <div className="game-grid">{filtered.map((game) => <GameCard key={game.id} game={game} />)}</div>
      ) : (
        <EmptyState title={query ? "Nenhuma partida encontrada" : "Ainda não há peladas públicas"} description={query ? "Tente outro nome ou local." : "Quando organizadores publicarem uma pelada, ela aparecerá aqui."} />
      )}
    </div>
  );
}

function MyGamesPage() {
  const { session } = useAuth();
  const [games, setGames] = useState<MyGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | "upcoming" | "live" | "finished">("all");

  useEffect(() => {
    if (!session) return;
    gameService.listMyGames(session.user.id)
      .then(setGames)
      .catch((cause: unknown) => setError(friendlyError(cause)))
      .finally(() => setLoading(false));
  }, [session]);

  const filtered = useMemo(() => games.filter((game) => {
    if (filter === "live" || filter === "finished") return game.status === filter;
    if (filter === "upcoming") return game.status === "scheduled" && new Date(game.starts_at).getTime() >= Date.now();
    return true;
  }), [filter, games]);

  return (
    <div className="platform-page">
      <PageHeader title="Minhas Peladas" description="Jogos que você organiza ou dos quais participa." action={<Link className="primary-button desktop-create" to="/app/games/new"><Plus size={18} /> Criar pelada</Link>} />
      <div className="filter-tabs">
        {([["all", "Todas"], ["upcoming", "Próximas"], ["live", "Em andamento"], ["finished", "Finalizadas"]] as const).map(([id, label]) =>
          <button key={id} className={filter === id ? "active" : ""} onClick={() => setFilter(id)}>{label}</button>,
        )}
      </div>
      {error && <div className="inline-error" role="alert">{error}</div>}
      {loading ? <div className="loading-card">Carregando suas peladas...</div> : error ? null : filtered.length ? (
        <div className="game-grid">{filtered.map((game) => <GameCard key={game.id} game={game} status={statusLabel(game.status)} badge={game.isOrganizer ? "Você organiza" : game.participantStatus || "Inscrito"} />)}</div>
      ) : (
        <EmptyState title={filter === "all" ? "Você ainda não está em nenhuma pelada" : "Nenhuma partida nesta categoria"} description="Explore partidas públicas ou crie uma nova pelada." action={<Link className="primary-button" to="/explore">Explorar peladas</Link>} />
      )}
    </div>
  );
}

function GameFormPage({ game, onSaved }: { game?: PickupGame; onSaved?: (updated: PickupGame) => void } = {}) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { session } = useAuth();
  const groupId = game?.group_id || searchParams.get("group") || null;
  const [name, setName] = useState(game?.name || "");
  const [date, setDate] = useState(game ? game.starts_at.slice(0, 10) : "");
  const [time, setTime] = useState(game ? game.starts_at.slice(11, 16) : "");
  const [location, setLocation] = useState(game?.location || "");
  const [description, setDescription] = useState(game?.description || "");
  const [maxPlayers, setMaxPlayers] = useState(String(game?.max_players || 12));
  const [playersPerTeam, setPlayersPerTeam] = useState(String(game?.players_per_team || 6));
  const [visibility, setVisibility] = useState<PickupGame["visibility"]>(game?.visibility || "public");
  const [joinPolicy, setJoinPolicy] = useState<PickupGame["join_policy"]>(game?.join_policy || (groupId ? "approval" : "automatic"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const start = new Date(`${date}T${time}`);
      if ((!game || game.status === "scheduled") && start.getTime() <= Date.now()) {
        throw new Error("Escolha uma data e horário futuros.");
      }
      const input: CreateGameInput = {
        name: name.trim(),
        starts_at: start.toISOString(),
        location: location.trim(),
        description: description.trim() || null,
        max_players: Number(maxPlayers),
        players_per_team: Number(playersPerTeam),
        visibility,
        join_policy: joinPolicy,
        group_id: groupId,
      };
      if (game) {
        const updated = await gameService.updateGame(game.id, input);
        onSaved?.(updated);
        setSuccess("Alterações salvas.");
      } else {
        if (!session) throw new Error("Sua sessão expirou. Entre novamente para criar uma pelada.");
        const created = await gameService.createGame(input, session.user.id);
        navigate(`/app/games/${created.id}`);
      }
    } catch (cause) {
      setError(friendlyError(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="platform-page narrow-page">
      <div className="subpage-header"><button className="back-button" onClick={() => navigate(-1)}><ArrowLeft size={20} /></button><h1>{game ? "Editar pelada" : "Criar pelada"}</h1></div>
      <form className="platform-form" onSubmit={submit}>
        {groupId && <div className="group-form-note"><UsersRound size={17} /> Esta pelada ficará vinculada ao grupo selecionado.</div>}
        <label>Nome da pelada<input required minLength={2} maxLength={90} value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Futebol de quinta" /></label>
        <div className="form-grid">
          <label>Data<input required type="date" min={!game || game.status === "scheduled" ? dateInputToday() : undefined} value={date} onChange={(event) => setDate(event.target.value)} /></label>
          <label>Horário<input required type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label>
        </div>
        <label>Local<input required minLength={2} maxLength={200} value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Quadra ou endereço" /></label>
        <label>Descrição <span className="optional-label">opcional</span><textarea rows={3} maxLength={1000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Detalhes para os participantes" /></label>
        <div className="form-grid">
          <label>Máximo de jogadores<input required type="number" min="2" max="100" value={maxPlayers} onChange={(event) => setMaxPlayers(event.target.value)} /></label>
          <label>Jogadores por time<input required type="number" min="1" max="30" value={playersPerTeam} onChange={(event) => setPlayersPerTeam(event.target.value)} /></label>
        </div>
        <p className="muted-text">Goleiros contam no limite total e nas vagas de cada time. Você pode escalá-los por confronto quando houver vários times.</p>
        <div className="form-grid">
          <label>Acesso<select value={visibility} onChange={(event) => setVisibility(event.target.value as PickupGame["visibility"])}><option value="public">Pública</option><option value="private">Privada — somente por convite</option></select></label>
          <label>Entrada<select value={joinPolicy} onChange={(event) => setJoinPolicy(event.target.value as PickupGame["join_policy"])}><option value="automatic">Confirmar automaticamente</option><option value="approval">Solicitar aprovação</option></select></label>
        </div>
        {error && <p className="form-message error" role="alert">{error}</p>}
        {success && <p className="form-message success" role="status"><Check size={17} />{success}</p>}
        <button className="primary-button full-button" type="submit" disabled={busy}>{busy ? "Salvando..." : game ? "Salvar alterações" : "Criar pelada"}</button>
      </form>
    </div>
  );
}

export function GameDetailPage() {
  const { gameId = "" } = useParams();
  const { session } = useAuth();
  const navigate = useNavigate();
  const [game, setGame] = useState<PickupGame | null>(null);
  const [participants, setParticipants] = useState<ParticipantWithProfile[]>([]);
  const [eventProfiles, setEventProfiles] = useState<Profile[]>([]);
  const [permissions, setPermissions] = useState({ canManage: false, canRecordEvents: false });
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [gameRatings, setGameRatings] = useState<GroupGameRating[]>([]);
  const [myVotes, setMyVotes] = useState(new Map<string, number>());
  const [canViewGroupRatings, setCanViewGroupRatings] = useState(false);
  const [teams, setTeams] = useState<GameTeam[]>([]);
  const [fixtures, setFixtures] = useState<GameFixture[]>([]);
  const [assignments, setAssignments] = useState<{ team_id: string; participant_id: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editing, setEditing] = useState(false);
  const [busyParticipant, setBusyParticipant] = useState("");
  const [eventType, setEventType] = useState<GameEvent["event_type"]>("goal");
  const [eventPlayer, setEventPlayer] = useState("");
  const [assistPlayer, setAssistPlayer] = useState("");
  const [eventTeam, setEventTeam] = useState("");
  const [minute, setMinute] = useState("");
  const [teamName, setTeamName] = useState("");
  const [teamColor, setTeamColor] = useState("#2367df");
  const [fixtureHomeTeamId, setFixtureHomeTeamId] = useState("");
  const [fixtureAwayTeamId, setFixtureAwayTeamId] = useState("");
  const [activeFixtureId, setActiveFixtureId] = useState("");
  const [inviteCopied, setInviteCopied] = useState(false);
  const [ratingBusy, setRatingBusy] = useState("");
  const [matchNow, setMatchNow] = useState(Date.now());
  const inviteCode = new URLSearchParams(window.location.search).get("invite") || undefined;
  const isOrganizer = Boolean(game && session && game.organizer_id === session.user.id);
  const canManage = isOrganizer || permissions.canManage;
  const canRecordEvents = canManage || permissions.canRecordEvents;
  const myParticipation = participants.find((participant) => participant.user_id === session?.user.id);
  const activeParticipants = participants.filter((participant) => ["confirmed", "selected"].includes(participant.status));
  const canJoin = Boolean(game && !canManage && !myParticipation && game.status === "scheduled");

  async function refresh(showLoading = false) {
    if (showLoading) setLoading(true);
    else setRefreshing(true);
    setError("");
    try {
      const loadedGame = await gameService.getGame(gameId);
      setGame(loadedGame);
      const [loadedParticipants, loadedEvents, loadedTeams, loadedAssignments, loadedFixtures, loadedPermissions] = await Promise.all([
        session ? gameService.listParticipants(gameId) : Promise.resolve([]),
        gameService.listEvents(gameId),
        gameService.listTeams(gameId),
        session ? gameService.listTeamAssignments(gameId) : Promise.resolve([]),
        gameService.listFixtures(gameId),
        session ? gameService.getPermissions(gameId) : Promise.resolve({ canManage: false, canRecordEvents: false }),
      ]);
      const [loadedGameRatings, loadedVotes, memberships] = loadedGame.status === "finished" && loadedGame.group_id && session
        ? await Promise.all([
            groupService.listGameRatings(gameId),
            groupService.listMyVotes(gameId, session.user.id),
            groupService.listMyMemberships(session.user.id),
          ])
        : [[], [], []];
      const relatedProfiles = session
        ? await authService.listProfiles([
            ...loadedParticipants.map((participant) => participant.user_id),
            ...loadedEvents.flatMap((event) => [event.created_by, event.player_id, event.assisted_by].filter((id): id is string => Boolean(id))),
          ])
        : [];
      setParticipants(loadedParticipants);
      setPermissions(loadedPermissions);
      setEventProfiles(relatedProfiles);
      setEvents(loadedEvents);
      setGameRatings(loadedGameRatings);
      setMyVotes(new Map(loadedVotes.map((vote) => [vote.player_id, vote.stars])));
      setCanViewGroupRatings(Boolean(loadedGame.group_id && memberships.some((member) => member.group_id === loadedGame.group_id && member.status === "active")));
      setTeams(loadedTeams);
      setFixtures(loadedFixtures);
      setActiveFixtureId((current) => loadedFixtures.some((fixture) => fixture.id === current && fixture.status === "live")
        ? current
        : loadedFixtures.find((fixture) => fixture.status === "live")?.id || "");
      setAssignments(loadedAssignments);
    } catch (cause) {
      setError(friendlyError(cause));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    void refresh(true);
  }, [gameId, session]);

  useEffect(() => {
    if (!session && game?.visibility !== "public") return;
    return gameService.subscribeToGameUpdates(gameId, () => { void refresh(); });
  }, [gameId, session, game?.visibility]);

  useEffect(() => {
    if (game?.status !== "live") return;
    const timer = window.setInterval(() => setMatchNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [game?.status]);

  async function join() {
    if (!session) {
      const next = encodeURIComponent(`${window.location.pathname}${window.location.search}`);
      navigate(`/login?next=${next}`);
      return;
    }
    setError("");
    setSuccess("");
    try {
      const status = await gameService.joinGame(gameId, inviteCode);
      setSuccess(status === "confirmed" ? "Inscrição confirmada." : status === "requested" ? "Solicitação enviada ao organizador." : "Você entrou na lista de espera.");
      await refresh();
    } catch (cause) {
      setError(friendlyError(cause));
    }
  }

  async function updateParticipant(participantId: string, status: Participant["status"]) {
    setBusyParticipant(participantId);
    setError("");
    try {
      await gameService.updateParticipantStatus(participantId, status);
      await refresh();
    } catch (cause) {
      setError(friendlyError(cause));
    } finally {
      setBusyParticipant("");
    }
  }

  async function cancelGame() {
    if (!game || !window.confirm(`Cancelar "${game.name}"? Os participantes não poderão mais se inscrever.`)) return;
    try {
      await gameService.cancelGame(game.id);
      navigate("/app/my-games");
    } catch (cause) {
      setError(friendlyError(cause));
    }
  }

  async function copyInvite() {
    if (!game) return;
    const url = `${window.location.origin}/invite/${game.invite_token}`;
    try {
      await navigator.clipboard.writeText(url);
      setInviteCopied(true);
      setTimeout(() => setInviteCopied(false), 2500);
    } catch (cause) {
      setError(`Não foi possível copiar o convite: ${friendlyError(cause)}`);
    }
  }

  async function addTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!game) return;
    try {
      await gameService.createTeam(game.id, teamName.trim(), teamColor);
      setTeamName("");
      await refresh();
    } catch (cause) {
      setError(friendlyError(cause));
    }
  }

  async function addFixture(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!game) return;
    if (!fixtureHomeTeamId || !fixtureAwayTeamId || fixtureHomeTeamId === fixtureAwayTeamId) {
      setError("Escolha dois times diferentes para o confronto.");
      return;
    }
    setError("");
    try {
      await gameService.createFixture(game.id, fixtureHomeTeamId, fixtureAwayTeamId);
      setSuccess("Confronto criado. Agora escolha os goleiros de cada lado.");
      await refresh();
    } catch (cause) {
      setError(friendlyError(cause));
    }
  }

  async function setFixtureGoalkeeper(fixture: GameFixture, side: "home" | "away", userId: string) {
    try {
      await gameService.updateFixtureGoalkeepers(
        fixture.id,
        side === "home" ? userId || null : fixture.home_goalkeeper_id,
        side === "away" ? userId || null : fixture.away_goalkeeper_id,
      );
      await refresh();
    } catch (cause) {
      setError(friendlyError(cause));
    }
  }

  async function updateFixtureStatus(fixture: GameFixture, status: GameFixture["status"]) {
    setError("");
    try {
      await gameService.updateFixtureStatus(fixture.id, status);
      await refresh();
    } catch (cause) {
      setError(friendlyError(cause));
    }
  }

  function prepareGoalEvent(fixtureId: string | null, teamId: string) {
    setActiveFixtureId(fixtureId || "");
    setEventType("goal");
    setEventPlayer("");
    setAssistPlayer("");
    setEventTeam(teamId);
    document.getElementById("game-events")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function balanceTeams() {
    if (!game) return;
    setError("");
    setSuccess("");
    try {
      let balancingTeams = teams;
      if (balancingTeams.length === 0) {
        const colors = ["#2367df", "#e95454"];
        const teamCount = Math.max(2, Math.ceil(activeParticipants.length / game.players_per_team));
        balancingTeams = await Promise.all(Array.from({ length: teamCount }, (_, index) =>
          gameService.createTeam(game.id, `Time ${index + 1}`, colors[index % colors.length]),
        ));
      } else if (balancingTeams.length === 1) {
        let teamNumber = 2;
        while (balancingTeams.some((team) => team.name === `Time ${teamNumber}`)) teamNumber += 1;
        const nextName = `Time ${teamNumber}`;
        const secondTeam = await gameService.createTeam(game.id, nextName, "#e95454");
        balancingTeams = [...balancingTeams, secondTeam];
      }

      const capacity = balancingTeams.length * game.players_per_team;
      if (activeParticipants.length > capacity) {
        throw new Error(`Há ${activeParticipants.length} jogadores confirmados para ${capacity} vagas. Adicione outro time ou aumente os jogadores por time.`);
      }

      const historicalRatings = game.group_id ? await groupService.listGroupRatings(game.group_id) : [];
      const ratingByPlayer = new Map(historicalRatings.map((rating) => [rating.player_id, rating.rating]));
      const knownRatings = historicalRatings.map((rating) => rating.rating);
      const neutralRating = knownRatings.length ? knownRatings.reduce((sum, rating) => sum + rating, 0) / knownRatings.length : 50;
      const positionRank: Record<PlayerPosition, number> = { goalkeeper: 0, defender: 1, midfielder: 2, forward: 3 };
      const players = [...activeParticipants].sort((a, b) =>
        positionRank[a.profile?.position || "midfielder"] - positionRank[b.profile?.position || "midfielder"]
        || (ratingByPlayer.get(b.user_id) ?? neutralRating) - (ratingByPlayer.get(a.user_id) ?? neutralRating)
        || a.user_id.localeCompare(b.user_id),
      );
      const totals = new Map(balancingTeams.map((team) => [team.id, { count: 0, rating: 0, positions: new Map<PlayerPosition, number>() }]));
      for (const player of players) {
        const position = player.profile?.position || "midfielder";
        const availableTeams = balancingTeams
          .filter((team) => (totals.get(team.id)?.count || 0) < game.players_per_team)
          .sort((a, b) => {
            const first = totals.get(a.id)!;
            const second = totals.get(b.id)!;
            return (first.positions.get(position) || 0) - (second.positions.get(position) || 0)
              || first.rating - second.rating
              || first.count - second.count;
          });
        const team = availableTeams[0];
        if (!team) break;
        await gameService.assignParticipant(team.id, player.id);
        const total = totals.get(team.id)!;
        total.count += 1;
        total.rating += ratingByPlayer.get(player.user_id) ?? neutralRating;
        total.positions.set(position, (total.positions.get(position) || 0) + 1);
      }
      await refresh();
      setSuccess("Times distribuídos pelo rating anterior; você ainda pode ajustar manualmente.");
    } catch (cause) {
      setError(friendlyError(cause));
    }
  }

  async function assignPlayer(participantId: string, teamId: string) {
    try {
      if (teamId) await gameService.assignParticipant(teamId, participantId);
      else await gameService.unassignParticipant(participantId);
      await refresh();
    } catch (cause) {
      setError(friendlyError(cause));
    }
  }

  async function recordMatchControl(eventType: "match_started" | "match_ended") {
    if (!game || !session) return;
    setError("");
    setSuccess("");
    try {
      await gameService.recordEvent({
        game_id: game.id,
        fixture_id: null,
        team_id: null,
        event_type: eventType,
        player_id: null,
        assisted_by: null,
        minute: null,
        notes: null,
        created_by: session.user.id,
      });
      setSuccess(eventType === "match_started" ? "Partida iniciada. O cronômetro está valendo." : "Partida encerrada.");
      await refresh();
    } catch (cause) {
      setError(friendlyError(cause));
    }
  }

  async function toggleDailySignup() {
    if (!game || !game.group_id) return;
    setError("");
    try {
      await gameService.setDailySignupOpen(game.id, !game.daily_signup_open);
      setGame({ ...game, daily_signup_open: !game.daily_signup_open });
      setSuccess(game.daily_signup_open ? "As vagas para diaristas foram fechadas." : "As vagas restantes foram liberadas para diaristas.");
    } catch (cause) {
      setError(friendlyError(cause));
    }
  }

  async function castRating(playerId: string, stars: number) {
    if (!game?.group_id || !session) return;
    setRatingBusy(playerId);
    setError("");
    setSuccess("");
    try {
      await groupService.castVote(game.group_id, game.id, session.user.id, playerId, stars);
      await refresh();
      setSuccess("Voto registrado. O rating fica visível apenas para o grupo.");
    } catch (cause) {
      setError(friendlyError(cause));
    } finally {
      setRatingBusy("");
    }
  }

  async function recordEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!game || !session) return;
    setError("");
    setSuccess("");
    try {
      const needsPlayer = ["goal", "own_goal", "great_save", "penalty_saved", "yellow_card", "red_card"].includes(eventType);
      if (needsPlayer && !eventPlayer) throw new Error("Selecione o jogador envolvido.");
      if (["goal", "own_goal"].includes(eventType) && !eventTeam) throw new Error("Selecione o time que marcou o gol.");
      const scoringEvent = ["goal", "own_goal"].includes(eventType);
      if (fixtures.length > 0 && !activeFixtureId) {
        throw new Error("Selecione um confronto que esteja em andamento.");
      }
      await gameService.recordEvent({
        game_id: game.id,
        fixture_id: activeFixtureId || null,
        team_id: scoringEvent ? eventTeam || null : null,
        event_type: eventType,
        player_id: needsPlayer ? eventPlayer : null,
        assisted_by: eventType === "goal" ? assistPlayer || null : null,
        minute: minute ? Number(minute) : null,
        notes: null,
        created_by: session.user.id,
      });
      setEventPlayer("");
      setAssistPlayer("");
      setEventTeam("");
      setMinute("");
      setSuccess("Evento registrado.");
      await refresh();
    } catch (cause) {
      setError(friendlyError(cause));
    }
  }

  if (loading) return <div className="loading-card">Carregando detalhes da pelada...</div>;
  if (!game) return <div className="platform-page"><div className="inline-error" role="alert">{error || "Pelada não encontrada ou sem permissão para visualizar."}</div><Link className="back-link" to="/app/my-games"><ArrowLeft size={17} /> Minhas Peladas</Link></div>;

  const scoreByTeam = new Map<string, number>();
  for (const event of events) {
    if (event.team_id && ["goal", "own_goal"].includes(event.event_type)) scoreByTeam.set(event.team_id, (scoreByTeam.get(event.team_id) || 0) + 1);
  }
  const profileName = new Map([
    ...participants.map((participant) => [participant.user_id, participant.profile?.name || participant.profile?.nickname || "Jogador"] as const),
    ...eventProfiles.map((profile) => [profile.id, profile.name || profile.nickname || "Jogador"] as const),
  ]);
  const activeParticipantIds = new Set(activeParticipants.map((participant) => participant.id));
  const eventLabels: Record<GameEvent["event_type"], string> = {
    goal: "Gol", own_goal: "Gol contra", great_save: "Defesa difícil", penalty_saved: "Pênalti defendido",
    yellow_card: "Cartão amarelo", red_card: "Cartão vermelho", match_started: "Início da partida", match_ended: "Fim da partida",
  };
  const matchStartedAt = events.find((event) => event.event_type === "match_started")?.created_at;
  const elapsedSeconds = matchStartedAt && game.status === "live"
    ? Math.max(0, Math.floor((matchNow - new Date(matchStartedAt).getTime()) / 1000))
    : 0;
  const elapsedLabel = `${String(Math.floor(elapsedSeconds / 60)).padStart(2, "0")}:${String(elapsedSeconds % 60).padStart(2, "0")}`;
  const activeFixture = fixtures.find((fixture) => fixture.id === activeFixtureId && fixture.status === "live");
  const eventTeams = activeFixture
    ? teams.filter((team) => team.id === activeFixture.home_team_id || team.id === activeFixture.away_team_id)
    : teams;

  if (editing && canManage) return <GameFormPage game={game} onSaved={(updated) => { setGame(updated); setEditing(false); }} />;

  return (
    <div className="platform-page">
      <div className="subpage-header"><button className="back-button" onClick={() => navigate(-1)}><ArrowLeft size={20} /></button><h1>{game.name}</h1><StatusBadge>{game.status === "scheduled" ? "Agendada" : game.status === "live" ? "Em andamento" : game.status === "finished" ? "Finalizada" : "Cancelada"}</StatusBadge></div>
      {error && <div className="inline-error" role="alert">{error}</div>}
      {success && <p className="form-message success" role="status"><Check size={17} />{success}</p>}
      <section className="detail-hero">
        <div className="detail-meta"><span><CalendarDays size={17} />{displayDate(game.starts_at)}</span><span><MapPin size={17} />{game.location}</span></div>
        {game.description && <p>{game.description}</p>}
        <div className="detail-flags"><StatusBadge>{game.visibility === "public" ? "Pública" : "Privada"}</StatusBadge><StatusBadge>{session ? `${participants.filter((participant) => ["confirmed", "selected"].includes(participant.status)).length}/${game.max_players} jogadores` : `Até ${game.max_players} jogadores`}</StatusBadge></div>
        {game.visibility === "private" && canManage && <div className="invite-actions"><button className="secondary-button" onClick={copyInvite}><Copy size={17} />{inviteCopied ? "Link copiado" : "Copiar convite"}</button><a className="secondary-button" href={`https://wa.me/?text=${encodeURIComponent(`Convite para ${game.name}: ${window.location.origin}/invite/${game.invite_token}`)}`} target="_blank" rel="noreferrer"><Share2 size={17} />WhatsApp</a></div>}
        {game.group_id && canManage && game.status === "scheduled" && (
          <button className="secondary-button daily-signup-toggle" onClick={toggleDailySignup}>
            {game.daily_signup_open ? "Fechar vagas para diaristas" : "Liberar vagas restantes para diaristas"}
          </button>
        )}
        {canManage && <div className="manager-actions"><button className="secondary-button" onClick={() => setEditing(true)}>Editar pelada</button>{game.status !== "canceled" && <button className="danger-button" onClick={cancelGame}>Cancelar pelada</button>}</div>}
        {canJoin && <button className="primary-button full-button" onClick={join}>{session ? "Participar desta pelada" : "Entrar para participar"}</button>}
        {myParticipation && <p className="membership-note">Sua inscrição: <strong>{myParticipation.status}</strong></p>}
      </section>

      {(game.status === "scheduled" || game.status === "live") && (
        <section className={`match-control-panel ${game.status === "live" ? "is-live" : ""}`}>
          <div><p className="eyebrow">{game.status === "live" ? "PARTIDA EM ANDAMENTO" : "PRÉ-JOGO"}</p><strong>{game.status === "live" ? elapsedLabel : "Times e participantes"}</strong><span>{game.status === "live" ? "Tempo desde o apito inicial" : "Confirme os jogadores e organize os times antes de começar."}</span></div>
          {canRecordEvents && game.status === "scheduled" && <button className="primary-button" onClick={() => recordMatchControl("match_started")}>Iniciar partida</button>}
          {canRecordEvents && game.status === "live" && <button className="danger-button" onClick={() => recordMatchControl("match_ended")}>Encerrar partida</button>}
        </section>
      )}

      <section className="platform-section">
        <div className="section-heading"><h2>Placar</h2>{refreshing && <span className="muted-text">Atualizando...</span>}</div>
        {teams.length ? <div className="scoreboard">{teams.map((team) => <div key={team.id} className="score-team"><span className="team-dot" style={{ backgroundColor: team.color }} /><strong>{team.name}</strong>{canRecordEvents && game.status === "live" && fixtures.length === 0 ? <button className="score-quick-add" type="button" onClick={() => prepareGoalEvent(null, team.id)} aria-label={`Registrar gol para ${team.name}`}>{scoreByTeam.get(team.id) || 0} +</button> : <b>{scoreByTeam.get(team.id) || 0}</b>}</div>)}</div> : <p className="muted-text">O organizador ainda não montou os times.</p>}
      </section>

      <section className="platform-section">
        <div className="section-heading"><h2>Participantes <span>{activeParticipants.length}/{game.max_players}</span></h2></div>
        {!participants.length ? <p className="muted-text">{session ? "Ainda não há inscrições." : "Entre para ver os participantes e solicitar sua vaga."}</p> : (
          <div className="player-list">{participants.map((participant) => (
            <div className="player-row" key={participant.id}>
              <div className="avatar">{initials(participant.profile?.name || participant.profile?.nickname || "Jogador")}</div>
              <div className="player-info"><strong>{participant.profile?.name || participant.profile?.nickname || "Jogador"}</strong><span>{participant.status}{game.group_id ? ` · ${participant.attendance_type === "monthly" ? "Mensalista" : "Diarista"}` : ""}</span></div>
              {canManage && ["requested", "waitlisted"].includes(participant.status) && (
                <div className="participant-actions">
                  <button disabled={busyParticipant === participant.id} aria-label="Aprovar solicitação" onClick={() => updateParticipant(participant.id, "confirmed")}><Check size={16} /></button>
                  <button disabled={busyParticipant === participant.id} aria-label="Recusar solicitação" onClick={() => updateParticipant(participant.id, "rejected")}><X size={16} /></button>
                </div>
              )}
              {canManage && ["confirmed", "selected"].includes(participant.status) && (
                <button className="text-button" onClick={() => updateParticipant(participant.id, "cancelled")}>Remover</button>
              )}
            </div>
          ))}</div>
        )}
      </section>

      {canManage && (
        <section className="platform-section">
          <div className="section-heading"><div><h2>Montar times</h2><p className="heading-description">Equilibre pelo rating anterior ou ajuste jogador por jogador.</p></div><button className="secondary-button balance-button" onClick={balanceTeams}>Equilibrar times</button></div>
          <form className="inline-form" onSubmit={addTeam}><input required value={teamName} onChange={(event) => setTeamName(event.target.value)} placeholder="Nome do time" /><input aria-label="Cor do time" type="color" value={teamColor} onChange={(event) => setTeamColor(event.target.value)} /><button className="primary-button" type="submit"><Plus size={17} />Adicionar time</button></form>
          {teams.length > 0 && <div className="team-columns">{teams.map((team) => {
            const assignedCount = assignments.filter((assignment) => assignment.team_id === team.id && activeParticipantIds.has(assignment.participant_id)).length;
            return <div className="team-column" key={team.id}><div className="team-column-title"><span className="team-dot" style={{ backgroundColor: team.color }} /><strong>{team.name}</strong><span>{assignedCount}/{game.players_per_team}</span></div></div>;
          })}</div>}
          {teams.length > 0 && <div className="team-roster-list">{activeParticipants.map((participant) => (
            <label className="team-roster-row" key={participant.id}>
              <span>{participant.profile?.name || participant.profile?.nickname || "Jogador"} · {playerPositionLabels[participant.profile?.position || "midfielder"]}</span>
              <span className="team-roster-select"><span>Time</span><select aria-label={`Time de ${participant.profile?.name || "jogador"}`} value={assignments.find((assignment) => assignment.participant_id === participant.id)?.team_id || ""} onChange={(event) => assignPlayer(participant.id, event.target.value)}>
                <option value="">Sem time</option>{teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
              </select></span>
            </label>
          ))}</div>}
          {teams.length >= 2 && (
            <section className="fixtures-section">
              <div className="section-heading"><div><h3>Confrontos e goleiros</h3><p className="heading-description">Cada confronto tem placar, cronômetro e goleiros próprios.</p></div></div>
              {canManage && game.status !== "finished" && <form className="inline-form fixture-create-form" onSubmit={addFixture}>
                <select required aria-label="Time da casa" value={fixtureHomeTeamId} onChange={(event) => setFixtureHomeTeamId(event.target.value)}>
                  <option value="">Time da casa</option>{teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
                </select>
                <select required aria-label="Time visitante" value={fixtureAwayTeamId} onChange={(event) => setFixtureAwayTeamId(event.target.value)}>
                  <option value="">Time visitante</option>{teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
                </select>
                <button className="primary-button" type="submit"><Plus size={17} />Adicionar confronto</button>
              </form>}
              {fixtures.length ? <div className="fixture-list">{fixtures.map((fixture) => {
                const home = teams.find((team) => team.id === fixture.home_team_id);
                const away = teams.find((team) => team.id === fixture.away_team_id);
                const fixtureEvents = events.filter((event) => event.fixture_id === fixture.id && ["goal", "own_goal"].includes(event.event_type));
                const anotherFixtureLive = fixtures.some((other) => other.id !== fixture.id && other.status === "live");
                const homeScore = fixtureEvents.filter((event) => event.team_id === fixture.home_team_id).length;
                const awayScore = fixtureEvents.filter((event) => event.team_id === fixture.away_team_id).length;
                const fixtureElapsed = fixture.status === "live" && fixture.started_at
                  ? Math.max(0, Math.floor((matchNow - new Date(fixture.started_at).getTime()) / 1000))
                  : 0;
                const fixtureClock = `${String(Math.floor(fixtureElapsed / 60)).padStart(2, "0")}:${String(fixtureElapsed % 60).padStart(2, "0")}`;
                const keepers = activeParticipants.filter((participant) => participant.profile?.position === "goalkeeper");
                return <div className={`fixture-card ${fixture.status === "live" ? "is-live" : ""}`} key={fixture.id}>
                  <div className="fixture-scoreline">
                    <button className="fixture-team-score" type="button" disabled={!canRecordEvents || fixture.status !== "live"} onClick={() => prepareGoalEvent(fixture.id, fixture.home_team_id)} aria-label={`Registrar gol para ${home?.name || "time da casa"}`}><span>{home?.name || "Time"}</span><strong>{homeScore}</strong></button>
                    <span className="fixture-score-separator">–</span>
                    <button className="fixture-team-score" type="button" disabled={!canRecordEvents || fixture.status !== "live"} onClick={() => prepareGoalEvent(fixture.id, fixture.away_team_id)} aria-label={`Registrar gol para ${away?.name || "time visitante"}`}><span>{away?.name || "Time"}</span><strong>{awayScore}</strong></button>
                  </div>
                  <span className="fixture-status">{fixture.status === "live" ? `AO VIVO · ${fixtureClock}` : fixture.status === "finished" ? "FINALIZADO" : "AGENDADO"}</span>
                  <div className="fixture-keepers">
                    <label>Goleiro · {home?.name || "Mandante"}<select disabled={!canManage || fixture.status !== "scheduled"} value={fixture.home_goalkeeper_id || ""} onChange={(event) => void setFixtureGoalkeeper(fixture, "home", event.target.value)}>
                      <option value="">Sem goleiro definido</option>{keepers.map((player) => <option key={player.user_id} value={player.user_id}>{player.profile?.name || player.profile?.nickname || "Goleiro"}</option>)}
                    </select></label>
                    <label>Goleiro · {away?.name || "Visitante"}<select disabled={!canManage || fixture.status !== "scheduled"} value={fixture.away_goalkeeper_id || ""} onChange={(event) => void setFixtureGoalkeeper(fixture, "away", event.target.value)}>
                      <option value="">Sem goleiro definido</option>{keepers.map((player) => <option key={player.user_id} value={player.user_id}>{player.profile?.name || player.profile?.nickname || "Goleiro"}</option>)}
                    </select></label>
                  </div>
                  {canManage && fixture.status === "scheduled" && <button className="primary-button" disabled={game.status !== "live" || anotherFixtureLive} onClick={() => void updateFixtureStatus(fixture, "live")}>{anotherFixtureLive ? "Encerre o confronto atual primeiro" : "Iniciar confronto"}</button>}
                  {canManage && fixture.status === "live" && <button className="danger-button" onClick={() => void updateFixtureStatus(fixture, "finished")}>Encerrar confronto</button>}
                </div>;
              })}</div> : <p className="muted-text">Adicione confrontos entre os times e escolha os goleiros de cada partida. Os mesmos goleiros podem ser escalados em confrontos diferentes.</p>}
              {teams.length >= 2 && activeParticipants.filter((participant) => participant.profile?.position === "goalkeeper").length === 0 && <p className="muted-text">Ainda não há goleiros confirmados com essa posição no perfil.</p>}
            </section>
          )}
        </section>
      )}

      <section className="platform-section" id="game-events">
        <div className="section-heading"><h2>Acontecimentos</h2><span className="muted-text">Atualizado ao registrar</span></div>
        {canRecordEvents && game.status === "live" && (
          <>
            {fixtures.length > 0 && <label className="fixture-picker">Confronto em andamento<select value={activeFixture?.id || ""} onChange={(event) => { setActiveFixtureId(event.target.value); setEventTeam(""); }}>
              <option value="">Selecione um confronto</option>{fixtures.filter((fixture) => fixture.status === "live").map((fixture) => (
                <option key={fixture.id} value={fixture.id}>{teams.find((team) => team.id === fixture.home_team_id)?.name} x {teams.find((team) => team.id === fixture.away_team_id)?.name}</option>
              ))}
            </select></label>}
            {(fixtures.length === 0 || activeFixture) ? <form className="event-form" onSubmit={recordEvent}>
            <label>Evento<select value={eventType} onChange={(event) => setEventType(event.target.value as GameEvent["event_type"])}>
              <option value="goal">Gol</option><option value="own_goal">Gol contra</option><option value="great_save">Defesa difícil</option><option value="penalty_saved">Pênalti defendido</option><option value="yellow_card">Cartão amarelo</option><option value="red_card">Cartão vermelho</option>
            </select></label>
            {["goal", "own_goal", "great_save", "penalty_saved", "yellow_card", "red_card"].includes(eventType) && (
              <div className="event-player-field">
                <span>{eventType === "own_goal" ? "Toque no jogador que fez o gol contra" : "Toque no jogador envolvido"}</span>
                <div className="event-player-picker" role="group" aria-label="Jogador envolvido">
                  {activeParticipants.map((participant) => {
                    const name = participant.profile?.name || participant.profile?.nickname || "Jogador";
                    return <button type="button" className={eventPlayer === participant.user_id ? "selected" : ""} key={participant.user_id} aria-pressed={eventPlayer === participant.user_id} onClick={() => {
                      setEventPlayer(participant.user_id);
                      if (participant.user_id === assistPlayer) setAssistPlayer("");
                    }}>{name}</button>;
                  })}
                </div>
              </div>
            )}
            {eventType === "goal" && <label>Assistência (opcional)<select value={assistPlayer} onChange={(event) => setAssistPlayer(event.target.value)}><option value="">Sem assistência</option>{activeParticipants.filter((participant) => participant.user_id !== eventPlayer).map((participant) => <option key={participant.user_id} value={participant.user_id}>{participant.profile?.name || participant.profile?.nickname || "Jogador"}</option>)}</select></label>}
            {["goal", "own_goal"].includes(eventType) && <label>Time que pontua<select required value={eventTeam} onChange={(event) => setEventTeam(event.target.value)}><option value="">Selecione</option>{eventTeams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}</select></label>}
            <label>Minuto<input type="number" min="0" max="300" value={minute} onChange={(event) => setMinute(event.target.value)} placeholder="Opcional" /></label>
            <button className="primary-button" type="submit">Registrar evento</button>
            </form> : <p className="muted-text">Inicie um confronto para registrar eventos daquela partida.</p>}
          </>
        )}
        {events.length ? (
          <ol className="timeline">{[...events].reverse().map((event) => (
            <li key={event.id}><span className="timeline-dot" /><div><strong>{eventLabels[event.event_type]}</strong><p>{event.player_id ? profileName.get(event.player_id) || "Participante" : "Partida"}{event.team_id ? ` · ${teams.find((team) => team.id === event.team_id)?.name || "Time"}` : ""}{event.fixture_id ? ` · ${teams.find((team) => team.id === fixtures.find((fixture) => fixture.id === event.fixture_id)?.home_team_id)?.name || "Confronto"} x ${teams.find((team) => team.id === fixtures.find((fixture) => fixture.id === event.fixture_id)?.away_team_id)?.name || ""}` : ""}{event.assisted_by ? ` · assistência: ${profileName.get(event.assisted_by) || "Participante"}` : ""}{event.minute !== null ? ` · ${event.minute}′` : ""} · Registrado por {profileName.get(event.created_by) || "organizador"}</p><time>{new Date(event.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</time></div></li>
          ))}</ol>
        ) : <p className="muted-text">Os eventos registrados aparecerão nesta linha do tempo.</p>}
      </section>

      {game.status === "finished" && game.group_id && session && myParticipation && ["confirmed", "selected"].includes(myParticipation.status) && (
        <section className="platform-section">
          <div className="section-heading"><div><h2>Avalie os jogadores</h2><p className="heading-description">Vote de 1 a 10 estrelas. A avaliação fica restrita ao grupo.</p></div></div>
          <div className="rating-voting-list">{activeParticipants.filter((participant) => participant.user_id !== session.user.id).map((participant) => {
            const selectedStars = myVotes.get(participant.user_id) || 0;
            return <div className="rating-vote-row" key={participant.user_id}>
              <strong>{participant.profile?.name || participant.profile?.nickname || "Jogador"}</strong>
              <div className="star-picker" role="group" aria-label={`Nota de ${participant.profile?.name || "jogador"}`}>
                {Array.from({ length: 10 }, (_, index) => {
                  const stars = index + 1;
                  return <button type="button" key={stars} className={stars <= selectedStars ? "selected" : ""} aria-label={`${stars} estrelas`} aria-pressed={selectedStars === stars} onClick={() => { void castRating(participant.user_id, stars); }} disabled={ratingBusy === participant.user_id}><Star size={16} fill={stars <= selectedStars ? "currentColor" : "none"} /></button>;
                })}
              </div>
              <span>{selectedStars ? `${selectedStars}/10` : "Toque para votar"}</span>
            </div>;
          })}</div>
          {canViewGroupRatings && gameRatings.length > 0 && <div className="rating-card-grid">{gameRatings.map((rating) => (
            <div className="rating-card" key={rating.player_id}><span className="rating-card-label">RATING DO JOGO</span><strong>{rating.rating}</strong><span className="rating-card-name">{profileName.get(rating.player_id) || "Jogador"}</span></div>
          ))}</div>}
          {!activeParticipants.some((participant) => participant.user_id !== session.user.id) && <p className="muted-text">Não há outros participantes para avaliar.</p>}
        </section>
      )}
    </div>
  );
}

export function InvitePage() {
  const { inviteCode = "" } = useParams();
  const { session, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [game, setGame] = useState<PickupGame | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    gameService.getGameByInvite(inviteCode)
      .then(setGame)
      .catch((cause: unknown) => setError(friendlyError(cause)))
      .finally(() => setLoading(false));
  }, [inviteCode]);

  async function join() {
    if (!game) return;
    if (!session) {
      const next = encodeURIComponent(`/invite/${inviteCode}`);
      navigate(`/login?next=${next}`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const status = await gameService.joinGame(game.id, inviteCode);
      navigate(`/app/games/${game.id}?invite=${encodeURIComponent(inviteCode)}`, { state: { joinMessage: status } });
    } catch (cause) {
      setError(friendlyError(cause));
    } finally {
      setBusy(false);
    }
  }

  if (loading || authLoading) return <div className="full-state">Validando o convite...</div>;
  return (
    <main className="invite-page">
      <section className="invite-panel">
        <div className="invite-panel-top">
          <Link className="auth-brand" to="/"><div className="brand-mark"><span /></div><strong>JogoFacil</strong></Link>
          <ThemeToggle />
        </div>
        {error ? <div className="inline-error" role="alert">{error}</div> : game ? (
          <>
            <StatusBadge>Convite privado</StatusBadge>
            <h1>{game.name}</h1>
            <div className="game-card-line"><CalendarDays size={17} /><span>{displayDate(game.starts_at)}</span></div>
            <div className="game-card-line"><MapPin size={17} /><span>{game.location}</span></div>
            <p>{game.description || "Você recebeu um convite para participar desta pelada."}</p>
            <button className="primary-button full-button" disabled={busy} onClick={join}>{busy ? "Entrando..." : session ? "Participar da pelada" : "Entrar ou criar conta para participar"}</button>
          </>
        ) : <p>Este convite não está disponível.</p>}
        {!session && <p className="auth-privacy">Depois de entrar, você retornará automaticamente a este convite.</p>}
      </section>
    </main>
  );
}

function ProfilePage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [stats, setStats] = useState<Awaited<ReturnType<typeof gameService.getPlayerStatistics>>>(null);
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [position, setPosition] = useState<PlayerPosition>("midfielder");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [statsError, setStatsError] = useState("");

  useEffect(() => {
    if (!session) return;
    Promise.all([
      authService.getProfile(session.user.id).then((currentProfile) => {
        setProfile(currentProfile);
        setName(currentProfile.name);
        setNickname(currentProfile.nickname || "");
        setPosition(currentProfile.position || "midfielder");
      }).catch((cause: unknown) => setError(friendlyError(cause))),
      gameService.getPlayerStatistics(session.user.id)
        .then(setStats)
        .catch((cause: unknown) => setStatsError(friendlyError(cause))),
    ])
      .finally(() => setLoading(false));
  }, [session]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || !profile) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const updated = await authService.updateProfile(session.user.id, name, nickname || null, position);
      setProfile(updated);
      setSuccess("Perfil atualizado.");
    } catch (cause) {
      setError(friendlyError(cause));
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    try {
      await authService.signOut();
      navigate("/login", { replace: true });
    } catch (cause) {
      setError(friendlyError(cause));
    }
  }

  if (loading) return <div className="loading-card">Carregando seu perfil...</div>;
  return (
    <div className="platform-page narrow-page">
      <PageHeader title="Perfil" description={session?.user.email || ""} />
      {!profile && error && <div className="inline-error" role="alert">{error}</div>}
      {profile && <form className="platform-form" onSubmit={saveProfile}>
        <div className="profile-avatar">{initials(profile?.name || "")}</div>
        <label>Nome<input required minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label>Apelido<input maxLength={40} value={nickname} onChange={(event) => setNickname(event.target.value)} /></label>
        <label>Posição principal<select required value={position} onChange={(event) => setPosition(event.target.value as PlayerPosition)}>
          {Object.entries(playerPositionLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></label>
        <ActionMessage error={error} success={success} />
        <button className="primary-button full-button" disabled={busy}>{busy ? "Salvando..." : "Salvar perfil"}</button>
      </form>}
      {profile && <section className="platform-section">
        <div className="section-heading"><h2>Estatísticas</h2></div>
        {statsError ? <div className="inline-error" role="alert">{statsError}</div> : stats ? <div className="stats-grid">{[
          ["Partidas", stats.appearances], ["Gols", stats.goals], ["Assistências", stats.assists],
          ["Defesas", stats.great_saves], ["Pênaltis defendidos", stats.penalties_saved],
          ["Amarelos", stats.yellow_cards], ["Vermelhos", stats.red_cards],
        ].map(([label, value]) => <div className="stat-card" key={label}><strong>{value}</strong><span>{label}</span></div>)}</div> : <p className="muted-text">As estatísticas aparecem quando houver partidas e eventos registrados.</p>}
      </section>}
      <button className="danger-button full-button" onClick={logout}>Sair da conta</button>
    </div>
  );
}
