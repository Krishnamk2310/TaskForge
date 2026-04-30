import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, FolderKanban, CheckSquare, PlusCircle, LogOut, Layers } from 'lucide-react';

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  if (!user) return null;

  return (
    <nav className="sticky top-0 z-50 bg-[#0a0a0a] border-b border-neutral-800">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex justify-between items-center h-14">
          <div className="flex items-center space-x-6">
            {/* Logo */}
            <div className="flex items-center gap-2 pr-4 border-r border-neutral-800">
              <div className="w-6 h-6 bg-white rounded-md flex items-center justify-center">
                <Layers className="text-black" size={14} />
              </div>
              <span className="font-semibold text-white tracking-tight">TaskForge</span>
            </div>

            {/* Links */}
            <div className="flex space-x-1">
              <Link
              to="/"
              className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-2 text-sm font-medium ${
                isActive('/') ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/50'
              }`}
            >
              <LayoutDashboard size={16} />
              Dashboard
            </Link>
            <Link
              to="/projects"
              className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-2 text-sm font-medium ${
                isActive('/projects') ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/50'
              }`}
            >
              <FolderKanban size={16} />
              Projects
            </Link>
            <Link
              to="/tasks"
              className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-2 text-sm font-medium ${
                isActive('/tasks') ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/50'
              }`}
            >
              <CheckSquare size={16} />
              My Tasks
            </Link>
            {isAdmin && (
              <Link
                to="/projects/new"
                className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-2 text-sm font-medium ${
                  location.pathname.includes('/projects/new') ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/50'
                }`}
              >
                <PlusCircle size={16} />
                New Project
              </Link>
            )}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <span className="text-sm text-neutral-400">
              {user.name} <span className="text-neutral-600">({user.role})</span>
            </span>
            <button onClick={handleLogout} className="btn btn-secondary btn-sm flex items-center gap-2 text-neutral-400 hover:text-white border-none hover:bg-neutral-800">
              <LogOut size={14} />
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
