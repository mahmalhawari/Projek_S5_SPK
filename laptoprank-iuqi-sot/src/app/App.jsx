import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from '../lib/authContext.jsx';
import { LaptopProvider, useLaptop } from '../lib/laptopContext.jsx';
import { Sidebar } from '../components/layout/Sidebar.jsx';
import { Topbar } from '../components/layout/Topbar.jsx';
import { UserNavbar } from '../components/layout/UserNavbar.jsx';
import { UserFooter } from '../components/layout/UserFooter.jsx';
import { UserHome } from '../pages/user/UserHome.jsx';
import { UserDetail } from '../pages/user/UserDetail.jsx';
import { UserCompare } from '../pages/user/UserCompare.jsx';
import { Catalog } from '../pages/Catalog.jsx';
import { CriteriaWeights } from '../pages/CriteriaWeights.jsx';
import { SawCalculation } from '../pages/SawCalculation.jsx';
import { Ranking } from '../pages/Ranking.jsx';
import { MethodSaw } from '../pages/MethodSaw.jsx';
import { About } from '../pages/About.jsx';
import { AdminLogin } from '../pages/admin/AdminLogin.jsx';
import { AdminDashboard } from '../pages/admin/AdminDashboard.jsx';
import { AdminLaptopList } from '../pages/admin/AdminLaptopList.jsx';
import { AdminLaptopForm } from '../pages/admin/AdminLaptopForm.jsx';
import { AdminCriteria } from '../pages/admin/AdminCriteria.jsx';
import { AdminWeights } from '../pages/admin/AdminWeights.jsx';
import { AdminCalculation } from '../pages/admin/AdminCalculation.jsx';
import { AdminRanking } from '../pages/admin/AdminRanking.jsx';
import { AdminReport } from '../pages/admin/AdminReport.jsx';
import { AdminDetail } from '../pages/admin/AdminDetail.jsx';
import { Icon } from '../components/common/Icons.jsx';

