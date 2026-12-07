import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, Check, Clock3, RotateCcw, Star, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { ThemeToggle } from "../theme/ThemeContext";

type DemoStatus = "scheduled" | "live" | "finished";
type DemoEventType = "goal" | "own_goal" | "great_save" | "penalty_saved" | "yellow_card" | "red_card";
type DemoPlayer = { id: string; name: string; teamId: string };
type DemoTeam = { id: string; name: string; color: string };
type DemoEvent = { id: string; type: DemoEventType | "match_started" | "match_ended"; playerId: string; teamId: string; minute: string; createdAt: number };

const initialPlayers: DemoPlayer[] = [
  { id: "p1", name: "Você (teste)", teamId: "" },
  { id: "p2", name: "Ana", teamId: "" },
  { id: "p3", name: "Bruno", teamId: "" },
  { id: "p4", name: "Caio", teamId: "" },
  { id: "p5", name: "Duda", teamId: "" },
  { id: "p6", name: "Elias", teamId: "" },
  { id: "p7", name: "Fabi", teamId: "" },
  { id: "p8", name: "Gui", teamId: "" },
  { id: "p9", name: "Ivo", teamId: "" },
  { id: "p10", name: "Júlia", teamId: "" },
];

const initialTeams: DemoTeam[] = [
  { id: "t1", name: "Azul", color: "#2367df" },
  { id: "t2", name: "Vermelho", color: "#e95454" },
];

const labels: Record<DemoEvent["type"], string> = {
  goal: "Gol",
  own_goal: "Gol contra",
  great_save: "Defesa difícil",
  penalty_saved: "Pênalti defendido",
  yellow_card: "Cartão amarelo",
  red_card: "Cartão vermelho",
  match_started: "Início da partida",
  match_ended: "Fim da partida",
};

function getRating(stars: number) {
  return Math.round(1 + ((stars - 1) * 98) / 9);
}

