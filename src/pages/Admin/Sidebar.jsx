import React from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  FolderOpen,
  Users,
  UserCog,
  FileText,
  BarChart3,
  LogOut,
  ChevronRight,
  FormInput,
  PenSquare,
  Layers,
  CreditCard
} from 'lucide-react';
import logo from '../../assets/logo.jpg';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'projects', label: 'My Projects', icon: FolderKanban },
  // NEW: Pre-built Educational & Business projects with selectable questions
  { key: 'existing-projects', label: 'Existing Projects', icon: FolderOpen },
  { key: 'templates', label: 'Templates', icon: Layers },
  { key: 'dynamic-forms', label: 'Survey Forms (Builder)', icon: FormInput },
  { key: 'form-responses', label: 'Form Responses', icon: FileText },
  // NEW: Admin creates Team Leads here; Leads then create their own Team Members
  { key: 'team-leads', label: 'Team Leads', icon: UserCog },
  { key: 'team', label: 'Team Members', icon: Users },
  { key: 'entries', label: 'All Entries', icon: FileText },
  { key: 'reports', label: 'Reports', icon: BarChart3 },
];

export default function Sidebar({ active, onChange, user, onLogout }) {
  return (
    <div className="w-64 max-w-full h-dvh md:h-full md:min-h-dvh bg-gradient-to-b from-blue-900 to-blue-800 flex flex-col shadow-xl">
      {/* Logo Section */}
      <div className="p-6 border-b border-indigo-700/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-lg p-1.5">
            <img src={logo} alt="DUNAMIS logo" className="w-full h-full object-contain" />
          </div>
          <div>
            <h1 className="text-white font-bold text-lg tracking-tight">DUNAMIS</h1>
            <p className="text-indigo-200 text-xs">GeoSurvey Platform · Admin</p>
          </div>
        </div>
      </div>

      {/* Entry — quick access to fill a survey for an assigned project */}
      <div className="px-4 pt-4">
        <Link
          to="/entry"
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all duration-200 border border-white/20"
        >
          <PenSquare className="w-5 h-5" />
          <span className="text-sm font-semibold">New Entry</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 mt-2 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              onClick={() => onChange(item.key)}
              className={`
                w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group
                ${isActive
                  ? 'bg-white text-indigo-900 shadow-lg shadow-black/20'
                  : 'text-indigo-100 hover:bg-white/10 hover:text-white'
                }
              `}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-indigo-900' : 'text-indigo-200 group-hover:text-white'}`} />
              <span className="text-sm font-medium">{item.label}</span>
              {isActive && (
                <ChevronRight className="w-4 h-4 ml-auto text-indigo-900" />
              )}
            </button>
          );
        })}
      </nav>

      {/* User Profile Section */}
      <div className="p-4 border-t border-white/10 mt-auto">
        <div className="flex items-center gap-3 mb-4 p-2 rounded-xl bg-white/5">
          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-md">
            <span className="text-indigo-900 font-semibold text-sm">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm font-medium truncate">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-indigo-200 text-xs">Administrator</p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-all duration-200 border border-white/20"
        >
          <LogOut className="w-4 h-4" />
          <span className="text-sm font-medium">Sign Out</span>
        </button>
      </div>
    </div>
  );
}