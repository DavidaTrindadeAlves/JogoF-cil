import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import { getSafeReturnPath } from "./lib/returnTo";
import { ThemeProvider } from "./theme/ThemeContext";

const AuthPage = lazy(() => import("./pages/AuthPages").then((module) => ({ default: module.AuthPage })));
const PasswordUpdatePage = lazy(() => import("./pages/AuthPages").then((module) => ({ default: module.PasswordUpdatePage })));
const GameDetailPage = lazy(() => import("./pages/Platform").then((module) => ({ default: module.GameDetailPage })));
const InvitePage = lazy(() => import("./pages/Platform").then((module) => ({ default: module.InvitePage })));
const MatchSimulationPage = lazy(() => import("./pages/MatchSimulationPage").then((module) => ({ default: module.MatchSimulationPage })));
const PlatformLayout = lazy(() => import("./pages/Platform").then((module) => ({ default: module.PlatformLayout })));
const PublicExplorePage = lazy(() => import("./pages/Platform").then((module) => ({ default: module.PublicExplorePage })));
const PublicShell = lazy(() => import("./pages/Platform").then((module) => ({ default: module.PublicShell })));

function ProtectedApp() {
  const { session, loading, error } = useAuth();
  const location = useLocation();

  if (loading) return <div className="full-state">Restaurando sua sessão...</div>;
  if (error) return <div className="full-state error-state">{error}</div>;
  if (!session) {
    const returnTo = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?next=${returnTo}`} replace />;
  }
  return <Suspense fallback={<div className="full-state">Abrindo a plataforma...</div>}><PlatformLayout /></Suspense>;
}

function AuthRoute({ mode }: { mode: "login" | "register" | "recovery" }) {
  const { session, loading } = useAuth();
  const location = useLocation();
  const next = getSafeReturnPath(location.search);
  if (loading) return <div className="full-state">Verificando sua sessão...</div>;
  if (session && mode !== "recovery") return <Navigate to={next} replace />;
  return <Suspense fallback={<div className="full-state">Abrindo autenticação...</div>}><AuthPage mode={mode} /></Suspense>;
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <Suspense fallback={<div className="full-state">Carregando...</div>}>
            <Routes>
              <Route path="/" element={<Navigate to="/app" replace />} />
              <Route path="/login" element={<AuthRoute mode="login" />} />
              <Route path="/register" element={<AuthRoute mode="register" />} />
              <Route path="/forgot-password" element={<AuthRoute mode="recovery" />} />
              <Route path="/reset-password" element={<PasswordUpdatePage />} />
              <Route path="/explore" element={<PublicShell><PublicExplorePage /></PublicShell>} />
              <Route path="/games/:gameId" element={<PublicShell><GameDetailPage /></PublicShell>} />
              <Route path="/invite/:inviteCode" element={<InvitePage />} />
              <Route path="/demo/match" element={<MatchSimulationPage />} />
              <Route path="/app/*" element={<ProtectedApp />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
