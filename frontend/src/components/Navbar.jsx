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

import StegoVaultLogo from './StegoVaultLogo';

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
    { id: 'history', label: 'History', icon: Activity },
    { id: 'docs', label: 'Docs', icon: BookOpen },
  ];

  const unauthenticatedNavItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'docs', label: 'Docs', icon: BookOpen },
    { id: 'login', label: 'Login', icon: LogIn },
    { id: 'register', label: 'Register', icon: UserPlus },
  ];

  const navItems = user ? authenticatedNavItems : unauthenticatedNavItems;

  return (
    <header className="relative z-20 border-b border-[#3D5228] bg-[#101F12]/95 backdrop-blur-md sticky top-0 transition-colors w-full">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-0 min-h-16 flex items-center justify-between gap-2 sm:gap-4 flex-wrap sm:flex-nowrap">
        {/* Brand */}
        <button 
          onClick={() => setActivePage('home')}
          className="flex items-center space-x-2 sm:space-x-3 text-left group cursor-pointer focus:outline-none min-w-0 flex-shrink"
        >
          <StegoVaultLogo 
            className="w-8 h-8 sm:w-9 sm:h-9 drop-shadow-[0_0_12px_rgba(212,168,63,0.3)] group-hover:scale-105 transition-transform duration-200 flex-shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center space-x-1.5 sm:space-x-2 flex-wrap">
              <span className="text-base sm:text-xl font-bold tracking-tight text-[#F5F3E8] truncate">
                STEGO <span className="text-[#D4A83F]">VAULT</span>
              </span>
              <span className="hidden md:inline-block text-[10px] font-mono text-[#D7D8C9] bg-[#162716] border border-[#3D5228] px-1.5 py-0.5 rounded shrink-0">
                v1.1 (Argon2id + AES)
              </span>
            </div>
            <p className="text-[9px] sm:text-[10px] text-[#D7D8C9]/80 tracking-wider uppercase font-mono truncate max-w-[210px] sm:max-w-none">
              Authenticated Image Steganography
            </p>
          </div>
        </button>

        {/* Navigation Tabs */}
        <nav className="hidden xl:flex items-center space-x-1 bg-[#162716] border border-[#3D5228] p-1 rounded-xl backdrop-blur-sm shrink-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActivePage(item.id)}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-[#1D321D] text-[#D4A83F] border border-[#D4A83F]/40 shadow-sm shadow-black/20 font-semibold'
                    : 'text-[#D7D8C9] hover:text-[#F5F3E8] hover:bg-white/[0.08]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#D4A83F]' : 'text-[#A8AD9B]'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* User Badge & Backend Indicator */}
        <div className="flex items-center space-x-1.5 sm:space-x-3 shrink-0 ml-auto sm:ml-0">
          {user ? (
            <div className="hidden sm:flex items-center space-x-2 bg-[#162716] border border-[#3D5228] px-2.5 py-1 rounded-xl text-xs backdrop-blur-sm max-w-[180px]">
              <UserCheck className="w-3.5 h-3.5 text-[#D4A83F] shrink-0" />
              <span className="text-[#F5F3E8] font-mono text-[11px] truncate" title={user.email}>
                {user.email}
              </span>
              <span className="text-[9px] uppercase font-mono px-1 py-0.2 bg-[#101F12] text-[#D4A83F] border border-[#3D5228] rounded font-bold shrink-0">
                {user.role}
              </span>
              <button
                onClick={handleLogout}
                title="Sign Out"
                className="ml-0.5 p-1 text-[#A8AD9B] hover:text-[#D65C5C] transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center space-x-2">
              <button
                onClick={() => setActivePage('login')}
                className="px-3 py-1.5 rounded-xl text-xs font-medium text-[#D7D8C9] hover:text-[#F5F3E8] bg-[#162716] border border-[#3D5228] hover:border-[#D4A83F] transition cursor-pointer"
              >
                Login
              </button>
              <button
                onClick={() => setActivePage('register')}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold btn-gold cursor-pointer"
              >
                Register
              </button>
            </div>
          )}

          {/* Health Status Indicator */}
          <div className="flex items-center space-x-1.5 sm:space-x-2 px-2 sm:px-2.5 py-1 rounded-full bg-[#162716] border border-[#3D5228] text-xs backdrop-blur-sm shrink-0">
            <span className="relative flex h-2 w-2">
              {healthStatus.loading ? (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D4A83F] opacity-75"></span>
              ) : healthStatus.connected ? (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#3E9B6B] opacity-75"></span>
              ) : (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D65C5C] opacity-75"></span>
              )}
              <span className={`relative inline-flex rounded-full h-2 w-2 ${
                healthStatus.loading 
                  ? 'bg-[#D4A83F]' 
                  : healthStatus.connected 
                  ? 'bg-[#3E9B6B]' 
                  : 'bg-[#D65C5C]'
              }`}></span>
            </span>
            <span className="text-[#A8AD9B] text-[10px] sm:text-[11px] hidden md:inline">API:</span>
            <span className={`font-mono text-[10px] sm:text-[11px] font-medium ${
              healthStatus.loading 
                ? 'text-[#D4A83F]' 
                : healthStatus.connected 
                ? 'text-[#3E9B6B]' 
                : 'text-[#D65C5C]'
            }`}>
              {healthStatus.loading ? 'Checking' : healthStatus.connected ? 'Online' : 'Offline'}
            </span>
          </div>

          <button
            onClick={onRefreshHealth}
            disabled={healthStatus.loading}
            title="Ping Backend API"
            className="p-1.5 rounded-xl bg-[#162716] border border-[#3D5228] hover:border-[#D4A83F]/50 hover:text-[#F5F3E8] transition-colors disabled:opacity-50 cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${healthStatus.loading ? 'animate-spin text-[#F5F3E8]' : 'text-[#A8AD9B]'}`} />
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Navigation Bar */}
      <div className="xl:hidden border-t border-[#3D5228] bg-[#101F12]/95 px-2 py-1.5 flex items-center justify-around overflow-x-auto gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`flex flex-col items-center py-1 px-2.5 rounded-lg text-[10px] font-medium transition cursor-pointer shrink-0 min-w-[50px] ${
                isActive 
                  ? 'text-[#D4A83F] bg-[#1D321D] border border-[#D4A83F]/40 font-semibold' 
                  : 'text-[#D7D8C9] hover:text-[#F5F3E8]'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="truncate max-w-[64px]">{item.label}</span>
            </button>
          );
        })}
        {user && (
          <button
            onClick={handleLogout}
            className="flex flex-col items-center py-1 px-2.5 rounded-lg text-[10px] font-medium text-[#D65C5C] hover:text-rose-300 transition cursor-pointer shrink-0 min-w-[50px]"
          >
            <LogOut className="w-4 h-4 mb-0.5" />
            <span>Logout</span>
          </button>
        )}
      </div>
    </header>
  );
}
