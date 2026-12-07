import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, CalendarDays, Check, Copy, Plus, Star, UsersRound } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { authService } from "../services/authService";
import { gameService } from "../services/gameService";
import { groupService, type GroupMemberWithProfile } from "../services/groupService";
import { getGroupCardTier, playerPositionLabels, type GameGroup, type GroupMember, type GroupMemberType, type GroupPlayerRating, type PickupGame, type Profile } from "../types/database";

function messageFrom(error: unknown) {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return "Não foi possível carregar as informações do grupo.";
}

function GroupCard({ group, status }: { group: GameGroup; status?: string }) {
  return (
    <Link className="game-card group-card" to={`/app/groups/${group.id}`}>
      <div className="game-card-top"><span className="status-badge">{group.visibility === "public" ? "Público" : "Privado"}</span><UsersRound size={18} /></div>
      <h2>{group.name}</h2>
      <p className="game-card-status">{status || "Grupo de peladas"}</p>
      {group.description && <p className="group-description">{group.description}</p>}
    </Link>
  );
}

export function GroupsPage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [groups, setGroups] = useState<GameGroup[]>([]);
  const [memberships, setMemberships] = useState<GroupMember[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<GameGroup["visibility"]>("private");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session) return;
    Promise.all([groupService.listGroups(), groupService.listMyMemberships(session.user.id)])
      .then(([loadedGroups, loadedMemberships]) => {
        setGroups(loadedGroups);
        setMemberships(loadedMemberships);
      })
      .catch((cause: unknown) => setError(messageFrom(cause)))
      .finally(() => setLoading(false));
  }, [session]);

  async function createGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    setBusy(true);
    setError("");
    try {
      const group = await groupService.createGroup({ name: name.trim(), description: description.trim() || null, visibility }, session.user.id);
      navigate(`/app/groups/${group.id}`);
    } catch (cause) {
      setError(messageFrom(cause));
    } finally {
      setBusy(false);
    }
  }

  const statusByGroup = useMemo(() => new Map(memberships.map((member) => [member.group_id, member.status])), [memberships]);

  return (
    <div className="platform-page">
      <div className="page-heading platform-heading">
        <div><p className="eyebrow">JOGOFACIL</p><h1>Grupos</h1><p className="heading-description">Organize seus mensalistas e libere vagas para diaristas nas partidas.</p></div>
      </div>
      {error && <div className="inline-error" role="alert">{error}</div>}
      <section className="platform-section">
        <div className="section-heading"><h2>Criar grupo</h2></div>
        <form className="platform-form group-create-form" onSubmit={createGroup}>
          <label>Nome do grupo<input required minLength={2} maxLength={90} value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Pelada de sábado" /></label>
          <label>Descrição <span className="optional-label">opcional</span><textarea rows={2} maxLength={500} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Local habitual ou informações do grupo" /></label>
          <label>Acesso<select value={visibility} onChange={(event) => setVisibility(event.target.value as GameGroup["visibility"])}><option value="private">Privado — entrar pelo link do dono</option><option value="public">Público — solicitações aprovadas pelo dono</option></select></label>
          <button className="primary-button full-button" disabled={busy}>{busy ? "Criando grupo..." : <><Plus size={17} /> Criar grupo</>}</button>
        </form>
      </section>
      <section className="platform-section">
        <div className="section-heading"><h2>Grupos disponíveis</h2></div>
        {loading ? <div className="loading-card">Carregando grupos...</div> : groups.length ? (
          <div className="game-grid">{groups.map((group) => {
            const status = statusByGroup.get(group.id);
            return <GroupCard key={group.id} group={group} status={status === "pending" ? "Solicitação aguardando aprovação" : status === "active" ? "Você faz parte deste grupo" : undefined} />;
          })}</div>
        ) : <div className="empty-state"><div className="empty-state-icon"><UsersRound size={22} /></div><h2>Nenhum grupo por aqui</h2><p>Crie um grupo ou peça ao organizador um link de convite.</p></div>}
      </section>
    </div>
  );
}

