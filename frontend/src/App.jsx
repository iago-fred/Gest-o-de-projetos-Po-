import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import DashboardContainer from './components/layout/DashboardContainer';
import LoginMorph from './components/layout/LoginMorph';
import ErrorBoundary from './components/ErrorBoundary';
import { useAuth } from './context/AuthContext';
import { TransitionProvider } from './context/TransitionContext';
import AgendaPage from './pages/AgendaPage';
import ContatosPage from './pages/ContatosPage';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import OrgaosPage from './pages/OrgaosPage';
import ProjetosPage from './pages/ProjetosPage';
import ProjetoDetalhePage from './pages/ProjetoDetalhePage';
import UsuariosPage from './pages/UsuariosPage';

function App() {
  const { user } = useAuth();
  const location = useLocation();

  return (
    <TransitionProvider>
      <ErrorBoundary resetKey={user ? location.pathname : 'login'}>
        <LoginMorph />
        {!user ? (
          <LoginPage />
        ) : (
          <DashboardContainer>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/projetos" element={<ProjetosPage />} />
              <Route path="/projetos/:id" element={<ProjetoDetalhePage />} />
              <Route path="/agenda" element={<AgendaPage />} />
              <Route path="/usuarios" element={<UsuariosPage />} />
              <Route path="/orgaos" element={<OrgaosPage />} />
              <Route path="/contatos" element={<ContatosPage />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </DashboardContainer>
        )}
      </ErrorBoundary>
    </TransitionProvider>
  );
}

export default App;
