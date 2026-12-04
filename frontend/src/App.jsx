import { Navigate, Route, Routes } from 'react-router-dom';
import DashboardContainer from './components/layout/DashboardContainer';
import { useAuth } from './context/AuthContext';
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

  if (!user) {
    return <LoginPage />;
  }

  return (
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
  );
}

export default App;