function BackendStatusBanner() {
  const { loading, refreshing, apiError, refreshData } = useLaptop();

  if (loading) {
    return (
      <div
        className="alert-box alert-info"
        role="status"
        style={{ margin: '16px auto 0', maxWidth: '1240px', width: 'calc(100% - 32px)' }}
      >
        <Icon name="calculator" size={18} style={{ flexShrink: 0 }} />
        <span>Memuat data laptop, kriteria, bobot, dan pemeringkatan dari server backend...</span>
      </div>
    );
  }

  if (apiError) {
    return (
      <div
        className="alert-box alert-danger"
        role="alert"
        style={{
          margin: '16px auto 0',
          maxWidth: '1240px',
          width: 'calc(100% - 32px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Icon name="alert" size={18} style={{ flexShrink: 0 }} />
          <div>
            <strong>Koneksi Backend Bermasalah</strong>
            <div style={{ fontSize: '0.84rem' }}>{apiError}</div>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => refreshData()}
          disabled={refreshing}
        >
          <Icon name="reset" size={14} />
          <span>{refreshing ? 'Menghubungkan...' : 'Coba Lagi'}</span>
        </button>
      </div>
    );
  }

  return null;
}

function AppContent() {
  const [surface, setSurface] = useState(() => window.location.pathname.startsWith('/admin') ? 'admin' : 'user');
  const [userTab, setUserTab] = useState('home');
  const [adminTab, setAdminTab] = useState('dashboard');
  const [editLaptopId, setEditLaptopId] = useState(null);
  const [isSidebarOpen, setSidebarOpen] = useState(false);

  const { isLoggedIn, logout, requireLogin } = useAuth();
  const {
    laptops, sawResult, weights, updateWeights, handleResetWeights,
    selectedLaptopId, setSelectedLaptopId, refreshData,
    loading, apiError
  } = useLaptop();

  useEffect(() => {
    const syncSurface = () => {
      const goingToAdmin = window.location.pathname.startsWith('/admin');
      if (goingToAdmin) requireLogin();
      else logout();
      setSurface(goingToAdmin ? 'admin' : 'user');
    };
    const handlePageShow = event => {
      if (event.persisted && window.location.pathname.startsWith('/admin')) {
        requireLogin();
        setSurface('admin');
      }
    };
    window.addEventListener('popstate', syncSurface);
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('popstate', syncSurface);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [logout, requireLogin]);

  function switchSurface(nextSurface) {
    if (surface === 'admin' && nextSurface === 'user') logout();
    const nextPath = nextSurface === 'admin' ? '/admin' : '/';
    window.history.pushState(null, '', nextPath);
    setSurface(nextSurface);
    setSelectedLaptopId(null);
    setEditLaptopId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function navigateUser(tab) {
    setUserTab(tab === 'ranking' ? 'recommendations' : tab);
    setSelectedLaptopId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function navigateAdmin(tab) {
    setAdminTab(tab);
    setSelectedLaptopId(null);
    setEditLaptopId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (surface === 'admin') {
      if (!isLoggedIn) {
        return (
        <AdminLogin
          onLoginSuccess={() => refreshData({ silent: true })}
          onBackToUser={() => switchSurface('user')}
        />
        );
      }

      let page;
      if (selectedLaptopId) {
        page = <AdminDetail laptopId={selectedLaptopId} onBack={() => setSelectedLaptopId(null)} onNavigate={navigateAdmin} />;
      } else if (adminTab === 'laptop-list' && editLaptopId !== null) {
        page = <AdminLaptopForm laptopId={editLaptopId === 'new' ? null : editLaptopId} onBack={() => setEditLaptopId(null)} />;
      } else {
        switch (adminTab) {
          case 'laptop-list':
            page = <AdminLaptopList onNavigate={navigateAdmin} onEditLaptop={id => setEditLaptopId(id)} onAddLaptop={() => setEditLaptopId('new')} />;
            break;
          case 'criteria': page = <AdminCriteria onNavigate={navigateAdmin} />; break;
          case 'weights': page = <AdminWeights onNavigate={navigateAdmin} />; break;
          case 'calculation': page = <AdminCalculation onNavigate={navigateAdmin} />; break;
          case 'ranking': page = <AdminRanking onNavigate={navigateAdmin} onSelectLaptop={setSelectedLaptopId} />; break;
          case 'report': page = <AdminReport onNavigate={navigateAdmin} />; break;
          case 'dashboard':
          default: page = <AdminDashboard onNavigate={navigateAdmin} />;
        }
      }

      return (
        <div className="app-container">
          <Sidebar currentTab={adminTab} onSelectTab={navigateAdmin} isOpen={isSidebarOpen} onClose={() => setSidebarOpen(false)} onLogout={logout} />
          <div className="main-wrapper">
            <Topbar
              currentTab={adminTab}
              onOpenMenu={() => setSidebarOpen(true)}
              onSwitchToUser={() => switchSurface('user')}
              selectedLaptopId={selectedLaptopId}
              onClearSelectedLaptop={() => setSelectedLaptopId(null)}
            />
            <BackendStatusBanner />
            <main id="main-content" tabIndex="-1">{page}</main>
          </div>
        </div>
      );
    }

    let page;
    if (selectedLaptopId) {
      page = <UserDetail laptopId={selectedLaptopId} onBack={() => setSelectedLaptopId(null)} />;
    } else {
      switch (userTab) {
        case 'catalog':
          page = (
            <Catalog
              alternatives={laptops}
              sawResult={sawResult}
              onSelectLaptop={setSelectedLaptopId}
              onNavigate={navigateUser}
              loading={loading}
              apiError={apiError}
              onRetry={() => refreshData()}
            />
          );
          break;
        case 'compare':
          page = <UserCompare onNavigate={navigateUser} onSelectLaptop={setSelectedLaptopId} />;
          break;
        case 'criteria':
          page = (
            <CriteriaWeights
              weights={weights}
              onWeightChange={updateWeights}
              onResetWeights={handleResetWeights}
              onNavigate={navigateUser}
            />
          );
          break;
        case 'calculation':
          page = <SawCalculation sawResult={sawResult} onNavigate={navigateUser} />;
          break;
        case 'recommendations':
          page = (
            <Ranking
              sawResult={sawResult}
              onSelectLaptop={setSelectedLaptopId}
              onNavigate={navigateUser}
              loading={loading}
            />
          );
          break;
        case 'method': page = <MethodSaw onNavigate={navigateUser} />; break;
        case 'about': page = <About />; break;
        case 'home':
        default: page = <UserHome onNavigate={navigateUser} onSelectLaptop={setSelectedLaptopId} />;
      }
    }

    return (
      <div className="user-layout">
        <UserNavbar currentTab={userTab} onSelectTab={navigateUser} onSwitchToAdmin={() => switchSurface('admin')} />
        <BackendStatusBanner />
        <main className="user-main-content" id="main-content" tabIndex="-1">{page}</main>
        <UserFooter onNavigate={navigateUser} onSwitchToAdmin={() => switchSurface('admin')} />
      </div>
    );
  }

  export function App() {
    return (
      <AuthProvider>
        <LaptopProvider>
          <AppContent />
        </LaptopProvider>
      </AuthProvider>
    );
  }

  export default App;
