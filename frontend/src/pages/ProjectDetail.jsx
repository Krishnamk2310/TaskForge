import { useState, useEffect, useContext } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { projectsAPI, tasksAPI } from '../api';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Users, CheckSquare, Plus, Trash2, X } from 'lucide-react';

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchProject();
  }, [id]);

  const fetchProject = async () => {
    try {
      const [projectRes, tasksRes] = await Promise.all([
        projectsAPI.getOne(id),
        tasksAPI.getByProject(id),
      ]);
      setProject(projectRes.data.project);
      setTasks(tasksRes.data.tasks);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  const handleAddMember = async (email) => {
    try {
      await projectsAPI.addMember(id, { email });
      await fetchProject();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to add member');
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Remove this member?')) return;
    try {
      await projectsAPI.removeMember(id, userId);
      await fetchProject();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to remove member');
    }
  };

  const handleDeleteProject = async () => {
    if (!window.confirm('Delete this project? This cannot be undone.')) return;
    try {
      await projectsAPI.delete(id);
      window.location.href = '/projects';
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete project');
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <div className="p-4">
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400">
          {error}
        </div>
      </div>
    );
  }

  // Can manage members if current user is admin AND is the project creator
  const canManageMembers = user?.role === 'admin' && project?.created_by === user?.id;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <Link to="/projects" className="text-neutral-400 hover:text-white transition-colors text-sm mb-4 inline-flex items-center gap-1.5">
            <ArrowLeft size={16} />
            Back to Projects
          </Link>
          <h1 className="text-2xl font-semibold text-white">{project?.name}</h1>
          {project?.description && (
            <p className="text-neutral-400 mt-2 text-sm">{project.description}</p>
          )}
          <p className="text-xs text-neutral-500 mt-3">
            Created by {project?.creator_name}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to={`/tasks?project=${id}`} className="btn btn-primary">
            <Plus size={16} />
            Add Task
          </Link>
          {canManageMembers && (
            <button
              onClick={handleDeleteProject}
              className="btn btn-danger"
            >
              <Trash2 size={16} />
              Delete Project
            </button>
          )}
        </div>
      </div>

      {/* Members Section */}
      <section className="card">
        <h2 className="text-lg font-medium mb-4 flex items-center gap-2">
          <Users size={18} className="text-neutral-400" />
          Team Members
        </h2>
        <div className="flex flex-wrap gap-2 mb-4">
          {project?.members?.map(member => (
            <div
              key={member.id}
              className="bg-neutral-900 border border-neutral-800 px-3 py-1.5 rounded-md flex items-center gap-2"
            >
              <span className="text-sm text-neutral-200">
                {member.name} <span className="text-neutral-500 ml-1">({member.role})</span>
              </span>
              {canManageMembers && member.id !== user?.id && (
                <button
                  onClick={() => handleRemoveMember(member.id)}
                  className="text-neutral-500 hover:text-red-400 transition-colors ml-1"
                  title="Remove member"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          ))}
        </div>

        {canManageMembers && (
          <AddMemberForm projectId={id} onAdd={handleAddMember} />
        )}
      </section>

      {/* Tasks Section */}
      <section className="card">
        <h2 className="text-lg font-medium mb-4 flex items-center gap-2">
          <CheckSquare size={18} className="text-neutral-400" />
          Tasks
        </h2>
        {tasks.length === 0 ? (
          <p className="text-neutral-500 text-sm">No tasks in this project yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-neutral-800 text-neutral-400 text-sm">
                  <th className="text-left py-2 font-medium">Title</th>
                  <th className="text-left py-2 font-medium">Assignee</th>
                  <th className="text-left py-2 font-medium">Due Date</th>
                  <th className="text-left py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map(task => (
                  <tr key={task.id} className="border-b border-neutral-800/50 hover:bg-neutral-800/30 transition-colors text-sm">
                    <td className="py-3">
                      <div className="font-medium text-white">{task.title}</div>
                      {task.description && (
                        <p className="text-xs text-neutral-500 truncate max-w-xs mt-0.5">
                          {task.description}
                        </p>
                      )}
                    </td>
                    <td className="py-3 text-neutral-300">{task.assignee_name || <span className="text-neutral-500 italic">Unassigned</span>}</td>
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
    </div>
  );
}

function AddMemberForm({ projectId, onAdd }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onAdd(email);
      setEmail('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 mt-6 pt-6 border-t border-neutral-800">
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Enter member email"
        className="input flex-1"
        required
      />
      <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
        Add Member
      </button>
    </form>
  );
}
