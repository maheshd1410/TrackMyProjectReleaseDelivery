import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../utils/api';
import { 
  ArrowLeft, 
  Calendar, 
  Edit2, 
  Plus, 
  Trash2, 
  ChevronRight, 
  ChevronDown,
  GitBranch,
  Save,
  X
} from 'lucide-react';
import { format } from 'date-fns';
import './ProjectDetail.css';

const ProjectDetail = () => {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [releases, setReleases] = useState([]);
  const [phasesTree, setPhasesTree] = useState([]);
  const [selectedRelease, setSelectedRelease] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showReleaseModal, setShowReleaseModal] = useState(false);
  const [showPhaseModal, setShowPhaseModal] = useState(false);
  const [editingPhase, setEditingPhase] = useState(null);
  const [parentPhaseForNew, setParentPhaseForNew] = useState(null);

  useEffect(() => {
    fetchProjectData();
  }, [id]);

  const fetchProjectData = async () => {
    try {
      const [projectData, releasesData, phasesData] = await Promise.all([
        api.getProject(id),
        api.getReleases(id),
        api.getPhasesTree(id)
      ]);
      setProject(projectData);
      setReleases(releasesData);
      setPhasesTree(phasesData);
      if (releasesData.length > 0 && !selectedRelease) {
        setSelectedRelease(releasesData[0].id);
      }
    } catch (error) {
      console.error('Error fetching project data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePhase = async (phaseId, updates) => {
    try {
      await api.updatePhase(phaseId, updates);
      setEditingPhase(null);
      fetchProjectData();
    } catch (error) {
      console.error('Error updating phase:', error);
    }
  };

  const handleDeletePhase = async (phaseId) => {
    if (window.confirm('Are you sure? This will also delete all sub-phases.')) {
      try {
        await api.deletePhase(phaseId);
        fetchProjectData();
      } catch (error) {
        console.error('Error deleting phase:', error);
      }
    }
  };

  const handleCreatePhase = async (phaseData) => {
    try {
      await api.createPhase(id, phaseData);
      setShowPhaseModal(false);
      setParentPhaseForNew(null);
      fetchProjectData();
    } catch (error) {
      console.error('Error creating phase:', error);
    }
  };

  if (loading) {
    return <div className="page-loading">Loading project...</div>;
  }

  if (!project) {
    return <div className="page-loading">Project not found</div>;
  }

  return (
    <div className="project-detail-page">
      <Link to="/projects" className="back-link">
        <ArrowLeft size={18} />
        Back to Projects
      </Link>

      <div className="project-header">
        <div>
          <h1>{project.name}</h1>
          <p className="text-muted">{project.description}</p>
        </div>
        <span className={`status-badge status-${project.status.replace('_', '-')}`}>
          {project.status.replace('_', ' ')}
        </span>
      </div>

      <div className="project-info-grid">
        <div className="info-card">
          <div className="info-label">Owner</div>
          <div className="info-value">{project.owner_name}</div>
        </div>
        <div className="info-card">
          <div className="info-label">Start Date</div>
          <div className="info-value">
            {project.start_date && format(new Date(project.start_date), 'MMM d, yyyy')}
          </div>
        </div>
        <div className="info-card">
          <div className="info-label">End Date</div>
          <div className="info-value">
            {project.end_date && format(new Date(project.end_date), 'MMM d, yyyy')}
          </div>
        </div>
        <div className="info-card">
          <div className="info-label">Releases</div>
          <div className="info-value">{releases.length}</div>
        </div>
      </div>

      {/* Releases Section */}
      <div className="section-with-action">
        <h2>
          <GitBranch size={24} />
          Releases
        </h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowReleaseModal(true)}>
          <Plus size={16} />
          New Release
        </button>
      </div>

      <div className="releases-grid">
        {releases.map((release) => (
          <div 
            key={release.id} 
            className={`release-card ${selectedRelease === release.id ? 'selected' : ''}`}
            onClick={() => setSelectedRelease(release.id)}
          >
            <div className="release-header">
              <div>
                <div className="release-version">{release.version}</div>
                <div className="release-name">{release.name}</div>
              </div>
              <span className={`status-badge status-${release.status.replace('_', '-')}`}>
                {release.status.replace('_', ' ')}
              </span>
            </div>
            <p className="release-description">{release.description}</p>
            {release.start_date && release.end_date && (
              <div className="release-dates">
                <Calendar size={14} />
                <span>
                  {format(new Date(release.start_date), 'MMM d')} - {format(new Date(release.end_date), 'MMM d, yyyy')}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Phases Section */}
      <div className="section-with-action mt-5">
        <h2>Project Phases</h2>
        <button 
          className="btn btn-success btn-sm" 
          onClick={() => {
            setParentPhaseForNew(null);
            setShowPhaseModal(true);
          }}
        >
          <Plus size={16} />
          New Phase
        </button>
      </div>

      <div className="phases-tree-container">
        {phasesTree.map((phase) => (
          <PhaseTreeNode
            key={phase.id}
            phase={phase}
            level={0}
            editingPhase={editingPhase}
            setEditingPhase={setEditingPhase}
            onUpdate={handleUpdatePhase}
            onDelete={handleDeletePhase}
            onAddSubPhase={(parentId) => {
              setParentPhaseForNew(parentId);
              setShowPhaseModal(true);
            }}
          />
        ))}
      </div>

      {/* Release Modal */}
      {showReleaseModal && (
        <ReleaseModal
          projectId={id}
          onClose={() => setShowReleaseModal(false)}
          onSuccess={fetchProjectData}
        />
      )}

      {/* Phase Modal */}
      {showPhaseModal && (
        <PhaseModal
          parentPhaseId={parentPhaseForNew}
          onClose={() => {
            setShowPhaseModal(false);
            setParentPhaseForNew(null);
          }}
          onSubmit={handleCreatePhase}
        />
      )}
    </div>
  );
};

// Recursive Phase Tree Component
const PhaseTreeNode = ({ phase, level, editingPhase, setEditingPhase, onUpdate, onDelete, onAddSubPhase }) => {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = phase.children && phase.children.length > 0;

  return (
    <div className="phase-tree-node" style={{ marginLeft: `${level * 2}rem` }}>
      <div className="phase-node-content">
        <div className="phase-node-left">
          {hasChildren && (
            <button 
              className="expand-btn" 
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
          )}
          {!hasChildren && <div className="expand-placeholder" />}
          
          <div className="phase-info">
            <span className="phase-name">{phase.phase_name}</span>
            {phase.phase_category && phase.phase_category !== 'custom' && (
              <span className={`badge badge-${getCategoryColor(phase.phase_category)}`}>
                {phase.phase_category.replace('_', ' ')}
              </span>
            )}
          </div>
        </div>

        <div className="phase-node-right">
          {editingPhase === phase.id ? (
            <>
              <select
                className="form-control form-control-sm"
                defaultValue={phase.status}
                onChange={(e) => onUpdate(phase.id, { ...phase, status: e.target.value })}
                style={{ width: '140px' }}
              >
                <option value="not_started">Not Started</option>
                <option value="in_progress">In Progress</option>
                <option value="complete">Complete</option>
              </select>
              <input
                type="number"
                className="form-control form-control-sm"
                min="0"
                max="100"
                defaultValue={phase.percentage}
                onBlur={(e) => onUpdate(phase.id, { ...phase, percentage: parseInt(e.target.value) })}
                style={{ width: '80px' }}
              />
            </>
          ) : (
            <>
              <span className={`status-badge status-${phase.status.replace('_', '-')}`}>
                {phase.status.replace('_', ' ')}
              </span>
              <div className="progress-inline">
                <div className="progress-bar-container">
                  <div
                    className="progress-bar"
                    style={{ width: `${phase.percentage}%` }}
                  />
                </div>
                <span className="text-muted text-sm">{phase.percentage}%</span>
              </div>
            </>
          )}

          <div className="phase-actions">
            <button
              className="btn-icon"
              onClick={() => setEditingPhase(editingPhase === phase.id ? null : phase.id)}
              title="Edit"
            >
              {editingPhase === phase.id ? <Save size={16} /> : <Edit2 size={16} />}
            </button>
            <button
              className="btn-icon"
              onClick={() => onAddSubPhase(phase.id)}
              title="Add Sub-phase"
            >
              <Plus size={16} />
            </button>
            <button
              className="btn-icon btn-icon-danger"
              onClick={() => onDelete(phase.id)}
              title="Delete"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>

      {hasChildren && expanded && (
        <div className="phase-children">
          {phase.children.map((child) => (
            <PhaseTreeNode
              key={child.id}
              phase={child}
              level={level + 1}
              editingPhase={editingPhase}
              setEditingPhase={setEditingPhase}
              onUpdate={onUpdate}
              onDelete={onDelete}
              onAddSubPhase={onAddSubPhase}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const ReleaseModal = ({ projectId, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    version: '',
    name: '',
    description: '',
    start_date: '',
    end_date: '',
    status: 'planned'
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.createRelease(projectId, formData);
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error creating release:', error);
      alert('Failed to create release. Version may already exist.');
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <h3>Create New Release</h3>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="card-body">
            <div className="grid grid-cols-2">
              <div className="form-group">
                <label className="form-label">Version *</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.version}
                  onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                  placeholder="1.0, 2.0, 1.1, etc."
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Initial Release"
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-control"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input
                  type="date"
                  className="form-control"
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-control"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="planned">Planned</option>
                <option value="in_progress">In Progress</option>
                <option value="released">Released</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
          <div className="card-footer" style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Create Release
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const PhaseModal = ({ parentPhaseId, onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    phase_name: '',
    phase_category: 'custom',
    parent_id: parentPhaseId
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <h3>{parentPhaseId ? 'Create Sub-Phase' : 'Create New Phase'}</h3>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="card-body">
            <div className="form-group">
              <label className="form-label">Phase Name *</label>
              <input
                type="text"
                className="form-control"
                value={formData.phase_name}
                onChange={(e) => setFormData({ ...formData, phase_name: e.target.value })}
                required
                autoFocus
              />
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                className="form-control"
                value={formData.phase_category}
                onChange={(e) => setFormData({ ...formData, phase_category: e.target.value })}
              >
                <option value="software_dev">Software Development</option>
                <option value="qa">Quality Assurance</option>
                <option value="product_quality">Product Quality</option>
                <option value="custom">Custom</option>
              </select>
            </div>
          </div>
          <div className="card-footer" style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-success">
              Create Phase
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const getCategoryColor = (category) => {
  switch (category) {
    case 'software_dev': return 'info';
    case 'qa': return 'success';
    case 'product_quality': return 'warning';
    default: return 'secondary';
  }
};

export default ProjectDetail;
