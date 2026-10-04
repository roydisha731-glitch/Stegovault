import React from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Shield, 
  Lock, 
  Unlock, 
  Search, 
  Info, 
  BookOpen,
  Home, 
  RefreshCw,
  LogOut,
  UserCheck,
  LogIn,
  UserPlus,
  Activity
} from 'lucide-react';

export default function Navbar({ activePage, setActivePage, healthStatus, onRefreshHealth }) {
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    setActivePage('home');
  };

  const authenticatedNavItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'encode', label: 'Hide Data', icon: Lock },
    { id: 'decode', label: 'Extract Data', icon: Unlock },
    { id: 'analyze', label: 'Analyze', icon: Search },
    { id: 'history', label: 'History', icon: Activity },
    { id: 'about', label: 'About', icon: Info },
    { id: 'docs', label: 'Docs', icon: BookOpen },
  ];

  const unauthenticatedNavItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'about', label: 'About', icon: Info },
    { id: 'docs', label: 'Docs', icon: BookOpen },
    { id: 'login', label: 'Login', icon: LogIn },
    { id: 'register', label: 'Register', icon: UserPlus },
  ];

  const navItems = user ? authenticatedNavItems : unauthenticatedNavItems;

  return (
    <header className="relative z-20 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Brand */}
        <button 
          onClick={() => setActivePage('home')}
          className="flex items-center space-x-3 text-left group cursor-pointer focus:outline-none"
        >
          <div className="h-10 w-10 rounded-lg bg-gradient-to-tr from-cyan-600 to-emerald-500 p-0.5 shadow-lg shadow-cyan-500/20 flex items-center justify-center group-hover:scale-105 transition-transform">
            <div className="w-full h-full bg-slate-950 rounded-[7px] flex items-center justify-center">
              <Shield className="w-5 h-5 text-cyan-400 group-hover:text-cyan-300 transition-colors" />
            </div>
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 bg-clip-text text-transparent">
                StegoVault
              </span>
              <span className="hidden md:inline-block text-[10px] font-mono text-cyan-400/90 bg-cyan-950/70 border border-cyan-800/50 px-1.5 py-0.5 rounded">
                v1.1 (Argon2id + AES)
              </span>
            </div>
            <p className="text-[10px] text-slate-400 hidden sm:block tracking-wide uppercase font-mono">
              Authenticated Image Steganography
            </p>
          </div>
        </button>

        {/* Navigation Tabs */}
        <nav className="hidden lg:flex items-center space-x-1 bg-slate-900/80 border border-slate-800/90 p-1 rounded-xl">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActivePage(item.id)}
                className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-500/20 to-teal-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* User Badge & Backend Indicator */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {user ? (
            <div className="hidden sm:flex items-center space-x-2 bg-slate-900/90 border border-slate-800/90 px-3 py-1 rounded-xl text-xs">
              <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="text-slate-200 font-mono text-[11px] max-w-[120px] truncate" title={user.email}>
                {user.email}
              </span>
              <span className="text-[9px] uppercase font-mono px-1 py-0.2 bg-emerald-950 text-emerald-300 border border-emerald-800/50 rounded">
                {user.role}
              </span>
              <button
                onClick={handleLogout}
                title="Sign Out"
                className="ml-1 p-1 text-slate-400 hover:text-red-400 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center space-x-1.5">
              <button
                onClick={() => setActivePage('login')}
                className="px-3 py-1 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-slate-900 border border-slate-800 hover:border-cyan-500/40 transition cursor-pointer"
              >
                Login
              </button>
              <button
                onClick={() => setActivePage('register')}
                className="px-3 py-1 rounded-lg text-xs font-semibold text-slate-950 bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 transition cursor-pointer"
              >
                Register
              </button>
            </div>
          )}

          {/* Health Status Indicator */}
          <div className="flex items-center space-x-2 px-2.5 py-1 rounded-full bg-slate-900/90 border border-slate-800 text-xs">
            <span className="relative flex h-2 w-2">
              {healthStatus.loading ? (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              ) : healthStatus.connected ? (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              ) : (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              )}
              <span className={`relative inline-flex rounded-full h-2 w-2 ${
                healthStatus.loading 
                  ? 'bg-amber-500' 
                  : healthStatus.connected 
                  ? 'bg-emerald-500' 
                  : 'bg-red-500'
              }`}></span>
            </span>
            <span className="text-slate-400 text-[11px] hidden sm:inline">API:</span>
            <span className={`font-mono text-[11px] font-medium ${
              healthStatus.loading 
                ? 'text-amber-400' 
                : healthStatus.connected 
                ? 'text-emerald-400' 
                : 'text-red-400'
            }`}>
              {healthStatus.loading ? 'Checking' : healthStatus.connected ? 'Online' : 'Offline'}
            </span>
          </div>

          <button
            onClick={onRefreshHealth}
            disabled={healthStatus.loading}
            title="Ping Backend API"
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-cyan-500/50 hover:text-cyan-400 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${healthStatus.loading ? 'animate-spin text-cyan-400' : 'text-slate-400'}`} />
          </button>
        </div>
      </div>

      {/* Mobile Navigation Bar */}
      <div className="lg:hidden border-t border-slate-800/80 bg-slate-950/95 px-2 py-1.5 flex items-center justify-around overflow-x-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`flex flex-col items-center py-1 px-2 rounded-lg text-[10px] font-medium transition cursor-pointer shrink-0 ${
                isActive ? 'text-cyan-400 bg-cyan-950/40 border border-cyan-800/40' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
        {user && (
          <button
            onClick={handleLogout}
            className="flex flex-col items-center py-1 px-2 rounded-lg text-[10px] font-medium text-red-400 hover:text-red-300 transition cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4 mb-0.5" />
            <span>Logout</span>
          </button>
        )}
      </div>
    </header>
  );
}
