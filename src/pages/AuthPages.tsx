import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Check, CircleAlert } from "lucide-react";
import { isSupabaseConfigured } from "../lib/supabase";
import { getSafeReturnPath } from "../lib/returnTo";
import { authService } from "../services/authService";
import { ThemeToggle } from "../theme/ThemeContext";
import type { PlayerPosition } from "../types/database";

type AuthMode = "login" | "register" | "recovery";

const authCopy: Record<AuthMode, { title: string; description: string; submit: string }> = {
  login: { title: "Bem-vindo de volta", description: "Entre para organizar ou encontrar sua próxima pelada.", submit: "Entrar" },
  register: { title: "Crie sua conta", description: "Seu perfil será usado nas peladas em que você participar.", submit: "Criar conta" },
  recovery: { title: "Recuperar senha", description: "Enviaremos um link para o e-mail informado, se houver uma conta.", submit: "Enviar link de recuperação" },
};

function BackendNotice() {
  if (isSupabaseConfigured) return null;
  return (
    <div className="backend-notice" role="status">
      <CircleAlert size={18} />
      <span>
        Backend ainda não conectado. Configure <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code>
        no <code>.env.local</code> e aplique <code>supabase/schema.sql</code>.
      </span>
    </div>
  );
}

export function AuthPage({ mode }: { mode: AuthMode }) {
  const [name, setName] = useState("");
  const [position, setPosition] = useState<PlayerPosition | "">("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const returnTo = getSafeReturnPath(window.location.search);
  const copy = authCopy[mode];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      if (mode === "register") {
        if (!position) throw new Error("Escolha sua posição principal.");
        const { session } = await authService.signUp(name, email, password, position);
        if (session) navigate(returnTo, { replace: true });
        else setSuccess("Conta criada. Confirme seu e-mail para concluir o cadastro e entrar.");
      } else if (mode === "login") {
        await authService.signIn(email, password);
        navigate(returnTo, { replace: true });
      } else {
        await authService.requestPasswordReset(email, `${window.location.origin}/reset-password`);
        setSuccess("Se houver uma conta para este e-mail, você receberá um link de recuperação.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível concluir a solicitação.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <div className="auth-panel-top">
          <Link className="auth-brand" to="/explore" aria-label="JogoFacil">
            <div className="brand-mark"><span /></div>
            <strong>JogoFacil</strong>
          </Link>
          <ThemeToggle />
        </div>
        <Link className="auth-back" to={mode === "recovery" ? "/login" : "/explore"}><ArrowLeft size={17} /> Voltar</Link>
        <div className="auth-heading">
          <p className="eyebrow">FUTEBOL ENTRE AMIGOS</p>
          <h1>{copy.title}</h1>
          <p>{copy.description}</p>
        </div>
        <BackendNotice />
        <form className="auth-form" onSubmit={submit}>
          {mode === "register" && (
            <>
              <label>Nome<input required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Seu nome" /></label>
              <label>Posição principal<select required value={position} onChange={(event) => setPosition(event.target.value as PlayerPosition | "")}>
                <option value="">Escolha sua posição</option>
                <option value="goalkeeper">Goleiro</option>
                <option value="defender">Zagueiro</option>
                <option value="midfielder">Meio-campista</option>
                <option value="forward">Atacante</option>
              </select></label>
            </>
          )}
          <label>E-mail<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@email.com" /></label>
          {mode !== "recovery" && (
            <label>Senha<input required type="password" minLength={8} autoComplete={mode === "register" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mínimo de 8 caracteres" /></label>
          )}
          {error && <p className="form-message error" role="alert">{error}</p>}
          {success && <p className="form-message success" role="status"><Check size={17} /> {success}</p>}
          <button className="primary-button full-button" type="submit" disabled={busy}>
            {busy ? "Aguarde..." : copy.submit}
          </button>
        </form>
        <div className="auth-links">
          {mode === "login" && <><Link to="/forgot-password">Esqueci minha senha</Link><span>Não tem conta? <Link to={`/register${searchParams.get("next") ? `?next=${encodeURIComponent(searchParams.get("next")!)}` : ""}`}>Cadastre-se</Link></span></>}
          {mode === "register" && <span>Já tem conta? <Link to={`/login${searchParams.get("next") ? `?next=${encodeURIComponent(searchParams.get("next")!)}` : ""}`}>Entrar</Link></span>}
          {mode === "recovery" && <span>Lembrou a senha? <Link to="/login">Voltar ao login</Link></span>}
        </div>
        {mode === "login" && <Link className="demo-link" to="/demo/match">Testar partida (simulação, sem salvar dados)</Link>}
        <p className="auth-privacy">Sua conta e os dados das peladas ficam protegidos por autenticação e políticas de acesso.</p>
      </section>
    </main>
  );
}

export function PasswordUpdatePage() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await authService.updatePassword(password);
      setSuccess(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível atualizar a senha.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <div className="auth-panel-top">
          <Link className="auth-brand" to="/login"><div className="brand-mark"><span /></div><strong>JogoFacil</strong></Link>
          <ThemeToggle />
        </div>
        <div className="auth-heading"><h1>Nova senha</h1><p>Escolha uma senha segura para sua conta.</p></div>
        <BackendNotice />
        {success ? (
          <div className="form-message success"><Check size={18} /> Senha atualizada. <Link to="/app">Continuar</Link></div>
        ) : (
          <form className="auth-form" onSubmit={submit}>
            <label>Nova senha<input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mínimo de 8 caracteres" /></label>
            {error && <p className="form-message error" role="alert">{error}</p>}
            <button className="primary-button full-button" type="submit" disabled={busy}>{busy ? "Salvando..." : "Atualizar senha"}</button>
          </form>
        )}
      </section>
    </main>
  );
}
