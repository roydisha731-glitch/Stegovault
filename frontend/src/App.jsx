import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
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
import { AuthProvider } from './context/AuthContext';
import { apiService } from './services/api';
import { Shield } from 'lucide-react';

export default function App() {
  const getInitialPage = () => {
    try {
      const path = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
      if (['encode', 'decode', 'analyze', 'history', 'about', 'docs', 'login', 'register'].includes(path)) {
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
        if (['encode', 'decode', 'analyze', 'history', 'about', 'docs', 'login', 'register'].includes(path)) {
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
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
        {/* Decorative Grid & Ambient Background */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-40 -left-40 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />
          <div className="absolute top-1/3 -right-40 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-10 left-1/3 w-96 h-96 bg-teal-500/5 rounded-full blur-3xl" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b12_1px,transparent_1px),linear-gradient(to_bottom,#1e293b12_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
        </div>

        {/* Top Navigation */}
        <Navbar
          activePage={activePage}
          setActivePage={handlePageChange}
          healthStatus={healthStatus}
          onRefreshHealth={checkHealth}
        />

        {/* Main Content Area */}
        <main className="relative z-10 flex-1 max-w-7xl mx-auto px-4 sm:px-6 py-6 w-full">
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
        <footer className="relative z-10 border-t border-slate-800/80 bg-slate-950/90 py-6 mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
            <div className="flex items-center space-x-2">
              <Shield className="w-4 h-4 text-cyan-500" />
              <span className="font-semibold text-slate-400">StegoVault</span>
              <span>•</span>
              <span>Academic Cybersecurity Research Platform</span>
            </div>

            <div className="flex items-center space-x-4 font-mono text-[11px]">
              <span className="text-slate-400">Auth: Argon2id + HttpOnly Cookies</span>
              <span>•</span>
              <span className="text-slate-400">Security: AES-256-GCM + LSB</span>
            </div>
          </div>
        </footer>
      </div>
    </AuthProvider>
  );
}
