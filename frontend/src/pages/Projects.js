import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { Plus, FolderKanban, Calendar, User, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import './Projects.css';

const Projects = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    start_date: '',
    end_date: '',
    status: 'active'
  });

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const data = await api.getProjects();
      setProjects(data);
    } catch (error) {
      console.error('Error fetching projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.createProject(formData);
      setShowModal(false);
      setError('');
      setFormData({ name: '', description: '', start_date: '', end_date: '', status: 'active' });
      fetchProjects();
    } catch (error) {
      const message = error?.message || 'Unable to create project.';
      setError(message.includes('already exists') ? 'Project name already exists.' : message);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) {
      return;
    }
    setDeleteError('');
    try {
      await api.deleteProject(deleteConfirm);
      setDeleteConfirm(null);
      setDeleteError('');
      fetchProjects();
    } catch (error) {
      const message = error?.message || 'Unable to delete project.';
      setDeleteError(message);
    }
  };

  const projectToDelete = deleteConfirm
    ? projects.find((project) => project.id === deleteConfirm)
    : null;

  if (loading) {
    return <div className="page-loading">Loading projects...</div>;
  }

  return (
    <div className="projects-page">
      <div className="page-header">
        <div>
          <h1>Projects</h1>
          <p className="text-muted">Manage all healthcare application projects</p>
        </div>
        {(user?.role === 'admin' || user?.role === 'manager') && (
          <button
            className="btn btn-primary"
            onClick={() => {
              setError('');
              setShowModal(true);
            }}
          >
            <Plus size={18} />
            New Project
          </button>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <FolderKanban size={48} />
              <p>No projects found</p>
              {(user?.role === 'admin' || user?.role === 'manager') && (
                <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                  Create Your First Project
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="projects-grid">
          {projects.map((project) => (
            <Link key={project.id} to={`/projects/${project.id}`} className="project-card">
              <div className="project-card-header">
                <h3>{project.name}</h3>
                <div className="project-card-actions">
                  <span className={`status-badge status-${project.status.replace('_', '-')}`}>
                    {project.status.replace('_', ' ')}
                  </span>
                  {(user?.role === 'admin' || user?.role === 'manager') && (
                    <button
                      type="button"
                      className="delete-project-button"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        setDeleteError('');
                        setDeleteConfirm(project.id);
                      }}
                      aria-label={`Delete ${project.name}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>
              <p className="project-description">{project.description}</p>
              <div className="project-meta">
                <div className="meta-item">
                  <Calendar size={16} />
                  <span>
                    {project.start_date && format(new Date(project.start_date), 'MMM d, yyyy')}
                    {' - '}
                    {project.end_date && format(new Date(project.end_date), 'MMM d, yyyy')}
                  </span>
                </div>
                <div className="meta-item">
                  <User size={16} />
                  <span>{project.owner_name}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {showModal && (
        <div
          className="modal-overlay"
          onClick={() => {
            setShowModal(false);
            setError('');
          }}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3>Create New Project</h3>
            </div>
            {error && (
              <div
                className="error-message"
                style={{
                  background: '#fee2e2',
                  color: '#991b1b',
                  padding: '0.75rem 1rem',
                  margin: '1rem 1rem 0',
                  borderRadius: '0.5rem'
                }}
              >
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit}>
              <div className="card-body">
                <div className="form-group">
                  <label className="form-label">Project Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.name}
                    onChange={(e) => {
                      setError('');
                      setFormData({ ...formData, name: e.target.value });
                    }}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-control"
                    value={formData.description}
                    onChange={(e) => {
                      setError('');
                      setFormData({ ...formData, description: e.target.value });
                    }}
                    rows="3"
                  />
                </div>
                <div className="grid grid-cols-2">
                  <div className="form-group">
                    <label className="form-label">Start Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={formData.start_date}
                      onChange={(e) => {
                        setError('');
                        setFormData({ ...formData, start_date: e.target.value });
                      }}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={formData.end_date}
                      onChange={(e) => {
                        setError('');
                        setFormData({ ...formData, end_date: e.target.value });
                      }}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-control"
                    value={formData.status}
                    onChange={(e) => {
                      setError('');
                      setFormData({ ...formData, status: e.target.value });
                    }}
                  >
                    <option value="active">Active</option>
                    <option value="on_hold">On Hold</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>
              <div className="card-footer" style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModal(false);
                    setError('');
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3>Delete Project?</h3>
            </div>
            {deleteError && (
              <div
                className="error-message"
                style={{
                  background: '#fee2e2',
                  color: '#991b1b',
                  padding: '0.75rem 1rem',
                  margin: '1rem 1rem 0',
                  borderRadius: '0.5rem'
                }}
              >
                {deleteError}
              </div>
            )}
            <div className="card-body">
              <p>This action will permanently remove the project.</p>
              <p className="text-muted">
                Releases, phases, and assignments for this project will also be deleted.
              </p>
              <div className="form-group" style={{ marginTop: '1rem' }}>
                <label className="form-label">Project</label>
                <div className="form-control" style={{ background: '#f9fafb' }}>
                  {projectToDelete?.name || 'Selected project'}
                </div>
              </div>
            </div>
            <div className="card-footer" style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setDeleteConfirm(null);
                  setDeleteError('');
                }}
              >
                Cancel
              </button>
              <button type="button" className="btn btn-danger" onClick={handleDelete}>
                Delete Project
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;
