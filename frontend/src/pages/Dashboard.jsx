import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { tasksAPI, projectsAPI } from '../api';
import LoadingSpinner from '../components/LoadingSpinner';
import { AlertCircle, FolderDot, LayoutDashboard, CalendarClock } from 'lucide-react';

export default function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [tasksRes, projectsRes] = await Promise.all([
        tasksAPI.getAll(),
        projectsAPI.getAll(),
      ]);
      setTasks(tasksRes.data.tasks);
      setProjects(projectsRes.data.projects);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  const overdueTasks = tasks.filter(t => t.overdue);

  // Use task counts from backend (project-level)
  const projectsWithStats = projects.map(p => ({
    ...p,
    task_count: parseInt(p.task_count) || 0,
    todo_count: parseInt(p.todo_count) || 0,
    in_progress_count: parseInt(p.in_progress_count) || 0,
    done_count: parseInt(p.done_count) || 0,
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold flex items-center gap-2">
        <LayoutDashboard className="text-neutral-400" />
        Dashboard
      </h1>

      {error && (
        <div className="p-3 bg-red-500/10 text-red-400 rounded-lg border border-red-500/20 text-sm">
          {error}
        </div>
      )}

      {/* My Tasks Section */}
      <section className="card">
        <h2 className="text-lg font-medium mb-4 flex items-center gap-2">
          <CalendarClock size={18} className="text-neutral-400" />
          My Tasks
        </h2>
        {tasks.length === 0 ? (
          <p className="text-slate-400">No tasks assigned to you yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-neutral-800 text-neutral-400 text-sm">
                  <th className="text-left py-2 font-medium">Title</th>
                  <th className="text-left py-2 font-medium">Project</th>
                  <th className="text-left py-2 font-medium">Due Date</th>
                  <th className="text-left py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map(task => (
                  <tr key={task.id} className="border-b border-neutral-800/50 hover:bg-neutral-800/30 transition-colors text-sm">
                    <td className="py-3">
                      <Link to={`/projects/${task.project_id}`} className="font-medium text-white hover:text-neutral-300 transition-colors">
                        {task.title}
                      </Link>
                      {task.description && (
                        <p className="text-xs text-neutral-500 truncate max-w-xs mt-0.5">
                          {task.description}
                        </p>
                      )}
                    </td>
                    <td className="py-3 text-neutral-300">{task.project_name}</td>
                    <td className={`py-3 ${task.overdue ? 'text-red-400 font-medium' : 'text-neutral-400'}`}>
                      {task.due_date ? new Date(task.due_date).toLocaleDateString() : '-'}
                    </td>
                    <td className="py-3">
                      <span className={`badge ${
                        task.status === 'todo' ? 'badge-todo' :
                        task.status === 'in-progress' ? 'badge-in-progress' :
                        'badge-done'
                      }`}>
                        {task.status}
                      </span>
                      {task.overdue && (
                        <span className="badge badge-overdue ml-1">OVERDUE</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Overdue Alert */}
      {overdueTasks.length > 0 && (
        <div className="p-4 bg-red-500/5 border border-red-500/20 rounded-lg">
          <h3 className="font-medium text-red-400 mb-3 flex items-center gap-2 text-sm">
            <AlertCircle size={16} />
            Overdue Tasks ({overdueTasks.length})
          </h3>
          <ul className="space-y-2">
            {overdueTasks.slice(0, 5).map(task => (
              <li key={task.id} className="text-red-400/80 text-sm flex items-center gap-2">
                <span className="w-1 h-1 rounded-full bg-red-500"></span>{task.title} - {task.project_name}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Project Overview */}
      <section className="card">
        <h2 className="text-lg font-medium mb-4 flex items-center gap-2">
          <FolderDot size={18} className="text-neutral-400" />
          Project Overview
        </h2>
        {projectsWithStats.length === 0 ? (
          <p className="text-neutral-500 text-sm">No projects yet.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projectsWithStats.map(project => (
              <div key={project.id} className="border border-neutral-800 bg-neutral-900/50 rounded-lg p-5 hover:border-neutral-700 transition-colors">
                <div className="flex justify-between items-start mb-2">
                  <Link
                    to={`/projects/${project.id}`}
                    className="font-medium text-white hover:text-neutral-300 transition-colors"
                  >
                    {project.name}
                  </Link>
                  <span className="text-xs font-medium text-neutral-400 bg-neutral-800 px-2 py-0.5 rounded-full">
                    {project.task_count} tasks
                  </span>
                </div>
                {project.description && (
                  <p className="text-xs text-neutral-500 mb-4 line-clamp-2">
                    {project.description}
                  </p>
                )}
                <div className="flex gap-2 text-sm">
                  <span className="badge badge-todo">Todo: {project.todo_count}</span>
                  <span className="badge badge-in-progress">In Progress: {project.in_progress_count}</span>
                  <span className="badge badge-done">Done: {project.done_count}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
