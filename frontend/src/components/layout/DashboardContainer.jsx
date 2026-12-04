import styled from "styled-components";
import NavSection from "./NavSection";

const Layout = styled.div`
  display: flex;
  min-height: 100vh;
  width: 100%;
  background-color: var(--bg-app);

  @media (max-width: 768px) {
    flex-direction: column;
  }
`;

const MainContent = styled.main`
  flex: 1;
  min-width: 0;
  padding: 28px 36px;

  @media (max-width: 768px) {
    padding: 18px 14px calc(84px + env(safe-area-inset-bottom));
  }
`;

export default function DashboardContainer({ children }) {
  return (
    <Layout>
      <NavSection />
      <MainContent>{children}</MainContent>
    </Layout>
  );
}
