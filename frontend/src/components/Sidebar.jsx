import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  House,
  LockKeyhole,
  KeyRound,
  History,
  BookOpen,
  UserCheck,
  LogOut,
  RefreshCw,
  X,
  LogIn,
  UserPlus,
  Shield,
  Lock
} from 'lucide-react';
import StegoVaultLogo from './StegoVaultLogo';

export default function Sidebar({
  activePage,
  setActivePage,
  isOpen = false,
  onClose,
  isCollapsed = false,
  healthStatus = { connected: true, loading: false },
  onRefreshHealth,
  isMobile = false
}) {
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    setActivePage('home');
    if (onClose) onClose();
  };

  const navItems = [
    { id: 'home', label: 'Home', icon: House, requiresAuth: false },
    { id: 'encode', label: 'Hide Data', icon: LockKeyhole, requiresAuth: true },
    { id: 'decode', label: 'Extract Data', icon: KeyRound, requiresAuth: true },
    { id: 'history', label: 'History', icon: History, requiresAuth: true },
    { id: 'docs', label: 'Docs', icon: BookOpen, requiresAuth: false },
  ];

  const handleNavClick = (pageId) => {
    setActivePage(pageId);
    if (onClose) onClose();
  };

  return (
    <div
      className={`h-full min-h-screen flex flex-col bg-[#101F12] border-r border-[#3D5228] select-none ${
        isCollapsed && !isMobile ? 'w-[72px] px-2' : 'w-[260px] px-4'
      } py-4 transition-all duration-300 overflow-y-auto`}
    >
      {/* Top Branding & Navigation Area */}
      <div className="space-y-6">
        {/* Top Header: Logo + Wordmark */}
        <div className="flex items-center justify-between pb-4 border-b border-[#3D5228]/60">
          <button
            onClick={() => handleNavClick('home')}
            className="flex items-center space-x-3 text-left group cursor-pointer focus:outline-none min-w-0"
            title="StegoVault Home"
          >
            <StegoVaultLogo
              className="w-9 h-9 drop-shadow-[0_0_12px_rgba(212,168,63,0.3)] group-hover:scale-105 transition-transform duration-200 shrink-0"
            />
            {(!isCollapsed || isMobile) && (
              <div className="min-w-0">
                <div className="flex items-center space-x-1.5">
                  <span className="text-base font-black tracking-tight text-[#F5F3E8] truncate">
                    STEGO <span className="text-[#D4A83F]">VAULT</span>
                  </span>
                  <span className="text-[9px] font-mono text-[#D7D8C9] bg-[#162716] border border-[#3D5228] px-1 py-0.2 rounded shrink-0">
                    v1.1
                  </span>
                </div>
                <p className="text-[9px] font-mono tracking-wider uppercase text-[#D4A83F]/80 font-bold truncate">
                  SECURE IMAGE VAULT
                </p>
              </div>
            )}
          </button>

          {/* Close button for mobile drawer */}
          {isMobile && onClose && (
            <button
              onClick={onClose}
              aria-label="Close navigation"
              className="p-1.5 rounded-xl bg-[#162716] border border-[#3D5228] text-[#A8AD9B] hover:text-[#F5F3E8] hover:border-[#D4A83F] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Section */}
        <nav className="space-y-1" aria-label="Main Navigation">
          {(!isCollapsed || isMobile) && (
            <p className="px-2 text-[10px] font-mono tracking-wider uppercase text-[#A8AD9B] font-semibold mb-2">
              Navigation
            </p>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            const isProtected = item.requiresAuth && !user;

            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                title={isCollapsed && !isMobile ? `${item.label}${isProtected ? ' (Requires Login)' : ''}` : undefined}
                className={`w-full flex items-center ${
                  isCollapsed && !isMobile ? 'justify-center px-0 py-2.5' : 'space-x-3 px-3 py-2.5'
                } rounded-xl text-xs font-medium transition-all duration-150 cursor-pointer group relative ${
                  isActive
                    ? 'bg-[#1D321D] text-[#D4A83F] border border-[#D4A83F]/50 shadow-md shadow-black/30 font-semibold'
                    : 'text-[#D7D8C9] hover:text-[#F5F3E8] hover:bg-[#162716] border border-transparent hover:border-[#3D5228]'
                }`}
              >
                {/* Active Left Accent Pip */}
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-[#D4A83F] rounded-r" />
                )}

                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    isActive ? 'text-[#D4A83F]' : 'text-[#A8AD9B] group-hover:text-[#D4A83F]'
                  }`}
                />

                {(!isCollapsed || isMobile) && (
                  <div className="flex-1 flex items-center justify-between min-w-0">
                    <span className="truncate">{item.label}</span>
                    {isProtected && (
                      <Lock className="w-3 h-3 text-[#A8AD9B]/60 group-hover:text-[#D4A83F]/80 shrink-0 ml-1.5" />
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Flexible Spacer between navigation and bottom section */}
      <div className="flex-1 min-h-4" aria-hidden="true" />

      {/* Bottom Section: API Status & User Profile */}
      <div className="pt-4 border-t border-[#3D5228]/60 space-y-3 mt-auto">
        {/* API Status Block */}
        {(!isCollapsed || isMobile) ? (
          <div className="p-3 rounded-2xl bg-[#162716] border border-[#3D5228] space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="relative flex h-2 w-2">
                  {healthStatus.loading ? (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D4A83F] opacity-75" />
                  ) : healthStatus.connected ? (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#3E9B6B] opacity-75" />
                  ) : (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D65C5C] opacity-75" />
                  )}
                  <span
                    className={`relative inline-flex rounded-full h-2 w-2 ${
                      healthStatus.loading
                        ? 'bg-[#D4A83F]'
                        : healthStatus.connected
                        ? 'bg-[#3E9B6B]'
                        : 'bg-[#D65C5C]'
                    }`}
                  />
                </span>
                <span className="text-xs font-mono font-medium text-[#F5F3E8]">
                  {healthStatus.loading
                    ? 'Checking API...'
                    : healthStatus.connected
                    ? 'API Online'
                    : 'API Offline'}
                </span>
              </div>
              <button
                onClick={onRefreshHealth}
                disabled={healthStatus.loading}
                title="Refresh Backend Status"
                className="p-1 rounded-lg hover:bg-[#1D321D] text-[#A8AD9B] hover:text-[#F5F3E8] transition-colors disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${healthStatus.loading ? 'animate-spin text-[#D4A83F]' : ''}`}
                />
              </button>
            </div>
            {healthStatus.latency !== null && healthStatus.connected && (
              <div className="flex items-center justify-between text-[10px] font-mono text-[#A8AD9B] pt-1 border-t border-[#3D5228]/40">
                <span>Latency</span>
                <span className="text-[#3E9B6B]">{healthStatus.latency}ms</span>
              </div>
            )}
          </div>
        ) : (
          <div
            className="flex justify-center p-2 rounded-xl bg-[#162716] border border-[#3D5228]"
            title={healthStatus.connected ? 'API Online' : 'API Offline'}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                healthStatus.loading
                  ? 'bg-[#D4A83F] animate-pulse'
                  : healthStatus.connected
                  ? 'bg-[#3E9B6B]'
                  : 'bg-[#D65C5C]'
              }`}
            />
          </div>
        )}

        {/* User Profile / Auth Block */}
        {user ? (
          <div
            className={`p-3 rounded-2xl bg-[#162716] border border-[#3D5228] space-y-2.5 ${
              isCollapsed && !isMobile ? 'px-2 py-3' : ''
            }`}
          >
            {(!isCollapsed || isMobile) ? (
              <div className="flex items-center justify-between gap-2 min-w-0">
                <div className="flex items-center space-x-2 min-w-0">
                  <div className="w-7 h-7 rounded-xl bg-[#1D321D] border border-[#3D5228] flex items-center justify-center text-[#D4A83F] font-bold text-xs shrink-0">
                    {user.email ? user.email.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-semibold text-[#F5F3E8] truncate" title={user.email}>
                      {user.email}
                    </p>
                    <div className="flex items-center space-x-1.5">
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#3E9B6B]" />
                      <span className="text-[10px] text-[#3E9B6B] font-mono font-medium">
                        Authenticated
                      </span>
                    </div>
                  </div>
                </div>
                <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 bg-[#101F12] text-[#D4A83F] border border-[#3D5228] rounded font-bold shrink-0">
                  {user.role || 'USER'}
                </span>
              </div>
            ) : (
              <div
                className="w-8 h-8 mx-auto rounded-xl bg-[#1D321D] border border-[#3D5228] flex items-center justify-center text-[#D4A83F] font-bold text-xs"
                title={user.email}
              >
                {user.email ? user.email.charAt(0).toUpperCase() : 'U'}
              </div>
            )}

            {(!isCollapsed || isMobile) ? (
              <button
                onClick={handleLogout}
                className="w-full py-1.5 px-3 rounded-xl bg-[#101F12] hover:bg-rose-950/40 border border-[#3D5228] hover:border-rose-500/40 text-xs font-mono text-[#A8AD9B] hover:text-rose-300 flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                onClick={handleLogout}
                title="Sign Out"
                className="w-full p-2 rounded-xl bg-[#101F12] hover:bg-rose-950/40 border border-[#3D5228] hover:border-rose-500/40 text-[#A8AD9B] hover:text-rose-300 flex items-center justify-center transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : (
          <div
            className={`p-3 rounded-2xl bg-[#162716] border border-[#3D5228] space-y-2 ${
              isCollapsed && !isMobile ? 'px-2 py-3' : ''
            }`}
          >
            {(!isCollapsed || isMobile) ? (
              <>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 rounded-full bg-[#A8AD9B]" />
                  <span className="text-xs font-mono text-[#D7D8C9] font-medium">Guest Session</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => handleNavClick('login')}
                    className={`py-1.5 px-2 rounded-xl text-xs font-medium text-center border transition cursor-pointer ${
                      activePage === 'login'
                        ? 'bg-[#1D321D] text-[#D4A83F] border-[#D4A83F]/50 font-bold'
                        : 'bg-[#101F12] text-[#D7D8C9] border-[#3D5228] hover:text-[#F5F3E8] hover:border-[#D4A83F]/40'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => handleNavClick('register')}
                    className="py-1.5 px-2 rounded-xl text-xs font-semibold btn-gold text-center cursor-pointer shadow-sm shadow-black/20"
                  >
                    Register
                  </button>
                </div>
              </>
            ) : (
              <button
                onClick={() => handleNavClick('login')}
                title="Sign In"
                className="w-full p-2 rounded-xl bg-[#101F12] border border-[#3D5228] hover:border-[#D4A83F] text-[#D4A83F] flex items-center justify-center transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