export function GroupDetailPage() {
  const { groupId = "" } = useParams();
  const [searchParams] = useSearchParams();
  const { session } = useAuth();
  const navigate = useNavigate();
  const [group, setGroup] = useState<GameGroup | null>(null);
  const [members, setMembers] = useState<GroupMemberWithProfile[]>([]);
  const [games, setGames] = useState<PickupGame[]>([]);
  const [ratings, setRatings] = useState<GroupPlayerRating[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [inviteCopied, setInviteCopied] = useState(false);
  const [paidThroughByMember, setPaidThroughByMember] = useState<Record<string, string>>({});
  const inviteCode = searchParams.get("invite") || undefined;
  const ownMembership = members.find((member) => member.user_id === session?.user.id);
  const isGroupAdmin = Boolean(ownMembership?.is_admin);
  const isActiveMember = ownMembership?.status === "active";
  const activeMembers = members.filter((member) => member.status === "active");
  const pendingMembers = members.filter((member) => member.status === "pending");

  async function refresh() {
    if (!session) return;
    setError("");
    try {
      const loadedGroup = await groupService.getGroup(groupId).catch(async (cause: unknown) => {
        if (inviteCode) return groupService.getPrivateGroupByInvite(inviteCode);
        throw cause;
      });
      setGroup(loadedGroup);
      const loadedMembers = await groupService.listMembers(groupId);
      setMembers(loadedMembers);
      const isMember = loadedGroup.owner_id === session.user.id
        || loadedMembers.some((member) => member.user_id === session.user.id && member.status === "active");
      if (isMember) {
        const [loadedGames, loadedRatings] = await Promise.all([
          groupService.listGroupGames(groupId),
          groupService.listGroupRatings(groupId),
        ]);
        setGames(loadedGames);
        setRatings(loadedRatings);
        const relatedProfiles = await authService.listProfiles([
          ...loadedMembers.map((member) => member.user_id),
          ...loadedRatings.map((rating) => rating.player_id),
        ]);
        setProfiles(relatedProfiles);
      } else {
        setGames([]);
        setRatings([]);
        setProfiles([]);
      }
    } catch (cause) {
      setError(messageFrom(cause));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(); }, [groupId, session, inviteCode]);

  async function requestAccess() {
    if (!group || !session) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const status = await groupService.requestMembership(group.id, inviteCode);
      setSuccess(status === "active" ? "Você entrou no grupo." : "Solicitação enviada; aguarde a aprovação do organizador.");
      await refresh();
    } catch (cause) {
      setError(messageFrom(cause));
    } finally {
      setBusy(false);
    }
  }

  async function reviewMember(userId: string, approve: boolean) {
    if (!group) return;
    setBusy(true);
    setError("");
    try {
      await groupService.reviewMembership(group.id, userId, approve);
      await refresh();
    } catch (cause) {
      setError(messageFrom(cause));
    } finally {
      setBusy(false);
    }
  }

  async function changeMemberType(userId: string, memberType: GroupMemberType) {
    if (!group) return;
    setBusy(true);
    setError("");
    try {
      await groupService.updateMemberType(group.id, userId, memberType);
      await refresh();
    } catch (cause) {
      setError(messageFrom(cause));
    } finally {
      setBusy(false);
    }
  }

  async function changeAdmin(userId: string, makeAdmin: boolean) {
    if (!group) return;
    setBusy(true);
    setError("");
    try {
      await groupService.setAdmin(group.id, userId, makeAdmin);
      await refresh();
    } catch (cause) {
      setError(messageFrom(cause));
    } finally {
      setBusy(false);
    }
  }

  async function leaveGroup() {
    if (!group || !window.confirm(`Sair do grupo "${group.name}"?`)) return;
    setBusy(true);
    setError("");
    try {
      await groupService.leaveGroup(group.id);
      navigate("/app/groups");
    } catch (cause) {
      setError(messageFrom(cause));
    } finally {
      setBusy(false);
    }
  }

  async function changeDues(member: GroupMemberWithProfile) {
    if (!group) return;
    const paid = member.payment_status !== "paid";
    const paidThrough = paidThroughByMember[member.user_id] || member.paid_through;
    if (paid && !paidThrough) {
      setError("Informe até quando a mensalidade foi paga.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await groupService.updateMemberPayment(group.id, member.user_id, paid ? "paid" : "pending", paid ? paidThrough : null);
      await refresh();
    } catch (cause) {
      setError(messageFrom(cause));
    } finally {
      setBusy(false);
    }
  }

  async function copyGroupInvite() {
    if (!group) return;
    const inviteUrl = `${window.location.origin}/app/groups/${group.id}${group.visibility === "private" ? `?invite=${group.invite_token}` : ""}`;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setInviteCopied(true);
      window.setTimeout(() => setInviteCopied(false), 1800);
    } catch (cause) {
      setError(messageFrom(cause));
    }
  }

  const profileName = new Map(profiles.map((profile) => [profile.id, profile.name || profile.nickname || "Jogador"]));
  const profilePosition = new Map(profiles.map((profile) => [profile.id, profile.position]));

  if (loading) return <div className="loading-card">Carregando grupo...</div>;
  if (!group) return <div className="platform-page"><div className="inline-error" role="alert">{error || "Grupo não encontrado."}</div><Link className="back-link" to="/app/groups">Voltar aos grupos</Link></div>;
  const groupInviteUrl = `${window.location.origin}/app/groups/${group.id}${group.visibility === "private" ? `?invite=${group.invite_token}` : ""}`;

  return (
    <div className="platform-page">
      <div className="subpage-header"><Link className="back-button" to="/app/groups" aria-label="Voltar aos grupos"><ArrowLeft size={20} /></Link><h1>{group.name}</h1><span className="status-badge">{group.visibility === "public" ? "Público" : "Privado"}</span></div>
      {error && <div className="inline-error" role="alert">{error}</div>}
      {success && <p className="form-message success" role="status"><Check size={17} />{success}</p>}
      <section className="group-summary">
        <p>{group.description || "Grupo para organizar mensalistas, peladas e vagas para convidados diaristas."}</p>
        <div className="group-summary-stats"><span><strong>{activeMembers.length}</strong> membros</span><span><strong>{games.length}</strong> peladas</span></div>
        {isActiveMember && ownMembership && <span className="status-badge">{ownMembership.is_admin ? "Admin do grupo" : ownMembership.member_type === "monthly" ? "Mensalista" : ownMembership.member_type === "daily" ? "Diarista" : "Aguardando classificação"}</span>}
        <div className="group-actions">
          {(isGroupAdmin || group.visibility === "public") && <>
            <button className="secondary-button" onClick={copyGroupInvite}><Copy size={16} />{inviteCopied ? "Link copiado" : "Copiar link do grupo"}</button>
            <a className="secondary-button" href={`https://wa.me/?text=${encodeURIComponent(`Convite para o grupo ${group.name}: ${groupInviteUrl}`)}`} target="_blank" rel="noreferrer">Enviar pelo WhatsApp</a>
          </>}
          {isGroupAdmin && <Link className="primary-button" to={`/app/games/new?group=${group.id}`}><Plus size={17} /> Criar pelada do grupo</Link>}
          {!isActiveMember && ownMembership?.status !== "pending" && <button className="primary-button" disabled={busy} onClick={requestAccess}>{busy ? "Enviando..." : group.visibility === "public" ? "Solicitar entrada" : "Entrar pelo convite"}</button>}
          {!isActiveMember && ownMembership?.status === "pending" && <span className="membership-pending">Solicitação aguardando aprovação do admin.</span>}
          {isActiveMember && <button className="secondary-button" disabled={busy} onClick={leaveGroup}>Sair do grupo</button>}
        </div>
      </section>

      {isGroupAdmin && pendingMembers.length > 0 && (
        <section className="platform-section">
          <div className="section-heading"><h2>Solicitações de entrada <span>{pendingMembers.length}</span></h2></div>
          <div className="player-list">{pendingMembers.map((member) => (
            <div className="player-row group-member-row" key={member.user_id}>
              <div className="player-info"><strong>{member.profile?.name || member.profile?.nickname || "Novo membro"}</strong><span>Solicitou acesso ao grupo</span></div>
              <div className="participant-actions"><button disabled={busy} aria-label="Aprovar entrada" onClick={() => reviewMember(member.user_id, true)}><Check size={16} /></button><button disabled={busy} aria-label="Recusar entrada" onClick={() => reviewMember(member.user_id, false)}>×</button></div>
            </div>
          ))}</div>
        </section>
      )}

      {isActiveMember && (
        <>
          {isGroupAdmin && (
            <section className="platform-section">
              <div className="section-heading"><h2>Membros e administração</h2><span className="muted-text">Defina a categoria e os admins do grupo</span></div>
              <div className="player-list">{activeMembers.map((member) => (
                <div className="player-row group-member-row" key={member.user_id}>
                  <div className="player-info">
                    <strong>{member.profile?.name || member.profile?.nickname || "Membro"}{member.is_admin ? " · Admin" : ""}</strong>
                    <span>{member.profile?.position ? `Posição: ${playerPositionLabels[member.profile.position]}` : "Posição não informada"}</span>
                  </div>
                  {member.role !== "owner" && <label className="member-type-control">Categoria
                    <select aria-label={`Categoria de ${member.profile?.name || "membro"}`} value={member.member_type || ""} disabled={busy} onChange={(event) => {
                      if (event.target.value) void changeMemberType(member.user_id, event.target.value as GroupMemberType);
                    }}>
                      <option value="">Escolher</option><option value="monthly">Mensalista</option><option value="daily">Diarista</option>
                    </select>
                  </label>}
                  {member.member_type === "monthly" && member.role !== "owner" && <>
                    {member.payment_status !== "paid" && <input className="dues-date-input" type="date" aria-label={`Pago até, ${member.profile?.name || "mensalista"}`} value={paidThroughByMember[member.user_id] || member.paid_through || ""} onChange={(event) => setPaidThroughByMember((current) => ({ ...current, [member.user_id]: event.target.value }))} />}
                    <button className={`dues-button ${member.payment_status === "paid" ? "paid" : ""}`} disabled={busy} onClick={() => changeDues(member)}>{member.payment_status === "paid" ? "Marcar pendente" : "Marcar pago"}</button>
                  </>}
                  {member.user_id !== group.owner_id && <button className="text-button" disabled={busy} onClick={() => changeAdmin(member.user_id, !member.is_admin)}>{member.is_admin ? "Remover admin" : "Tornar admin"}</button>}
                  {member.user_id === group.owner_id && member.user_id === session?.user.id && <button className="text-button" disabled={busy} onClick={() => changeAdmin(member.user_id, false)}>Sair de admin</button>}
                </div>
              ))}</div>
            </section>
          )}

          <section className="platform-section">
            <div className="section-heading"><h2>Peladas do grupo</h2>{isGroupAdmin && <Link to={`/app/games/new?group=${group.id}`}>Criar pelada</Link>}</div>
            {games.length ? <div className="game-grid">{games.map((game) => (
              <Link className="game-card" key={game.id} to={`/app/games/${game.id}`}>
                <div className="game-card-top"><span className="status-badge">{game.status === "live" ? "Em andamento" : game.status === "finished" ? "Finalizada" : "Agendada"}</span><CalendarDays size={18} /></div>
                <h2>{game.name}</h2><div className="game-card-line"><CalendarDays size={16} /><span>{new Date(game.starts_at).toLocaleString("pt-BR")}</span></div>
                <div className="game-card-line"><span>{game.daily_signup_open ? "Vagas diaristas liberadas" : "Vagas prioritárias para mensalistas"}</span></div>
              </Link>
            ))}</div> : <div className="empty-state"><h2>Este grupo ainda não tem peladas</h2><p>Crie uma partida para começar a montar sua lista de mensalistas.</p></div>}
          </section>

          <section className="platform-section">
            <div className="section-heading"><h2>Cartinhas do grupo</h2><span className="muted-text">Rating médio de 1 a 99</span></div>
            {ratings.length ? <div className="rating-card-grid">{ratings.map((rating) => (
              <div className={`rating-card tier-card-${getGroupCardTier(rating.rating).toLowerCase()}`} key={rating.player_id}>
                <span className={`rating-card-label tier-${getGroupCardTier(rating.rating).toLowerCase()}`}>{getGroupCardTier(rating.rating)} · GRUPO</span><strong>{rating.rating}</strong>
                <span className="rating-card-name">{profileName.get(rating.player_id) || "Jogador"}</span>
                <span className="rating-card-label">{profilePosition.get(rating.player_id) ? playerPositionLabels[profilePosition.get(rating.player_id)!] : "Posição não informada"}</span>
              </div>
            ))}</div> : <div className="empty-state"><div className="empty-state-icon"><Star size={21} /></div><h2>As cartinhas aparecem após as votações</h2><p>Ao terminar uma pelada, os participantes avaliam uns aos outros de 1 a 10 estrelas.</p></div>}
          </section>
        </>
      )}
      {!isActiveMember && <div className="membership-note-light"><UsersRound size={18} /> Entre no grupo para ver os membros, peladas e ratings privados.</div>}
    </div>
  );
}
