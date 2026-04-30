import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { projectsAPI } from '../api';
import LoadingSpinner from '../components/LoadingSpinner';
import { FolderKanban, Users } from 'lucide-react';

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await projectsAPI.getAll();
      setProjects(res.data.projects);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this project?')) return;
    try {
      await projectsAPI.delete(id);
      setProjects(projects.filter(p => p.id !== id));
    } catch (err) {
      alert(err.response?.data?.error || 'Delete failed');
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold flex items-center gap-2">
          <FolderKanban className="text-neutral-400" />
          Projects
        </h1>
      </div>

      {error && (
        <div className="p-3 bg-red-500/10 text-red-400 rounded-lg border border-red-500/20 text-sm">
          {error}
        </div>
      )}

      {projects.length === 0 ? (
        <div className="card text-center py-12 flex flex-col items-center border-dashed">
          <FolderKanban size={48} className="text-neutral-600 mb-4" />
          <p className="text-neutral-400 mb-4">No projects yet.</p>
          <Link to="/projects/new" className="btn btn-primary">
            Create Your First Project
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map(project => (
            <div key={project.id} className="card hover:border-neutral-700 transition-colors bg-neutral-900/50">
              <div className="flex justify-between items-start mb-2">
                <Link to={`/projects/${project.id}`} className="text-lg font-medium text-white hover:text-neutral-300 transition-colors">
                  {project.name}
                </Link>
                <span className="text-xs font-medium text-neutral-400 bg-neutral-800 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Users size={12} />
                  {project.member_count}
                </span>
              </div>
              {project.description && (
                <p className="text-sm text-neutral-500 mb-4 line-clamp-2">
                  {project.description}
                </p>
              )}
              <p className="text-xs text-neutral-500 pt-3 mt-auto border-t border-neutral-800/50">
                Created by <span className="text-neutral-400">{project.creator_name}</span>
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
