import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Menu,
  PanelLeftClose,
  PanelLeft,
  RefreshCw,
  LogOut,
  UserCheck,
  ChevronRight,
  LogIn
} from 'lucide-react';
import StegoVaultLogo from './StegoVaultLogo';

const PAGE_METADATA = {
  home: { title: 'Overview', category: 'Platform' },
  encode: { title: 'Hide Data', category: 'Encoding Engine' },
  decode: { title: 'Extract Data', category: 'Decoding Engine' },
  analyze: { title: 'Carrier Analysis', category: 'Steganalysis' },
  history: { title: 'Operation History', category: 'Audit Trail' },
  about: { title: 'System Architecture', category: 'Specifications' },
  docs: { title: 'Documentation', category: 'Manual' },
  login: { title: 'Sign In', category: 'Authentication' },
  register: { title: 'Create Account', category: 'Authentication' },
};

export default function TopBar({
  activePage,
  setActivePage,
  onToggleMobileSidebar,
  isMobileSidebarOpen,
  isDesktopCollapsed,
  onToggleDesktopSidebar,
  healthStatus,
  onRefreshHealth
}) {
  const { user, logout } = useAuth();
  const pageMeta = PAGE_METADATA[activePage] || { title: 'Dashboard', category: 'System' };

  const handleLogout = async () => {
    await logout();
    setActivePage('home');
  };

  return (
    <header className="sticky top-0 z-30 h-14 bg-[#101F12]/95 backdrop-blur-md border-b border-[#3D5228] px-3 sm:px-6 flex items-center justify-between transition-colors w-full">
      {/* Left: Hamburger Button & Page Breadcrumb */}
      <div className="flex items-center space-x-3 sm:space-x-4 min-w-0">
        {/* Mobile Hamburger Button */}
        <button
          onClick={onToggleMobileSidebar}
          aria-label={isMobileSidebarOpen ? 'Close navigation' : 'Open navigation'}
          title="Toggle Navigation Menu"
          className="lg:hidden p-2 rounded-xl bg-[#162716] border border-[#3D5228] text-[#F5F3E8] hover:border-[#D4A83F] hover:text-[#D4A83F] transition-colors cursor-pointer shrink-0"
        >
          <Menu className="w-4 h-4" />
        </button>

        {/* Desktop Sidebar Collapse Toggle */}
        <button
          onClick={onToggleDesktopSidebar}
          aria-label={isDesktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={isDesktopCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          className="hidden lg:flex p-2 rounded-xl bg-[#162716] border border-[#3D5228] text-[#A8AD9B] hover:text-[#F5F3E8] hover:border-[#D4A83F] transition-colors cursor-pointer shrink-0"
        >
          {isDesktopCollapsed ? (
            <PanelLeft className="w-4 h-4 text-[#D4A83F]" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>

        {/* Mobile Branding (visible on smaller screens when sidebar is hidden) */}
        <div className="lg:hidden flex items-center space-x-2 shrink-0">
          <StegoVaultLogo className="w-6 h-6 sm:w-7 sm:h-7 drop-shadow-[0_0_10px_rgba(212,168,63,0.25)] shrink-0" />
          <span className="text-xs sm:text-sm font-black tracking-tight text-[#F5F3E8] whitespace-nowrap shrink-0">
            STEGO <span className="text-[#D4A83F]">VAULT</span>
          </span>
          <span className="hidden sm:inline text-[#3D5228]">/</span>
          <span className="hidden sm:inline text-xs font-mono font-bold text-[#D4A83F] truncate max-w-[140px]">
            {pageMeta.title}
          </span>
        </div>

        {/* Desktop Breadcrumb Hierarchy */}
        <div className="hidden lg:flex items-center space-x-2 text-xs font-mono min-w-0">
          <button
            onClick={() => setActivePage('home')}
            className="text-[#D7D8C9] hover:text-[#F5F3E8] transition-colors cursor-pointer font-bold flex items-center space-x-1.5"
          >
            <StegoVaultLogo className="w-4 h-4 shrink-0" />
            <span>StegoVault</span>
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-[#3D5228] shrink-0" />
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#162716] border border-[#3D5228] text-[#A8AD9B] uppercase tracking-wider font-semibold">
            {pageMeta.category}
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-[#3D5228] shrink-0" />
          <span className="text-[#D4A83F] font-bold truncate">
            {pageMeta.title}
          </span>
        </div>
      </div>

      {/* Right: API Health & Quick User Session Indicator */}
      <div className="flex items-center space-x-1.5 sm:space-x-3 shrink-0">
        {/* Compact API Health Badge */}
        <div className="flex items-center space-x-1 sm:space-x-1.5 px-2 sm:px-2.5 py-1 rounded-full bg-[#162716] border border-[#3D5228] text-xs backdrop-blur-sm shrink-0">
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
          <span className="text-[#A8AD9B] text-[10px] hidden md:inline">API:</span>
          <span
            className={`font-mono text-[10px] sm:text-[11px] font-semibold ${
              healthStatus.loading
                ? 'text-[#D4A83F]'
                : healthStatus.connected
                ? 'text-[#3E9B6B]'
                : 'text-[#D65C5C]'
            }`}
          >
            {healthStatus.loading ? '...' : healthStatus.connected ? 'Online' : 'Offline'}
          </span>
          <button
            onClick={onRefreshHealth}
            disabled={healthStatus.loading}
            title="Refresh API Connection"
            className="hidden sm:inline-block p-0.5 text-[#A8AD9B] hover:text-[#F5F3E8] transition-colors disabled:opacity-50 cursor-pointer ml-0.5"
          >
            <RefreshCw
              className={`w-3 h-3 ${healthStatus.loading ? 'animate-spin text-[#D4A83F]' : ''}`}
            />
          </button>
        </div>

        {/* User Status / Quick Actions */}
        {user ? (
          <div className="flex items-center space-x-1.5 sm:space-x-2 bg-[#162716] border border-[#3D5228] px-2 sm:px-2.5 py-1 rounded-xl text-xs shrink-0">
            <UserCheck className="w-3.5 h-3.5 text-[#D4A83F] shrink-0" />
            <span
              className="text-[#F5F3E8] font-mono text-[11px] truncate max-w-[90px] sm:max-w-[130px] hidden md:inline"
              title={user.email}
            >
              {user.email}
            </span>
            <span className="text-[9px] uppercase font-mono px-1 py-0.2 bg-[#101F12] text-[#D4A83F] border border-[#3D5228] rounded font-bold shrink-0">
              {user.role || 'USER'}
            </span>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-0.5 text-[#A8AD9B] hover:text-[#D65C5C] transition cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center space-x-1.5 shrink-0">
            <button
              onClick={() => setActivePage('login')}
              className="px-2 sm:px-3 py-1 rounded-xl text-xs font-medium text-[#D7D8C9] hover:text-[#F5F3E8] bg-[#162716] border border-[#3D5228] hover:border-[#D4A83F] transition cursor-pointer"
            >
              Login
            </button>
            <button
              onClick={() => setActivePage('register')}
              className="hidden sm:inline-block px-3 py-1 rounded-xl text-xs font-semibold btn-gold cursor-pointer"
            >
              Register
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
