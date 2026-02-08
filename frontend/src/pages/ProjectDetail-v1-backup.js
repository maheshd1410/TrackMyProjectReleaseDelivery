import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../utils/api';
import { ArrowLeft, Calendar, Edit2 } from 'lucide-react';
import { format } from 'date-fns';
import './ProjectDetail.css';

const ProjectDetail = () => {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [phases, setPhases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingPhase, setEditingPhase] = useState(null);

  useEffect(() => {
    fetchProjectData();
  }, [id]);

  const fetchProjectData = async () => {
    try {
      const [projectData, phasesData] = await Promise.all([
        api.getProject(id),
        api.getPhases(id)
      ]);
      setProject(projectData);
      setPhases(phasesData);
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

  const groupedPhases = {
    software_dev: phases.filter(p => p.phase_category === 'software_dev'),
    qa: phases.filter(p => p.phase_category === 'qa'),
    product_quality: phases.filter(p => p.phase_category === 'product_quality')
  };

  const calculateCategoryProgress = (categoryPhases) => {
    if (categoryPhases.length === 0) return 0;
    const total = categoryPhases.reduce((sum, phase) => sum + phase.percentage, 0);
    return Math.round(total / categoryPhases.length);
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
      </div>

      <div className="category-section">
        <div className="category-header">
          <h2>Software Development</h2>
          <span className="badge badge-info">
            {calculateCategoryProgress(groupedPhases.software_dev)}% Complete
          </span>
        </div>
        <PhaseList 
          phases={groupedPhases.software_dev}
          editingPhase={editingPhase}
          setEditingPhase={setEditingPhase}
          onUpdate={handleUpdatePhase}
        />
      </div>

      <div className="category-section">
        <div className="category-header">
          <h2>Quality Assurance</h2>
          <span className="badge badge-success">
            {calculateCategoryProgress(groupedPhases.qa)}% Complete
          </span>
        </div>
        <PhaseList 
          phases={groupedPhases.qa}
          editingPhase={editingPhase}
          setEditingPhase={setEditingPhase}
          onUpdate={handleUpdatePhase}
        />
      </div>

      <div className="category-section">
        <div className="category-header">
          <h2>Product Quality</h2>
          <span className="badge badge-warning">
            {calculateCategoryProgress(groupedPhases.product_quality)}% Complete
          </span>
        </div>
        <PhaseList 
          phases={groupedPhases.product_quality}
          editingPhase={editingPhase}
          setEditingPhase={setEditingPhase}
          onUpdate={handleUpdatePhase}
        />
      </div>
    </div>
  );
};

const PhaseList = ({ phases, editingPhase, setEditingPhase, onUpdate }) => {
  return (
    <div className="phases-table">
      <table className="table">
        <thead>
          <tr>
            <th>Phase</th>
            <th>Status</th>
            <th>Progress</th>
            <th>Planned Dates</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {phases.map((phase) => (
            <tr key={phase.id}>
              <td className="font-medium">{phase.phase_name}</td>
              <td>
                {editingPhase === phase.id ? (
                  <select
                    className="form-control"
                    defaultValue={phase.status}
                    onChange={(e) => onUpdate(phase.id, { ...phase, status: e.target.value })}
                  >
                    <option value="not_started">Not Started</option>
                    <option value="in_progress">In Progress</option>
                    <option value="complete">Complete</option>
                  </select>
                ) : (
                  <span className={`status-badge status-${phase.status.replace('_', '-')}`}>
                    {phase.status.replace('_', ' ')}
                  </span>
                )}
              </td>
              <td>
                {editingPhase === phase.id ? (
                  <input
                    type="number"
                    className="form-control"
                    min="0"
                    max="100"
                    defaultValue={phase.percentage}
                    onBlur={(e) => onUpdate(phase.id, { ...phase, percentage: parseInt(e.target.value) })}
                    style={{ width: '100px' }}
                  />
                ) : (
                  <div className="progress-cell">
                    <div className="progress-bar-container">
                      <div
                        className="progress-bar"
                        style={{ width: `${phase.percentage}%` }}
                      />
                    </div>
                    <span className="text-muted">{phase.percentage}%</span>
                  </div>
                )}
              </td>
              <td className="text-sm text-muted">
                {phase.planned_start_date && phase.planned_end_date ? (
                  <>
                    {format(new Date(phase.planned_start_date), 'MMM d')} -{' '}
                    {format(new Date(phase.planned_end_date), 'MMM d, yyyy')}
                  </>
                ) : (
                  'Not set'
                )}
              </td>
              <td>
                <button
                  className="btn btn-sm btn-secondary"
                  onClick={() => setEditingPhase(editingPhase === phase.id ? null : phase.id)}
                >
                  <Edit2 size={14} />
                  {editingPhase === phase.id ? 'Done' : 'Edit'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ProjectDetail;
