import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { 
  FolderKanban, 
  CheckCircle, 
  Clock, 
  PauseCircle,
  TrendingUp,
  Activity,
  GitBranch,
  Download,
  FileText,
  Presentation
} from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import pptxgen from 'pptxgenjs';
import { captureChartAsImage, formatDate } from '../utils/exportHelpers';
import './Dashboard.css';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const { user } = useAuth();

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

  const exportDashboardToPDF = async () => {
    setExporting(true);
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      let yPosition = 20;

      // Title
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.text('Healthcare PM Dashboard - Executive Summary', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 10;

      // Generation info
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Generated: ${formatDate(new Date())}`, pageWidth / 2, yPosition, { align: 'center' });
      doc.text(`By: ${user?.name || 'Unknown User'}`, pageWidth / 2, yPosition + 5, { align: 'center' });
      yPosition += 20;

      // Stats Section
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Key Metrics', 14, yPosition);
      yPosition += 8;

      const statsData = [
        ['Total Projects', stats?.totalProjects || 0],
        ['Active Projects', stats?.activeProjects || 0],
        ['Completed Projects', stats?.completedProjects || 0],
        ['On Hold Projects', stats?.onHoldProjects || 0]
      ];

      doc.autoTable({
        startY: yPosition,
        head: [['Metric', 'Value']],
        body: statsData,
        theme: 'grid',
        headStyles: { fillColor: [59, 130, 246] },
        margin: { left: 14, right: 14 }
      });

      yPosition = doc.lastAutoTable.finalY + 15;

      // Capture chart
      const chartImage = await captureChartAsImage('dashboard-chart-container');
      if (chartImage) {
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('Project Status Distribution', 14, yPosition);
        yPosition += 8;
        doc.addImage(chartImage, 'PNG', 14, yPosition, 80, 80);
        yPosition += 90;
      }

      // Check if we need a new page
      if (yPosition > 250) {
        doc.addPage();
        yPosition = 20;
      }

      // Project Summary Table
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Project Summary', 14, yPosition);
      yPosition += 8;

      const projectSummary = progress.map(p => [
        p.name,
        p.releases.length,
        p.releases.filter(r => r.status === 'in_progress').length,
        p.releases.filter(r => r.status === 'released').length
      ]);

      if (projectSummary.length > 0) {
        doc.autoTable({
          startY: yPosition,
          head: [['Project Name', 'Total Releases', 'In Progress', 'Released']],
          body: projectSummary,
          theme: 'striped',
          headStyles: { fillColor: [59, 130, 246] },
          margin: { left: 14, right: 14 }
        });

        yPosition = doc.lastAutoTable.finalY + 15;
      }

      // Release Details Table
      if (yPosition > 200 || projectSummary.length > 5) {
        doc.addPage();
        yPosition = 20;
      }

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Release Details', 14, yPosition);
      yPosition += 8;

      const releaseDetails = [];
      progress.forEach(project => {
        project.releases.forEach(release => {
          releaseDetails.push([
            project.name,
            `v${release.version}`,
            release.name || 'Unnamed',
            release.status.replace('_', ' ').toUpperCase(),
            `${release.progress}%`,
            release.phase_count
          ]);
        });
      });

      if (releaseDetails.length > 0) {
        doc.autoTable({
          startY: yPosition,
          head: [['Project', 'Version', 'Release Name', 'Status', 'Progress', 'Phases']],
          body: releaseDetails,
          theme: 'grid',
          headStyles: { fillColor: [59, 130, 246] },
          margin: { left: 14, right: 14 },
          didParseCell: (data) => {
            if (data.column.index === 4 && data.section === 'body') {
              const progress = parseInt(data.cell.text[0]);
              if (progress === 100) {
                data.cell.styles.textColor = [16, 185, 129]; // Green
              } else if (progress >= 50) {
                data.cell.styles.textColor = [245, 158, 11]; // Yellow
              } else {
                data.cell.styles.textColor = [239, 68, 68]; // Red
              }
            }
          }
        });
      } else {
        doc.setFontSize(10);
        doc.setFont('helvetica', 'italic');
        doc.text('No releases available', 14, yPosition);
      }

      // Save PDF
      const fileName = `Healthcare_Dashboard_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
    } catch (error) {
      console.error('Error exporting PDF:', error);
      alert('Failed to export PDF. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const exportDashboardToPPT = async () => {
    setExporting(true);
    try {
      const pptx = new pptxgen();

      // Slide 1 - Title Slide
      const slide1 = pptx.addSlide();
      slide1.background = { color: '1E40AF' };
      slide1.addText('Healthcare Project Management Dashboard', {
        x: 0.5,
        y: 1.5,
        w: 9,
        h: 1.5,
        fontSize: 44,
        bold: true,
        color: 'FFFFFF',
        align: 'center'
      });
      slide1.addText('Executive Leadership Team Report', {
        x: 0.5,
        y: 3.2,
        w: 9,
        h: 0.5,
        fontSize: 24,
        color: 'E0E7FF',
        align: 'center'
      });
      slide1.addText(`Generated: ${formatDate(new Date())}`, {
        x: 0.5,
        y: 4.5,
        w: 9,
        h: 0.3,
        fontSize: 14,
        color: 'FFFFFF',
        align: 'center'
      });
      slide1.addText(`By: ${user?.name || 'Unknown User'}`, {
        x: 0.5,
        y: 4.9,
        w: 9,
        h: 0.3,
        fontSize: 14,
        color: 'FFFFFF',
        align: 'center'
      });

      // Slide 2 - Executive Summary
      const slide2 = pptx.addSlide();
      slide2.addText('Executive Summary', {
        x: 0.5,
        y: 0.3,
        w: 9,
        h: 0.6,
        fontSize: 32,
        bold: true,
        color: '1E40AF'
      });

      // Stats boxes
      const statBoxes = [
        { title: 'Total Projects', value: stats?.totalProjects || 0, color: '3B82F6', x: 0.5, y: 1.2 },
        { title: 'Active Projects', value: stats?.activeProjects || 0, color: '3B82F6', x: 2.8, y: 1.2 },
        { title: 'Completed', value: stats?.completedProjects || 0, color: '10B981', x: 5.1, y: 1.2 },
        { title: 'On Hold', value: stats?.onHoldProjects || 0, color: 'F59E0B', x: 7.4, y: 1.2 }
      ];

      statBoxes.forEach(stat => {
        slide2.addShape(pptx.ShapeType.rect, {
          x: stat.x,
          y: stat.y,
          w: 2.0,
          h: 1.2,
          fill: { color: stat.color }
        });
        slide2.addText(stat.value.toString(), {
          x: stat.x,
          y: stat.y + 0.2,
          w: 2.0,
          h: 0.5,
          fontSize: 36,
          bold: true,
          color: 'FFFFFF',
          align: 'center'
        });
        slide2.addText(stat.title, {
          x: stat.x,
          y: stat.y + 0.75,
          w: 2.0,
          h: 0.3,
          fontSize: 14,
          color: 'FFFFFF',
          align: 'center'
        });
      });

      // Pie chart data
      const totalReleases = progress.reduce((sum, p) => sum + p.releases.length, 0);
      const inProgressReleases = progress.reduce((sum, p) => sum + p.releases.filter(r => r.status === 'in_progress').length, 0);
      const releasedCount = progress.reduce((sum, p) => sum + p.releases.filter(r => r.status === 'released').length, 0);

      slide2.addText('Release Overview', {
        x: 0.5,
        y: 2.8,
        w: 4,
        h: 0.5,
        fontSize: 20,
        bold: true,
        color: '1E40AF'
      });

      const chartData = [
        { name: 'Active', labels: ['Active'], values: [stats?.activeProjects || 0] },
        { name: 'Completed', labels: ['Completed'], values: [stats?.completedProjects || 0] },
        { name: 'On Hold', labels: ['On Hold'], values: [stats?.onHoldProjects || 0] }
      ];

      slide2.addChart(pptx.ChartType.pie, chartData, {
        x: 0.5,
        y: 3.5,
        w: 4,
        h: 2.5,
        showLegend: true,
        showTitle: false,
        chartColors: ['3B82F6', '10B981', 'F59E0B']
      });

      // Release metrics
      slide2.addText('Release Metrics', {
        x: 5.5,
        y: 2.8,
        w: 4,
        h: 0.5,
        fontSize: 20,
        bold: true,
        color: '1E40AF'
      });

      const releaseMetrics = [
        ['Total Releases', totalReleases.toString()],
        ['In Progress', inProgressReleases.toString()],
        ['Released', releasedCount.toString()]
      ];

      slide2.addTable(releaseMetrics, {
        x: 5.5,
        y: 3.5,
        w: 4,
        h: 1.5,
        fontSize: 16,
        border: { pt: 1, color: 'CCCCCC' },
        fill: { color: 'F3F4F6' },
        align: 'left',
        valign: 'middle'
      });

      // Slide 3 - Project Overview
      const slide3 = pptx.addSlide();
      slide3.addText('Project Overview', {
        x: 0.5,
        y: 0.3,
        w: 9,
        h: 0.6,
        fontSize: 32,
        bold: true,
        color: '1E40AF'
      });

      if (progress.length > 0) {
        const projectTableData = [
          [
            { text: 'Project Name', options: { bold: true, color: 'FFFFFF', fill: '3B82F6' } },
            { text: 'Total Releases', options: { bold: true, color: 'FFFFFF', fill: '3B82F6' } },
            { text: 'In Progress', options: { bold: true, color: 'FFFFFF', fill: '3B82F6' } },
            { text: 'Released', options: { bold: true, color: 'FFFFFF', fill: '3B82F6' } }
          ]
        ];

        progress.forEach(p => {
          projectTableData.push([
            p.name,
            p.releases.length.toString(),
            p.releases.filter(r => r.status === 'in_progress').length.toString(),
            p.releases.filter(r => r.status === 'released').length.toString()
          ]);
        });

        slide3.addTable(projectTableData, {
          x: 0.5,
          y: 1.2,
          w: 9,
          colW: [4.5, 1.5, 1.5, 1.5],
          fontSize: 14,
          border: { pt: 1, color: 'CCCCCC' },
          align: 'center',
          valign: 'middle',
          autoPage: true,
          autoPageRepeatHeader: true
        });
      } else {
        slide3.addText('No projects available', {
          x: 0.5,
          y: 2.5,
          w: 9,
          h: 0.5,
          fontSize: 18,
          italic: true,
          color: '6B7280',
          align: 'center'
        });
      }

      // Slide 4+ - Individual Project Slides
      progress.forEach((project, index) => {
        const slide = pptx.addSlide();
        slide.addText(`Project: ${project.name}`, {
          x: 0.5,
          y: 0.3,
          w: 9,
          h: 0.6,
          fontSize: 28,
          bold: true,
          color: '1E40AF'
        });

        if (project.releases.length > 0) {
          const releaseTableData = [
            [
              { text: 'Version', options: { bold: true, color: 'FFFFFF', fill: '3B82F6' } },
              { text: 'Release Name', options: { bold: true, color: 'FFFFFF', fill: '3B82F6' } },
              { text: 'Status', options: { bold: true, color: 'FFFFFF', fill: '3B82F6' } },
              { text: 'Progress', options: { bold: true, color: 'FFFFFF', fill: '3B82F6' } },
              { text: 'Phases', options: { bold: true, color: 'FFFFFF', fill: '3B82F6' } }
            ]
          ];

          project.releases.forEach(release => {
            const progressColor = release.progress === 100 ? '10B981' : release.progress >= 50 ? 'F59E0B' : 'EF4444';
            releaseTableData.push([
              `v${release.version}`,
              release.name || 'Unnamed',
              release.status.replace('_', ' ').toUpperCase(),
              { text: `${release.progress}%`, options: { color: progressColor, bold: true } },
              release.phase_count.toString()
            ]);
          });

          slide.addTable(releaseTableData, {
            x: 0.5,
            y: 1.2,
            w: 9,
            colW: [1.2, 3.0, 1.8, 1.5, 1.5],
            fontSize: 14,
            border: { pt: 1, color: 'CCCCCC' },
            align: 'center',
            valign: 'middle'
          });
        } else {
          slide.addText('No releases for this project', {
            x: 0.5,
            y: 2.5,
            w: 9,
            h: 0.5,
            fontSize: 16,
            italic: true,
            color: '6B7280',
            align: 'center'
          });
        }
      });

      // Save PPTX
      const fileName = `Healthcare_Dashboard_${new Date().toISOString().split('T')[0]}.pptx`;
      await pptx.writeFile({ fileName });
    } catch (error) {
      console.error('Error exporting PPT:', error);
      alert('Failed to export PowerPoint. Please try again.');
    } finally {
      setExporting(false);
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
      color: 'primary'
    },
    {
      title: 'Active Projects',
      value: stats?.activeProjects || 0,
      icon: Activity,
      color: 'info'
    },
    {
      title: 'Completed',
      value: stats?.completedProjects || 0,
      icon: CheckCircle,
      color: 'success'
    },
    {
      title: 'On Hold',
      value: stats?.onHoldProjects || 0,
      icon: PauseCircle,
      color: 'warning'
    }
  ];

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <div>
          <h1>Executive Dashboard</h1>
          <p className="text-muted">
            {user?.role === 'elt'
              ? 'Executive read-only view of all healthcare engineering projects'
              : 'Real-time overview of all healthcare engineering projects and releases'}
          </p>
        </div>
        <div className="export-buttons">
          <button 
            onClick={exportDashboardToPDF} 
            className="btn btn-export btn-export-pdf"
            disabled={exporting}
          >
            <FileText size={18} />
            {exporting ? 'Exporting...' : 'Export PDF'}
          </button>
          <button 
            onClick={exportDashboardToPPT} 
            className="btn btn-export btn-export-ppt"
            disabled={exporting}
          >
            <Presentation size={18} />
            {exporting ? 'Exporting...' : 'Export PPT'}
          </button>
          {user?.role !== 'elt' && (
            <Link to="/projects" className="btn btn-primary">
              <FolderKanban size={18} />
              View All Projects
            </Link>
          )}
        </div>
      </div>

      {user?.role === 'elt' && (
        <div className="alert alert-info" style={{ marginTop: '1rem' }}>
          <strong>Read-Only Mode:</strong> You have executive view access. Use export buttons to download reports.
        </div>
      )}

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
          <div className="card-body" id="dashboard-chart-container">
            {statusData.some(d => d.value > 0) ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => value > 0 ? `${name}: ${value}` : ''}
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
            ) : (
              <div className="empty-state">
                <p>No projects yet</p>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Quick Summary</h3>
          </div>
          <div className="card-body">
            <div className="summary-stats">
              <div className="summary-item">
                <div className="summary-value">{progress.reduce((sum, p) => sum + p.releases.length, 0)}</div>
                <div className="summary-label">Total Releases</div>
              </div>
              <div className="summary-item">
                <div className="summary-value">{progress.reduce((sum, p) => sum + p.releases.filter(r => r.status === 'in_progress').length, 0)}</div>
                <div className="summary-label">In Progress</div>
              </div>
              <div className="summary-item">
                <div className="summary-value">{progress.reduce((sum, p) => sum + p.releases.filter(r => r.status === 'released').length, 0)}</div>
                <div className="summary-label">Released</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Release-wise Progress */}
      <div className="card mt-4">
        <div className="card-header">
          <h3>
            <GitBranch size={20} />
            Release Progress by Project
          </h3>
        </div>
        <div className="card-body">
          {progress.length === 0 ? (
            <div className="empty-state">
              <FolderKanban size={48} />
              <p>No projects available</p>
              {user?.role !== 'elt' && (
                <Link to="/projects" className="btn btn-primary">
                  Create Your First Project
                </Link>
              )}
            </div>
          ) : (
            <div className="projects-releases-list">
              {progress.map((project) => (
                <div key={project.id} className="project-release-section">
                  <div className="project-release-header">
                    <h4>{project.name}</h4>
                    <Link to={`/projects/${project.id}`} className="btn btn-sm btn-secondary">
                      View Details
                    </Link>
                  </div>

                  {project.releases.length === 0 ? (
                    <div className="no-releases-message">
                      <p className="text-muted">No releases yet for this project</p>
                    </div>
                  ) : (
                    <div className="release-tiles">
                      {project.releases.map((release) => (
                        <div key={release.release_id} className="release-tile">
                          <div className="release-tile-header">
                            <div>
                              <div className="release-tile-version">v{release.version}</div>
                              <div className="release-tile-name">{release.name || 'Unnamed'}</div>
                            </div>
                            <span className={`status-badge status-${release.status.replace('_', '-')}`}>
                              {release.status.replace('_', ' ')}
                            </span>
                          </div>
                          <div className="release-tile-progress">
                            <div className="progress-info">
                              <span className="text-sm">Overall Progress</span>
                              <span className="text-sm font-semibold">{release.progress}%</span>
                            </div>
                            <div className="progress-bar-container">
                              <div 
                                className={`progress-bar ${release.progress === 100 ? 'success' : ''}`}
                                style={{ width: `${release.progress}%` }}
                              />
                            </div>
                            <div className="release-tile-meta">
                              <span className="text-muted text-sm">{release.phase_count} phases</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
