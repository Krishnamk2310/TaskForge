import { useState, useEffect, useContext } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { tasksAPI, projectsAPI } from '../api';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { CheckSquare, Filter, Plus } from 'lucide-react';

export default function Tasks() {
  const [searchParams] = useSearchParams();
  const initialProjectId = searchParams.get('project') || '';

  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [project, setProject] = useState(null);
  const [selectedProjectId, setSelectedProjectId] = useState(initialProjectId);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createLoading, setCreateLoading] = useState(false);

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    if (selectedProjectId) {
      fetchTasks(selectedProjectId);
      fetchProject(selectedProjectId);
    } else {
      fetchMyTasks();
    }
  }, [selectedProjectId]);

  const fetchProjects = async () => {
    try {
      const res = await projectsAPI.getAll();
      setProjects(res.data.projects);
    } catch (err) {
      console.error('Failed to fetch projects', err);
    }
  };

  const fetchProject = async (projectId) => {
    try {
      const res = await projectsAPI.getOne(projectId);
      setProject(res.data.project);
    } catch (err) {
      console.error('Failed to fetch project', err);
    }
  };

  const fetchTasks = async (projectId) => {
    setLoading(true);
    try {
      const res = await tasksAPI.getByProject(projectId);
      setTasks(res.data.tasks);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const fetchMyTasks = async () => {
    setLoading(true);
    try {
      const res = await tasksAPI.getAll();
      setTasks(res.data.tasks);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    setCreateLoading(true);

    const formData = new FormData(e.target);
    const data = {
      title: formData.get('title'),
      description: formData.get('description'),
      project_id: selectedProjectId,
      assigned_to: formData.get('assigned_to') || null,
      due_date: formData.get('due_date') || null,
    };

    try {
      const res = await tasksAPI.create(data);
      setTasks([res.data.task, ...tasks]);
      setShowCreateForm(false);
      e.target.reset();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to create task');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const res = await tasksAPI.updateStatus(taskId, newStatus);
      setTasks(tasks.map(t => t.id === taskId ? res.data.task : t));
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update status');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold flex items-center gap-2">
          <CheckSquare className="text-neutral-400" />
          {selectedProjectId ? 'Project Tasks' : 'My Tasks'}
        </h1>
        {selectedProjectId && (
          <button
            onClick={() => setShowCreateForm(true)}
            className="btn btn-primary"
          >
            <Plus size={16} />
            Add Task
          </button>
        )}
      </div>

      {/* Project Filter */}
      <div className="flex items-center gap-3">
        <Filter size={16} className="text-neutral-500" />
        <label className="text-sm font-medium text-neutral-400">Filter:</label>
        <select
          value={selectedProjectId}
          onChange={(e) => setSelectedProjectId(e.target.value)}
          className="input w-auto"
        >
          <option value="">All my tasks</option>
          {projects.map(p => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      {/* Create Task Form */}
      {showCreateForm && selectedProjectId && (
        <div className="card border-neutral-700 bg-neutral-900/50">
          <h2 className="text-lg font-medium mb-4 text-white">Create New Task</h2>
          <form onSubmit={handleCreateTask} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Title</label>
              <input name="title" className="input" required />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Description</label>
              <textarea name="description" className="input" rows={3} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Assign To</label>
                <select name="assigned_to" className="input">
                  <option value="">Unassigned</option>
                  {(project?.members || []).map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Due Date</label>
                <input name="due_date" type="date" className="input" />
              </div>
            </div>
            <div className="flex gap-3">
              <button type="submit" className="btn btn-primary" disabled={createLoading}>
                {createLoading ? 'Creating...' : 'Create Task'}
              </button>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : tasks.length === 0 ? (
        <div className="card text-center py-12 border-dashed flex flex-col items-center">
          <CheckSquare size={48} className="text-neutral-600 mb-4" />
          <p className="text-neutral-400 mb-2">
            {selectedProjectId ? 'No tasks in this project yet.' : 'No tasks assigned to you.'}
          </p>
          {selectedProjectId && (
            <button
              onClick={() => setShowCreateForm(true)}
              className="btn btn-primary mt-4"
            >
              Create First Task
            </button>
          )}
        </div>
      ) : (
        <div className="card overflow-hidden p-0">
          <table className="w-full">
            <thead className="border-b border-neutral-800 text-neutral-400 text-sm">
              <tr>
                <th className="text-left py-3 px-4 font-medium">Title</th>
                {!selectedProjectId && <th className="text-left py-3 px-4 font-medium">Project</th>}
                <th className="text-left py-3 px-4 font-medium">Assignee</th>
                <th className="text-left py-3 px-4 font-medium">Due Date</th>
                <th className="text-left py-3 px-4 font-medium">Status</th>
                <th className="text-left py-3 px-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map(task => (
                <tr key={task.id} className="border-b border-neutral-800/50 hover:bg-neutral-800/30 transition-colors text-sm">
                  <td className="py-3 px-4">
                    <div>
                      <div className="font-medium text-white">{task.title}</div>
                      {task.description && (
                        <div className="text-xs text-neutral-500 truncate max-w-xs mt-0.5">
                          {task.description}
                        </div>
                      )}
                    </div>
                  </td>
                  {!selectedProjectId && (
                    <td className="py-3 px-4">
                      <Link to={`/projects/${task.project_id}`} className="text-white hover:text-neutral-300 transition-colors">
                        {task.project_name}
                      </Link>
                    </td>
                  )}
                  <td className="py-3 px-4 text-neutral-300">{task.assignee_name || <span className="text-neutral-500 italic">Unassigned</span>}</td>
                  <td className={`py-3 px-4 ${task.overdue ? 'text-red-400 font-medium' : 'text-neutral-400'}`}>
                    {task.due_date ? new Date(task.due_date).toLocaleDateString() : '-'}
                  </td>
                  <td className="py-3 px-4">
                    <StatusSelect
                      value={task.status}
                      onChange={(status) => handleStatusChange(task.id, status)}
                      disabled={task.assigned_to !== user?.id}
                    />
                    {task.overdue && task.status !== 'done' && (
                      <span className="badge badge-overdue ml-1">OVERDUE</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <Link
                      to={`/projects/${task.project_id}`}
                      className="text-neutral-400 text-sm hover:text-white transition-colors"
                    >
                      View Project
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function StatusSelect({ value, onChange, disabled }) {
  const statuses = ['todo', 'in-progress', 'done'];

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className={`text-xs px-2 py-1 ${disabled ? 'opacity-50' : ''}`}
    >
      {statuses.map(s => (
        <option key={s} value={s} className="capitalize">
          {s}
        </option>
      ))}
    </select>
  );
}