export function MatchSimulationPage() {
  const [players, setPlayers] = useState(initialPlayers);
  const [teams] = useState(initialTeams);
  const [status, setStatus] = useState<DemoStatus>("scheduled");
  const [events, setEvents] = useState<DemoEvent[]>([]);
  const [eventType, setEventType] = useState<DemoEventType>("goal");
  const [playerId, setPlayerId] = useState(initialPlayers[0].id);
  const [teamId, setTeamId] = useState(initialTeams[0].id);
  const [minute, setMinute] = useState("");
  const [votes, setVotes] = useState<Record<string, number>>({});
  const [now, setNow] = useState(Date.now());

  const startEvent = events.find((event) => event.type === "match_started");
  const elapsed = startEvent && status === "live" ? Math.max(0, Math.floor((now - startEvent.createdAt) / 1000)) : 0;
  const elapsedLabel = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
  const scoreByTeam = useMemo(() => {
    const scores = new Map(teams.map((team) => [team.id, 0]));
    for (const event of events) {
      if (event.teamId && ["goal", "own_goal"].includes(event.type)) scores.set(event.teamId, (scores.get(event.teamId) || 0) + 1);
    }
    return scores;
  }, [events, teams]);

  useEffect(() => {
    if (status !== "live") return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  function addEvent(type: DemoEvent["type"], extra: Partial<DemoEvent> = {}) {
    const event: DemoEvent = {
      id: `${Date.now()}-${Math.random()}`,
      type,
      playerId: "",
      teamId: "",
      minute: "",
      createdAt: Date.now(),
      ...extra,
    };
    setEvents((current) => [...current, event]);
  }

  function balanceTeams() {
    setPlayers((current) => current.map((player, index) => ({ ...player, teamId: teams[index % teams.length].id })));
  }

  function updatePlayerTeam(id: string, nextTeamId: string) {
    setPlayers((current) => current.map((player) => player.id === id ? { ...player, teamId: nextTeamId } : player));
  }

  function startMatch() {
    addEvent("match_started");
    setStatus("live");
    setNow(Date.now());
  }

  function finishMatch() {
    addEvent("match_ended");
    setStatus("finished");
  }

  function recordGameEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    addEvent(eventType, { playerId, teamId: ["goal", "own_goal"].includes(eventType) ? teamId : "", minute });
    setMinute("");
  }

  function resetSimulation() {
    setPlayers(initialPlayers);
    setStatus("scheduled");
    setEvents([]);
    setVotes({});
  }

  return (
    <main className="simulation-page">
      <header className="simulation-header">
        <Link to="/login" className="simulation-back"><ArrowLeft size={17} /> Voltar</Link>
        <div className="simulation-brand"><strong>JogoFacil</strong><ThemeToggle /></div>
      </header>
      <div className="simulation-content">
        <div className="simulation-warning"><strong>SIMULAÇÃO — dados fictícios</strong><span>Nomes, times, eventos e votos ficam só nesta tela. Nada é enviado ao Supabase.</span></div>
        <div className="page-heading platform-heading">
          <div><p className="eyebrow">MODO DE TESTE</p><h1>Pelada ao vivo</h1><p className="heading-description">Experimente montar times, registrar eventos e votar após o jogo.</p></div>
          <button className="secondary-button" onClick={resetSimulation}><RotateCcw size={16} /> Reiniciar</button>
        </div>

        <section className={`simulation-match ${status === "live" ? "is-live" : ""}`}>
          <div><span className="simulation-live-label">{status === "live" ? "AO VIVO" : status === "finished" ? "FINALIZADA" : "PRÉ-JOGO"}</span><h2>Pelada de demonstração</h2><p>Quadra de teste · Hoje, agora</p></div>
          {status === "live" && <div className="simulation-clock"><Clock3 size={18} />{elapsedLabel}</div>}
          <div className="simulation-score">{teams.map((team) => <div key={team.id}><span style={{ backgroundColor: team.color }} />{team.name}<strong>{scoreByTeam.get(team.id) || 0}</strong></div>)}</div>
          {status === "scheduled" && <button className="primary-button" onClick={startMatch}>Iniciar partida</button>}
          {status === "live" && <button className="danger-button" onClick={finishMatch}>Encerrar partida</button>}
        </section>

        <section className="platform-section simulation-section">
          <div className="section-heading"><div><h2>1. Monte os times</h2><p className="heading-description">Equilibre a lista ou troque qualquer jogador manualmente.</p></div><button className="secondary-button balance-button" onClick={balanceTeams} disabled={status !== "scheduled"}>Equilibrar times</button></div>
          <div className="simulation-roster">{players.map((player) => (
            <label className="team-roster-row" key={player.id}>
              <span>{player.name}</span>
              <span className="team-roster-select"><span>Time</span><select value={player.teamId} onChange={(event) => updatePlayerTeam(player.id, event.target.value)} disabled={status !== "scheduled"}>
                <option value="">Sem time</option>{teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
              </select></span>
            </label>
          ))}</div>
        </section>

        <section className="platform-section simulation-section">
          <div className="section-heading"><div><h2>2. Registre o jogo</h2><p className="heading-description">O placar e a linha do tempo mudam na hora.</p></div></div>
          {status === "live" ? (
            <form className="event-form" onSubmit={recordGameEvent}>
              <label>Evento<select value={eventType} onChange={(event) => setEventType(event.target.value as DemoEventType)}>
                <option value="goal">Gol</option><option value="own_goal">Gol contra</option><option value="great_save">Defesa difícil</option><option value="penalty_saved">Pênalti defendido</option><option value="yellow_card">Cartão amarelo</option><option value="red_card">Cartão vermelho</option>
              </select></label>
              <label>Jogador<select value={playerId} onChange={(event) => setPlayerId(event.target.value)}>{players.map((player) => <option key={player.id} value={player.id}>{player.name}</option>)}</select></label>
              {["goal", "own_goal"].includes(eventType) && <label>Time que pontua<select value={teamId} onChange={(event) => setTeamId(event.target.value)}>{teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}</select></label>}
              <label>Minuto<input type="number" min="0" max="300" value={minute} onChange={(event) => setMinute(event.target.value)} placeholder="Opcional" /></label>
              <button className="primary-button" type="submit">Registrar evento</button>
            </form>
          ) : <div className="simulation-hint">{status === "finished" ? "Partida encerrada. Agora os jogadores podem votar." : "Inicie a partida para liberar o registro de gols, defesas e cartões."}</div>}
          {events.length > 0 && <ol className="timeline">{[...events].reverse().map((event) => (
            <li key={event.id}><span className="timeline-dot" /><div><strong>{labels[event.type]}</strong><p>{event.playerId ? players.find((player) => player.id === event.playerId)?.name : "Partida"}{event.minute ? ` · ${event.minute}′` : ""}{event.teamId ? ` · ${teams.find((team) => team.id === event.teamId)?.name}` : ""}</p><time>{new Date(event.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</time></div></li>
          ))}</ol>}
        </section>

        {status === "finished" && (
          <section className="platform-section simulation-section">
            <div className="section-heading"><div><h2>3. Cartinhas pós-jogo</h2><p className="heading-description">Dê de 1 a 10 estrelas; o rating demonstrativo é convertido para 1–99.</p></div><Trophy size={20} /></div>
            <div className="rating-voting-list">{players.filter((player) => player.id !== "p1").map((player) => {
              const stars = votes[player.id] || 0;
              return <div className="rating-vote-row" key={player.id}>
                <strong>{player.name}</strong>
                <div className="star-picker" role="group" aria-label={`Nota de ${player.name}`}>{Array.from({ length: 10 }, (_, index) => {
                  const value = index + 1;
                  return <button type="button" className={value <= stars ? "selected" : ""} key={value} aria-label={`${value} estrelas`} aria-pressed={stars === value} onClick={() => setVotes((current) => ({ ...current, [player.id]: value }))}><Star size={16} fill={value <= stars ? "currentColor" : "none"} /></button>;
                })}</div>
                {stars > 0 && <div className="rating-card demo-rating-card"><span className="rating-card-label">SIMULAÇÃO · GRUPO</span><strong>{getRating(stars)}</strong><span className="rating-card-name">{player.name}</span></div>}
              </div>;
            })}</div>
          </section>
        )}
        <p className="simulation-footer"><Check size={16} /> Esta demonstração não cria, edita ou apaga dados reais.</p>
      </div>
    </main>
  );
}
