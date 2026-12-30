import React, { useState, useEffect } from 'react';
import TopBar from './components/TopBar';
import Sidebar from './components/Sidebar';
import HomePage from './pages/HomePage';
import EncodePage from './pages/EncodePage';
import DecodePage from './pages/DecodePage';
import AnalyzePage from './pages/AnalyzePage';
import HistoryPage from './pages/HistoryPage';
import AboutPage from './pages/AboutPage';
import DocsPage from './pages/DocsPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProtectedRoute from './components/ProtectedRoute';
import SplashScreen from './components/SplashScreen';
import BackgroundOrbs from './components/BackgroundOrbs';
import { AuthProvider } from './context/AuthContext';
import { apiService } from './services/api';
import StegoVaultLogo from './components/StegoVaultLogo';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);

  const getInitialPage = () => {
    try {
      const path = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
      if (['encode', 'decode', 'history', 'docs', 'login', 'register'].includes(path)) {
        return path;
      }
    } catch {
      // fallback
    }
    return 'home';
  };

  const [activePage, setActivePage] = useState(getInitialPage);

  const handlePageChange = (newPage) => {
    setActivePage(newPage);
    setIsMobileSidebarOpen(false);
    try {
      const targetPath = newPage === 'home' ? '/' : `/${newPage}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ page: newPage }, '', targetPath);
      }
    } catch {
      // browser history may be restricted in some environments
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      try {
        const path = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
        if (['encode', 'decode', 'history', 'docs', 'login', 'register'].includes(path)) {
          setActivePage(path);
        } else {
          setActivePage('home');
        }
      } catch {
        setActivePage('home');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Accessibility: close mobile drawer on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isMobileSidebarOpen) {
        setIsMobileSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileSidebarOpen]);

  const [healthStatus, setHealthStatus] = useState({
    loading: true,
    connected: false,
    latency: null,
    lastChecked: null,
    error: null,
  });

  const checkHealth = async () => {
    setHealthStatus(prev => ({ ...prev, loading: true, error: null }));
    try {
      const { data, latency } = await apiService.checkHealth();
      setHealthStatus({
        loading: false,
        connected: data?.status === 'ok',
        latency,
        lastChecked: new Date().toLocaleTimeString(),
        error: null,
      });
    } catch (err) {
      setHealthStatus({
        loading: false,
        connected: false,
        latency: null,
        lastChecked: new Date().toLocaleTimeString(),
        error: err.message || 'Offline',
      });
    }
  };

  useEffect(() => {
    checkHealth();
    // Periodic heartbeat every 45s
    const interval = setInterval(checkHealth, 45000);
    return () => clearInterval(interval);
  }, []);

  return (
    <AuthProvider>
      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}
      <div className="h-screen min-h-screen bg-[#142315] text-[#F5F3E8] flex font-sans selection:bg-[#D4A83F]/30 selection:text-[#FFFFFF] relative overflow-hidden">
        {/* Atmospheric Floating Ambient Gradients Background */}
        <BackgroundOrbs />

        {/* Mobile Off-Canvas Drawer Backdrop */}
        {isMobileSidebarOpen && (
          <div
            onClick={() => setIsMobileSidebarOpen(false)}
            aria-hidden="true"
            className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden transition-opacity duration-300"
          />
        )}

        {/* Mobile Off-Canvas Drawer */}
        <div
          className={`fixed inset-y-0 left-0 z-50 w-[270px] transform lg:hidden transition-transform duration-300 ease-in-out ${
            isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <Sidebar
            activePage={activePage}
            setActivePage={handlePageChange}
            isMobile={true}
            onClose={() => setIsMobileSidebarOpen(false)}
            healthStatus={healthStatus}
            onRefreshHealth={checkHealth}
          />
        </div>

        {/* Desktop Left Sidebar (Full Viewport Height) */}
        <aside className="hidden lg:flex shrink-0 h-screen min-h-screen z-20">
          <Sidebar
            activePage={activePage}
            setActivePage={handlePageChange}
            isCollapsed={isDesktopCollapsed}
            isMobile={false}
            healthStatus={healthStatus}
            onRefreshHealth={checkHealth}
          />
        </aside>

        {/* Main Area: Slim Top Bar + Independently Scrollable Page Content */}
        <div className="flex-1 flex flex-col min-w-0 h-screen min-h-screen relative z-10 overflow-hidden">
          {/* Slim Top Navigation Bar */}
          <TopBar
            activePage={activePage}
            setActivePage={handlePageChange}
            onToggleMobileSidebar={() => setIsMobileSidebarOpen(prev => !prev)}
            isMobileSidebarOpen={isMobileSidebarOpen}
            isDesktopCollapsed={isDesktopCollapsed}
            onToggleDesktopSidebar={() => setIsDesktopCollapsed(prev => !prev)}
            healthStatus={healthStatus}
            onRefreshHealth={checkHealth}
          />

          {/* Independently Scrollable Page Content Column */}
          <div className="flex-1 min-h-0 overflow-y-auto flex flex-col w-full">
            <main className="relative z-10 flex-1 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 w-full min-w-0">
              {activePage === 'home' && (
                <HomePage 
                  setActivePage={handlePageChange} 
                  healthStatus={healthStatus} 
                />
              )}

              {activePage === 'login' && (
                <LoginPage 
                  setActivePage={handlePageChange} 
                />
              )}

              {activePage === 'register' && (
                <RegisterPage 
                  setActivePage={handlePageChange} 
                />
              )}

              {activePage === 'encode' && (
                <ProtectedRoute setActivePage={handlePageChange} requiredPage="encode">
                  <EncodePage />
                </ProtectedRoute>
              )}

              {activePage === 'decode' && (
                <ProtectedRoute setActivePage={handlePageChange} requiredPage="decode">
                  <DecodePage />
                </ProtectedRoute>
              )}

              {activePage === 'analyze' && (
                <ProtectedRoute setActivePage={handlePageChange} requiredPage="analyze">
                  <AnalyzePage />
                </ProtectedRoute>
              )}

              {activePage === 'history' && (
                <ProtectedRoute setActivePage={handlePageChange} requiredPage="history">
                  <HistoryPage />
                </ProtectedRoute>
              )}

              {activePage === 'about' && <AboutPage setActivePage={handlePageChange} />}
              {activePage === 'docs' && <DocsPage />}
            </main>

            {/* Footer */}
            <footer className="relative z-10 border-t border-[#3D5228] bg-[#101F12]/95 backdrop-blur-md py-5 px-4 sm:px-6 lg:px-8 mt-auto w-full">
              <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between text-xs text-[#A8AD9B] gap-4 text-center sm:text-left">
                <div className="flex items-center space-x-2 flex-wrap justify-center sm:justify-start">
                  <StegoVaultLogo className="w-4 h-4 shrink-0" />
                  <span className="font-semibold text-[#F5F3E8]">STEGO VAULT</span>
                  <span>•</span>
                  <span>Academic Cybersecurity Research Platform</span>
                </div>

                <div className="flex items-center space-x-2 sm:space-x-4 font-mono text-[10px] sm:text-[11px] flex-wrap justify-center">
                  <span className="text-[#D7D8C9]">Auth: Argon2id + HttpOnly Cookies</span>
                  <span className="hidden sm:inline">•</span>
                  <span className="text-[#D7D8C9]">Security: AES-256-GCM + LSB</span>
                </div>
              </div>
            </footer>
          </div>
        </div>
      </div>
    </AuthProvider>
  );
}
