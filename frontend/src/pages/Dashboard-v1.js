import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';
import { 
  FolderKanban, 
  CheckCircle, 
  Clock, 
  PauseCircle,
  TrendingUp,
  Activity
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import './Dashboard.css';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsData, progressData] = await Promise.all([
        api.getDashboardStats(),
        api.getDashboardProgress()
      ]);
      setStats(statsData);
      setProgress(progressData);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="page-loading">Loading dashboard...</div>;
  }

  const statusData = [
    { name: 'Active', value: stats?.activeProjects || 0, color: '#3B82F6' },
    { name: 'Completed', value: stats?.completedProjects || 0, color: '#10B981' },
    { name: 'On Hold', value: stats?.onHoldProjects || 0, color: '#F59E0B' }
  ];

  const statCards = [
    {
      title: 'Total Projects',
      value: stats?.totalProjects || 0,
      icon: FolderKanban,
      color: 'primary',
      trend: null
    },
    {
      title: 'Active Projects',
      value: stats?.activeProjects || 0,
      icon: Activity,
      color: 'info',
      trend: '+12%'
    },
    {
      title: 'Completed',
      value: stats?.completedProjects || 0,
      icon: CheckCircle,
      color: 'success',
      trend: '+8%'
    },
    {
      title: 'On Hold',
      value: stats?.onHoldProjects || 0,
      icon: PauseCircle,
      color: 'warning',
      trend: '-3%'
    }
  ];

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <div>
          <h1>Executive Dashboard</h1>
          <p className="text-muted">Real-time overview of all healthcare engineering projects</p>
        </div>
        <Link to="/projects" className="btn btn-primary">
          <FolderKanban size={18} />
          View All Projects
        </Link>
      </div>

      <div className="stat-cards">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className={`stat-card stat-card-${stat.color}`}>
              <div className="stat-icon">
                <Icon size={24} />
              </div>
              <div className="stat-content">
                <div className="stat-label">{stat.title}</div>
                <div className="stat-value">{stat.value}</div>
                {stat.trend && (
                  <div className="stat-trend">
                    <TrendingUp size={14} />
                    {stat.trend} from last month
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h3>Project Status Distribution</h3>
          </div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Overall Project Progress</h3>
          </div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={progress}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Legend />
                <Bar dataKey="software_dev" fill="#0066CC" name="Software Dev" />
                <Bar dataKey="qa" fill="#00A896" name="QA" />
                <Bar dataKey="product_quality" fill="#FF6B6B" name="Product Quality" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Project Details</h3>
        </div>
        <div className="card-body">
          {progress.length === 0 ? (
            <div className="empty-state">
              <FolderKanban size={48} />
              <p>No projects available</p>
              <Link to="/projects" className="btn btn-primary">
                Create Your First Project
              </Link>
            </div>
          ) : (
            <div className="project-progress-list">
              {progress.map((project) => (
                <Link 
                  key={project.id} 
                  to={`/projects/${project.id}`} 
                  className="project-progress-item"
                >
                  <div className="project-progress-header">
                    <h4>{project.name}</h4>
                    <span className="badge badge-info">{project.overall}% Complete</span>
                  </div>
                  <div className="project-progress-bars">
                    <div className="progress-item">
                      <div className="progress-label">
                        <span>Software Development</span>
                        <span className="text-muted">{project.software_dev}%</span>
                      </div>
                      <div className="progress-bar-container">
                        <div 
                          className="progress-bar" 
                          style={{ width: `${project.software_dev}%` }}
                        />
                      </div>
                    </div>
                    <div className="progress-item">
                      <div className="progress-label">
                        <span>Quality Assurance</span>
                        <span className="text-muted">{project.qa}%</span>
                      </div>
                      <div className="progress-bar-container">
                        <div 
                          className="progress-bar success" 
                          style={{ width: `${project.qa}%` }}
                        />
                      </div>
                    </div>
                    <div className="progress-item">
                      <div className="progress-label">
                        <span>Product Quality</span>
                        <span className="text-muted">{project.product_quality}%</span>
                      </div>
                      <div className="progress-bar-container">
                        <div 
                          className="progress-bar warning" 
                          style={{ width: `${project.product_quality}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
