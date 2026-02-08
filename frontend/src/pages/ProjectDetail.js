import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../utils/api';
import { useAuth } from '../context/AuthContext';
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
  X,
  AlertTriangle,
  Flag,
  Clock,
  ArrowRight,
  FileText,
  Presentation
} from 'lucide-react';
import { format } from 'date-fns';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import pptxgen from 'pptxgenjs';
import { 
  flattenPhaseTreeForExport, 
  calculatePhaseStats, 
  formatDate, 
  getStatusColor,
  getStatusLabel,
  getPhaseTypeColor
} from '../utils/exportHelpers';
import './ProjectDetail.css';

const ProjectDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [releases, setReleases] = useState([]);
  const [selectedRelease, setSelectedRelease] = useState(null);
  const [phasesTree, setPhasesTree] = useState([]);
  const [loading, setLoading] = useState(true);
  const [releaseModalState, setReleaseModalState] = useState({ show: false, editRelease: null });
  const [showPhaseModal, setShowPhaseModal] = useState(false);
  const [parentPhaseForNew, setParentPhaseForNew] = useState(null);
  const [isCopyingPhases, setIsCopyingPhases] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchProjectData();
  }, [id]);

  useEffect(() => {
    if (selectedRelease) {
      fetchPhases();
    }
  }, [selectedRelease]);

  const fetchProjectData = async () => {
    try {
      const [projectData, releasesData] = await Promise.all([
        api.getProject(id),
        api.getReleases(id)
      ]);
      setProject(projectData);
      setReleases(releasesData);
      // Auto-select first release if:
      // 1. Current selection is null, OR
      // 2. Current selection is not found in the updated releases list
      if (releasesData.length > 0) {
        const isCurrentSelectionValid = selectedRelease && releasesData.some(r => r.id === selectedRelease);
        if (!isCurrentSelectionValid) {
          setSelectedRelease(releasesData[0].id);
        }
      } else {
        setSelectedRelease(null);
      }
    } catch (error) {
      console.error('Error fetching project data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPhases = async () => {
    if (!selectedRelease) return;
    try {
      const phasesData = await api.getReleasePhasesTree(selectedRelease);
      setPhasesTree(phasesData);
    } catch (error) {
      console.error('Error fetching phases:', error);
    }
  };

  const handleUpdatePhase = async (phaseId, updates) => {
    try {
      await api.updatePhase(phaseId, updates);
      fetchPhases(); // Refresh to show updated status
    } catch (error) {
      console.error('Error updating phase:', error);
    }
  };

  const handleDeletePhase = async (phaseId) => {
    if (window.confirm('Delete this phase? All sub-phases will also be deleted.')) {
      try {
        await api.deletePhase(phaseId);
        fetchPhases();
      } catch (error) {
        console.error('Error deleting phase:', error);
      }
    }
  };

  const handleDeleteRelease = async (releaseId) => {
    const release = releases.find(r => r.id === releaseId);
    if (window.confirm(`Delete release v${release.version}? All phases will also be deleted.`)) {
      try {
        await api.deleteRelease(releaseId);
        if (selectedRelease === releaseId) {
          setSelectedRelease(null);
        }
        fetchProjectData();
      } catch (error) {
        console.error('Error deleting release:', error);
        alert('Failed to delete release. It may contain phases.');
      }
    }
  };

  const handleEditRelease = (release) => {
    setReleaseModalState({ show: true, editRelease: release });
  };

  const copyPhasesFromRelease = async (targetReleaseId, sourceReleaseId) => {
    try {
      setIsCopyingPhases(true);
      const sourcePhaseTree = await api.getReleasePhasesTree(sourceReleaseId);

      const copyPhaseRecursive = async (sourcePhase, parentIdInTarget) => {
        const newPhase = await api.createPhase(targetReleaseId, {
          phase_name: sourcePhase.phase_name,
          parent_id: parentIdInTarget,
          order_index: sourcePhase.order_index
        });

        if (sourcePhase.children && sourcePhase.children.length > 0) {
          for (const child of sourcePhase.children) {
            await copyPhaseRecursive(child, newPhase.id);
          }
        }
      };

      for (const rootPhase of sourcePhaseTree) {
        await copyPhaseRecursive(rootPhase, null);
      }

      setIsCopyingPhases(false);
      alert(`${sourcePhaseTree.length} phases copied successfully`);
    } catch (error) {
      console.error('Error copying phases:', error);
      alert('Failed to copy phases. Please try again.');
      setIsCopyingPhases(false);
    }
  };

  const handleCreatePhase = async (phaseData) => {
    try {
      await api.createPhase(selectedRelease, phaseData);
      setShowPhaseModal(false);
      setParentPhaseForNew(null);
      fetchPhases();
    } catch (error) {
      console.error('Error creating phase:', error);
    }
  };

  const exportReleaseToPDF = async () => {
    setExporting(true);
    try {
      const release = releases.find(r => r.id === selectedRelease);
      if (!release) {
        setExporting(false);
        alert('No release selected');
        return;
      }

      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      let yPosition = 20;

      // Header
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text(project.name, pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 8;

      doc.setFontSize(14);
      doc.text(`Release: v${release.version} - ${release.name || 'Unnamed'}`, pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 15;

      // Release Info Section
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Release Information', 14, yPosition);
      yPosition += 7;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Status: ${getStatusLabel(release.status)}`, 14, yPosition);
      yPosition += 5;
      
      if (release.start_date && release.end_date) {
        doc.text(`Start Date: ${formatDate(release.start_date)}`, 14, yPosition);
        yPosition += 5;
        doc.text(`End Date: ${formatDate(release.end_date)}`, 14, yPosition);
        yPosition += 5;
      }

      if (release.description) {
        doc.text(`Description: ${release.description}`, 14, yPosition);
        yPosition += 8;
      } else {
        yPosition += 3;
      }

      // Phase Statistics
      const stats = calculatePhaseStats(phasesTree);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Phase Summary', 14, yPosition);
      yPosition += 7;

      const statsData = [
        ['Total Phases', stats.total],
        ['Completed', stats.completed],
        ['In Progress', stats.inProgress],
        ['Not Started', stats.notStarted]
      ];

      doc.autoTable({
        startY: yPosition,
        head: [['Metric', 'Count']],
        body: statsData,
        theme: 'grid',
        headStyles: { fillColor: [59, 130, 246] },
        margin: { left: 14, right: 14 },
        tableWidth: 80
      });

      yPosition = doc.lastAutoTable.finalY + 12;

      // Risk Summary
      if (stats.regulatoryRisks > 0 || stats.qualityRisks > 0 || stats.timelineRisks > 0) {
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('Risk Summary', 14, yPosition);
        yPosition += 7;

        const riskData = [
          ['Regulatory Risks', stats.regulatoryRisks],
          ['Quality Risks', stats.qualityRisks],
          ['Timeline Risks', stats.timelineRisks]
        ];

        doc.autoTable({
          startY: yPosition,
          head: [['Risk Type', 'Count']],
          body: riskData,
          theme: 'grid',
          headStyles: { fillColor: [220, 38, 38] },
          margin: { left: 14, right: 14 },
          tableWidth: 80
        });

        yPosition = doc.lastAutoTable.finalY + 12;
      }

      // Phase Hierarchy Table
      if (yPosition > 200) {
        doc.addPage();
        yPosition = 20;
      }

      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Phase Hierarchy', 14, yPosition);
      yPosition += 7;

      if (phasesTree.length > 0) {
        const flatPhases = flattenPhaseTreeForExport(phasesTree);
        const phaseTableData = flatPhases.map(phase => [
          phase.indentedName,
          phase.statusDisplay,
          `${phase.progressValue}%`,
          phase.riskFlags,
          phase.phaseTypeDisplay
        ]);

        doc.autoTable({
          startY: yPosition,
          head: [['Phase Name', 'Status', 'Progress', 'Risks', 'Type']],
          body: phaseTableData,
          theme: 'striped',
          headStyles: { fillColor: [59, 130, 246] },
          margin: { left: 14, right: 14 },
          styles: { fontSize: 8, cellPadding: 2 },
          columnStyles: {
            0: { cellWidth: 60 },
            1: { cellWidth: 30 },
            2: { cellWidth: 20 },
            3: { cellWidth: 25 },
            4: { cellWidth: 25 }
          },
          didParseCell: (data) => {
            // Color code status
            if (data.column.index === 1 && data.section === 'body') {
              const status = data.cell.text[0];
              if (status === 'COMPLETE') {
                data.cell.styles.textColor = [16, 185, 129];
              } else if (status === 'IN PROGRESS') {
                data.cell.styles.textColor = [59, 130, 246];
              } else {
                data.cell.styles.textColor = [107, 114, 128];
              }
            }
            // Color code progress
            if (data.column.index === 2 && data.section === 'body') {
              const progress = parseInt(data.cell.text[0]);
              if (progress === 100) {
                data.cell.styles.textColor = [16, 185, 129];
                data.cell.styles.fontStyle = 'bold';
              } else if (progress >= 50) {
                data.cell.styles.textColor = [245, 158, 11];
              }
            }
          }
        });
      } else {
        doc.setFontSize(10);
        doc.setFont('helvetica', 'italic');
        doc.text('No phases available for this release', 14, yPosition);
      }

      // Save PDF
      const fileName = `${project.name.replace(/\s+/g, '_')}_Release_v${release.version}_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
    } catch (error) {
      console.error('Error exporting release PDF:', error);
      alert('Failed to export PDF. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const exportReleaseToPPT = async () => {
    setExporting(true);
    try {
      const release = releases.find(r => r.id === selectedRelease);
      if (!release) {
        setExporting(false);
        alert('No release selected');
        return;
      }

      const pptx = new pptxgen();
      const stats = calculatePhaseStats(phasesTree);

      // Slide 1 - Release Overview
      const slide1 = pptx.addSlide();
      slide1.background = { color: '1E40AF' };
      
      slide1.addText(project.name, {
        x: 0.5,
        y: 1.0,
        w: 9,
        h: 0.8,
        fontSize: 40,
        bold: true,
        color: 'FFFFFF',
        align: 'center'
      });

      slide1.addText(`Release v${release.version}`, {
        x: 0.5,
        y: 2.0,
        w: 9,
        h: 0.6,
        fontSize: 32,
        color: 'E0E7FF',
        align: 'center'
      });

      slide1.addText(release.name || 'Unnamed Release', {
        x: 0.5,
        y: 2.7,
        w: 9,
        h: 0.5,
        fontSize: 24,
        color: 'FFFFFF',
        align: 'center'
      });

      slide1.addText(`Status: ${getStatusLabel(release.status)}`, {
        x: 0.5,
        y: 3.5,
        w: 9,
        h: 0.4,
        fontSize: 18,
        color: 'FFFFFF',
        align: 'center'
      });

      if (release.start_date && release.end_date) {
        slide1.addText(`${formatDate(release.start_date)} - ${formatDate(release.end_date)}`, {
          x: 0.5,
          y: 4.0,
          w: 9,
          h: 0.3,
          fontSize: 14,
          color: 'E0E7FF',
          align: 'center'
        });
      }

      slide1.addText(`Generated: ${formatDate(new Date())}`, {
        x: 0.5,
        y: 5.0,
        w: 9,
        h: 0.3,
        fontSize: 12,
        color: 'FFFFFF',
        align: 'center'
      });

      // Slide 2 - Phase Breakdown
      const slide2 = pptx.addSlide();
      slide2.addText('Phase Breakdown', {
        x: 0.5,
        y: 0.3,
        w: 9,
        h: 0.6,
        fontSize: 32,
        bold: true,
        color: '1E40AF'
      });

      // Phase stats boxes
      const phaseBoxes = [
        { title: 'Total Phases', value: stats.total, color: '3B82F6', x: 0.5 },
        { title: 'Completed', value: stats.completed, color: '10B981', x: 2.8 },
        { title: 'In Progress', value: stats.inProgress, color: 'F59E0B', x: 5.1 },
        { title: 'Not Started', value: stats.notStarted, color: '6B7280', x: 7.4 }
      ];

      phaseBoxes.forEach(box => {
        slide2.addShape(pptx.ShapeType.rect, {
          x: box.x,
          y: 1.2,
          w: 2.0,
          h: 1.0,
          fill: { color: box.color }
        });
        slide2.addText(box.value.toString(), {
          x: box.x,
          y: 1.3,
          w: 2.0,
          h: 0.4,
          fontSize: 32,
          bold: true,
          color: 'FFFFFF',
          align: 'center'
        });
        slide2.addText(box.title, {
          x: box.x,
          y: 1.75,
          w: 2.0,
          h: 0.3,
          fontSize: 12,
          color: 'FFFFFF',
          align: 'center'
        });
      });

      // Status distribution chart
      if (stats.total > 0) {
        const chartData = [
          { name: 'Completed', labels: ['Completed'], values: [stats.completed] },
          { name: 'In Progress', labels: ['In Progress'], values: [stats.inProgress] },
          { name: 'Not Started', labels: ['Not Started'], values: [stats.notStarted] }
        ];

        slide2.addChart(pptx.ChartType.pie, chartData, {
          x: 0.5,
          y: 2.5,
          w: 4.5,
          h: 3,
          showLegend: true,
          showTitle: false,
          chartColors: ['10B981', 'F59E0B', '6B7280']
        });
      }

      // Risk summary
      if (stats.regulatoryRisks > 0 || stats.qualityRisks > 0 || stats.timelineRisks > 0) {
        slide2.addText('Risk Summary', {
          x: 5.5,
          y: 2.5,
          w: 4,
          h: 0.4,
          fontSize: 20,
          bold: true,
          color: '1E40AF'
        });

        const riskData = [
          [
            { text: 'Risk Type', options: { bold: true, color: 'FFFFFF', fill: 'DC2626' } },
            { text: 'Count', options: { bold: true, color: 'FFFFFF', fill: 'DC2626' } }
          ],
          ['Regulatory', stats.regulatoryRisks.toString()],
          ['Quality', stats.qualityRisks.toString()],
          ['Timeline', stats.timelineRisks.toString()]
        ];

        slide2.addTable(riskData, {
          x: 5.5,
          y: 3.0,
          w: 4,
          colW: [2.5, 1.5],
          fontSize: 14,
          border: { pt: 1, color: 'CCCCCC' },
          align: 'center',
          valign: 'middle'
        });
      }

      // Slide 3+ - Detailed Phase Slides
      if (phasesTree.length > 0) {
        const flatPhases = flattenPhaseTreeForExport(phasesTree);
        
        // Group phases by parent (show top-level phases first)
        const topLevelPhases = flatPhases.filter(p => p.level === 0);
        
        // Create a slide for detailed phase listing
        const slide3 = pptx.addSlide();
        slide3.addText('Phase Hierarchy', {
          x: 0.5,
          y: 0.3,
          w: 9,
          h: 0.6,
          fontSize: 28,
          bold: true,
          color: '1E40AF'
        });

        const phaseTableData = [
          [
            { text: 'Phase Name', options: { bold: true, color: 'FFFFFF', fill: '3B82F6' } },
            { text: 'Status', options: { bold: true, color: 'FFFFFF', fill: '3B82F6' } },
            { text: 'Progress', options: { bold: true, color: 'FFFFFF', fill: '3B82F6' } },
            { text: 'Risks', options: { bold: true, color: 'FFFFFF', fill: '3B82F6' } },
            { text: 'Type', options: { bold: true, color: 'FFFFFF', fill: '3B82F6' } }
          ]
        ];

        // Add up to 15 phases per slide
        flatPhases.slice(0, 15).forEach(phase => {
          phaseTableData.push([
            phase.indentedName.substring(0, 40), // Truncate long names
            phase.statusDisplay,
            `${phase.progressValue}%`,
            phase.riskFlags,
            phase.phaseTypeDisplay
          ]);
        });

        slide3.addTable(phaseTableData, {
          x: 0.3,
          y: 1.0,
          w: 9.4,
          colW: [3.5, 1.8, 1.2, 1.5, 1.4],
          fontSize: 10,
          border: { pt: 1, color: 'CCCCCC' },
          align: 'left',
          valign: 'middle',
          autoPage: false
        });

        // If more than 15 phases, create additional slides
        if (flatPhases.length > 15) {
          for (let i = 15; i < flatPhases.length; i += 20) {
            const slideExtra = pptx.addSlide();
            slideExtra.addText('Phase Hierarchy (continued)', {
              x: 0.5,
              y: 0.3,
              w: 9,
              h: 0.5,
              fontSize: 24,
              bold: true,
              color: '1E40AF'
            });

            const extraTableData = [
              [
                { text: 'Phase Name', options: { bold: true, color: 'FFFFFF', fill: '3B82F6' } },
                { text: 'Status', options: { bold: true, color: 'FFFFFF', fill: '3B82F6' } },
                { text: 'Progress', options: { bold: true, color: 'FFFFFF', fill: '3B82F6' } },
                { text: 'Risks', options: { bold: true, color: 'FFFFFF', fill: '3B82F6' } },
                { text: 'Type', options: { bold: true, color: 'FFFFFF', fill: '3B82F6' } }
              ]
            ];

            flatPhases.slice(i, i + 20).forEach(phase => {
              extraTableData.push([
                phase.indentedName.substring(0, 40),
                phase.statusDisplay,
                `${phase.progressValue}%`,
                phase.riskFlags,
                phase.phaseTypeDisplay
              ]);
            });

            slideExtra.addTable(extraTableData, {
              x: 0.3,
              y: 0.9,
              w: 9.4,
              colW: [3.5, 1.8, 1.2, 1.5, 1.4],
              fontSize: 10,
              border: { pt: 1, color: 'CCCCCC' },
              align: 'left',
              valign: 'middle'
            });
          }
        }
      }

      // Final Slide - Summary
      const finalSlide = pptx.addSlide();
      finalSlide.addText('Summary & Recommendations', {
        x: 0.5,
        y: 0.3,
        w: 9,
        h: 0.6,
        fontSize: 28,
        bold: true,
        color: '1E40AF'
      });

      const summaryPoints = [
        `Total phases tracked: ${stats.total}`,
        `Completion rate: ${stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0}%`,
        `Phases requiring attention: ${stats.regulatoryRisks + stats.qualityRisks + stats.timelineRisks}`,
        ''
      ];

      if (stats.regulatoryRisks > 0) {
        summaryPoints.push(`⚠ ${stats.regulatoryRisks} phases flagged with regulatory risks`);
      }
      if (stats.qualityRisks > 0) {
        summaryPoints.push(`⚠ ${stats.qualityRisks} phases flagged with quality risks`);
      }
      if (stats.timelineRisks > 0) {
        summaryPoints.push(`⚠ ${stats.timelineRisks} phases flagged with timeline risks`);
      }

      summaryPoints.push('', 'Recommendations:');
      summaryPoints.push('• Monitor phases with risk flags closely');
      summaryPoints.push('• Ensure dependencies between DEV→QA→PQ are tracked');
      summaryPoints.push('• Review phases with <50% progress for potential blockers');

      finalSlide.addText(summaryPoints.join('\n'), {
        x: 0.5,
        y: 1.2,
        w: 9,
        h: 4,
        fontSize: 16,
        color: '1F2937',
        align: 'left',
        valign: 'top'
      });

      // Save PPTX
      const fileName = `${project.name.replace(/\s+/g, '_')}_Release_v${release.version}_${new Date().toISOString().split('T')[0]}.pptx`;
      await pptx.writeFile({ fileName });
    } catch (error) {
      console.error('Error exporting release PPT:', error);
      alert('Failed to export PowerPoint. Please try again.');
    } finally {
      setExporting(false);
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
            {project.start_date ? format(new Date(project.start_date), 'MMM d, yyyy') : 'Not set'}
          </div>
        </div>
        <div className="info-card">
          <div className="info-label">End Date</div>
          <div className="info-value">
            {project.end_date ? format(new Date(project.end_date), 'MMM d, yyyy') : 'Not set'}
          </div>
        </div>
        <div className="info-card">
          <div className="info-label">Total Releases</div>
          <div className="info-value">{releases.length}</div>
        </div>
      </div>

      {/* Releases Section */}
      <div className="section-with-action">
        <h2>
          <GitBranch size={24} />
          Releases
        </h2>
        {user?.role !== 'elt' && (
          <button className="btn btn-primary btn-sm" onClick={() => setReleaseModalState({ show: true, editRelease: null })}>
            <Plus size={16} />
            New Release
          </button>
        )}
      </div>

      {releases.length === 0 ? (
        <div className="empty-state-box">
          <GitBranch size={48} />
          <p>No releases yet</p>
          {user?.role !== 'elt' && (
            <button className="btn btn-primary" onClick={() => setReleaseModalState({ show: true, editRelease: null })}>
              Create First Release
            </button>
          )}
        </div>
      ) : (
        <div className="releases-grid">
          {releases.map((release) => (
            <div 
              key={release.id} 
              className={`release-card ${selectedRelease === release.id ? 'selected' : ''}`}
              onClick={() => setSelectedRelease(release.id)}
            >
              <div className="release-header">
                <div>
                  <div className="release-version">v{release.version}</div>
                  <div className="release-name">{release.name || 'Unnamed Release'}</div>
                </div>
                {user?.role !== 'elt' ? (
                  <div className="release-card-actions">
                    <span className={`status-badge status-${release.status.replace('_', '-')}`}>
                      {release.status.replace('_', ' ')}
                    </span>
                    <button
                      className="release-action-button edit-button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleEditRelease(release);
                      }}
                      title="Edit release"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      className="release-action-button delete-button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleDeleteRelease(release.id);
                      }}
                      title="Delete release"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ) : (
                  <span className={`status-badge status-${release.status.replace('_', '-')}`}>
                    {release.status.replace('_', ' ')}
                  </span>
                )}
              </div>
              {release.description && <p className="release-description">{release.description}</p>}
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
      )}

      {/* Phases Section - Only show if a release is selected */}
      {selectedRelease && (
        <>
          <div className="section-with-action mt-5">
            <h2>Phases for {releases.find(r => r.id === selectedRelease)?.name || `v${releases.find(r => r.id === selectedRelease)?.version}`}</h2>
            <div className="export-buttons">
              <button 
                onClick={exportReleaseToPDF} 
                className="btn btn-export btn-export-pdf btn-sm"
                disabled={exporting}
              >
                <FileText size={16} />
                {exporting ? 'Exporting...' : 'Export PDF'}
              </button>
              <button 
                onClick={exportReleaseToPPT} 
                className="btn btn-export btn-export-ppt btn-sm"
                disabled={exporting}
              >
                <Presentation size={16} />
                {exporting ? 'Exporting...' : 'Export PPT'}
              </button>
              {user?.role !== 'elt' && (
                <button 
                  className="btn btn-success btn-sm" 
                  onClick={() => {
                    setParentPhaseForNew(null);
                    setShowPhaseModal(true);
                  }}
                >
                  <Plus size={16} />
                  Add Phase
                </button>
              )}
            </div>
          </div>

          {phasesTree.length === 0 ? (
            <div className="empty-state-box">
              <p>No phases for this release</p>
              {user?.role !== 'elt' && (
                <button 
                  className="btn btn-success" 
                  onClick={() => {
                    setParentPhaseForNew(null);
                    setShowPhaseModal(true);
                  }}
                >
                  Add First Phase
                </button>
              )}
            </div>
          ) : (
            <div className="phases-tree-container">
              {phasesTree.map((phase) => (
                <PhaseTreeNode
                  key={phase.id}
                  phase={phase}
                  level={0}
                  siblings={phasesTree}
                  isReadOnly={user?.role === 'elt'}
                  onUpdate={handleUpdatePhase}
                  onDelete={handleDeletePhase}
                  onAddSubPhase={(parentId) => {
                    setParentPhaseForNew(parentId);
                    setShowPhaseModal(true);
                  }}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Modals */}
      {releaseModalState.show && (
        <ReleaseModal
          projectId={id}
          releaseToEdit={releaseModalState.editRelease}
          releases={releases}
          onClose={() => setReleaseModalState({ show: false, editRelease: null })}
          onSuccess={fetchProjectData}
          onCopyPhases={copyPhasesFromRelease}
          isCopyingPhases={isCopyingPhases}
        />
      )}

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

// Recursive Phase Tree Component with inline editing
const PhaseTreeNode = ({ phase, level, siblings, onUpdate, onDelete, onAddSubPhase, isReadOnly }) => {
  const [expanded, setExpanded] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editValues, setEditValues] = useState({
    phase_name: phase.phase_name,
    status: phase.status,
    percentage: phase.percentage,
    risk_regulatory: phase.risk_regulatory || 0,
    risk_quality: phase.risk_quality || 0,
    risk_timeline: phase.risk_timeline || 0,
    phase_type: phase.phase_type || 'general'
  });

  const hasChildren = phase.children && phase.children.length > 0;
  const dependencyType = !isEditing && siblings ? (() => {
    const currentOrder = phase.order_index ?? 0;
    if (phase.phase_type === 'qa') {
      const devSibling = siblings.find(
        (sibling) => sibling.phase_type === 'dev' && (sibling.order_index ?? 0) < currentOrder
      );
      return devSibling ? 'Dev' : null;
    }
    if (phase.phase_type === 'pq') {
      const qaSibling = siblings.find(
        (sibling) => sibling.phase_type === 'qa' && (sibling.order_index ?? 0) < currentOrder
      );
      return qaSibling ? 'QA' : null;
    }
    return null;
  })() : null;

  const handleSave = () => {
    onUpdate(phase.id, editValues);
    setIsEditing(false);
  };

  const handlePercentageChange = (value) => {
                style={{ width: '80px' }}
              />
              <div className="risk-checkboxes">
                <div className="risk-checkbox-item">
                  <input
                    type="checkbox"
                    id={`risk-reg-${phase.id}`}
                    checked={editValues.risk_regulatory === 1}
                    onChange={(e) => setEditValues({ ...editValues, risk_regulatory: e.target.checked ? 1 : 0 })}
                  />
                  <label htmlFor={`risk-reg-${phase.id}`}>Regulatory</label>
                </div>
                <div className="risk-checkbox-item">
                  <input
                    type="checkbox"
                    id={`risk-qual-${phase.id}`}
                    checked={editValues.risk_quality === 1}
                    onChange={(e) => setEditValues({ ...editValues, risk_quality: e.target.checked ? 1 : 0 })}
                  />
                  <label htmlFor={`risk-qual-${phase.id}`}>Quality</label>
                </div>
                <div className="risk-checkbox-item">
                  <input
                    type="checkbox"
                    id={`risk-time-${phase.id}`}
                    checked={editValues.risk_timeline === 1}
                    onChange={(e) => setEditValues({ ...editValues, risk_timeline: e.target.checked ? 1 : 0 })}
                  />
                  <label htmlFor={`risk-time-${phase.id}`}>Timeline</label>
                </div>
              </div>
              <select
                className="form-control form-control-sm"
                value={editValues.phase_type}
                onChange={(e) => setEditValues({ ...editValues, phase_type: e.target.value })}
                style={{ width: '120px' }}
              >
                <option value="general">General</option>
                <option value="dev">Dev</option>
                <option value="qa">QA</option>
                <option value="pq">PQ</option>
              </select>
          </div>
        </div>

        <div className="phase-node-right">
          {isEditing ? (
                style={{ width: '140px' }}
              {phase.phase_type && phase.phase_type !== 'general' && (
                <span className={`phase-type-badge ${phase.phase_type}`}>
                  {phase.phase_type.toUpperCase()}
                </span>
              )}
              >
                <option value="not_started">Not Started</option>
                <option value="in_progress">In Progress</option>
                <option value="complete">Complete</option>
              </select>
              <input
                type="number"
                className="form-control form-control-sm"
              </div>
              <div className="risk-badges">
                {phase.risk_regulatory === 1 && (
                  <div className="risk-badge" title="Regulatory Risk">
                    <Flag size={14} color="#dc2626" />
                  </div>
                )}
                {phase.risk_quality === 1 && (
                  <div className="risk-badge" title="Quality Risk">
                    <AlertTriangle size={14} color="#ea580c" />
                  </div>
                )}
                {phase.risk_timeline === 1 && (
                  <div className="risk-badge" title="Timeline Risk">
                    <Clock size={14} color="#ca8a04" />
                  </div>
                )}
              </div>
                                  type="checkbox"
                                  id={`risk-qual-${phase.id}`}
                                  checked={editValues.risk_quality === 1}
                                  onChange={(e) => setEditValues({ ...editValues, risk_quality: e.target.checked ? 1 : 0 })}
                                />
                                <label htmlFor={`risk-qual-${phase.id}`}>Quality</label>
                              </div>
                              <div className="risk-checkbox-item">
                                <input
                                  type="checkbox"
                                  id={`risk-time-${phase.id}`}
                                  checked={editValues.risk_timeline === 1}
                                  onChange={(e) => setEditValues({ ...editValues, risk_timeline: e.target.checked ? 1 : 0 })}
                                />
                                <label htmlFor={`risk-time-${phase.id}`}>Timeline</label>
                              </div>
                            </div>
                            <select
                              className="form-control form-control-sm"
                              value={editValues.phase_type}
                              onChange={(e) => setEditValues({ ...editValues, phase_type: e.target.value })}
                              style={{ width: '120px' }}
                            >
                              <option value="general">General</option>
                              <option value="dev">Dev</option>
                              <option value="qa">QA</option>
                              <option value="pq">PQ</option>
                            </select>
              />
            </>
          ) : (
            <>
              <span className={`status-badge status-${phase.status.replace('_', '-')}`}>
                {phase.status.replace('_', ' ')}
                            {phase.phase_type && phase.phase_type !== 'general' && (
                              <span className={`phase-type-badge ${phase.phase_type}`}>
                                {phase.phase_type.toUpperCase()}
                              </span>
                            )}
              </span>
              <div className="progress-inline">
                <div className="progress-bar-container">
                  <div
                    className="progress-bar"
                    style={{ width: `${phase.percentage}%` }}
                  />
                </div>
                <span className="text-muted text-sm">{phase.percentage}%</span>
                            <div className="risk-badges">
                              {phase.risk_regulatory === 1 && (
                                <div className="risk-badge" title="Regulatory Risk">
                                  <Flag size={14} color="#dc2626" />
                                </div>
                              )}
                              {phase.risk_quality === 1 && (
                                <div className="risk-badge" title="Quality Risk">
                                  <AlertTriangle size={14} color="#ea580c" />
                                </div>
                              )}
                              {phase.risk_timeline === 1 && (
                                <div className="risk-badge" title="Timeline Risk">
                                  <Clock size={14} color="#ca8a04" />
                                </div>
                              )}
                            </div>
              </div>
            </>
          )}

          {!isReadOnly && (
            <div className="phase-actions">
              {isEditing ? (
                <>
                  <button
                    className="btn-icon"
                    onClick={handleSave}
                    title="Save"
                  >
                    <Save size={16} />
                  </button>
                  <button
                    className="btn-icon"
                    onClick={() => {
                      setIsEditing(false);
                      setEditValues({
                        phase_name: phase.phase_name,
                        status: phase.status,
                        percentage: phase.percentage,
                        risk_regulatory: phase.risk_regulatory || 0,
                        risk_quality: phase.risk_quality || 0,
                        risk_timeline: phase.risk_timeline || 0,
                        phase_type: phase.phase_type || 'general'
                      });
                    }}
                    title="Cancel"
                  >
                    <X size={16} />
                  </button>
                </>
              ) : (
                <>
                  <button
                    className="btn-icon"
                    onClick={() => setIsEditing(true)}
                    title="Edit"
                  >
                    <Edit2 size={16} />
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
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {!isEditing && dependencyType && (
        <div className="dependency-indicator" style={{ marginLeft: `${level * 2}rem` }}>
          <ArrowRight size={12} />
          <span>Depends on {dependencyType}</span>
        </div>
      )}

      {hasChildren && expanded && (
        <div className="phase-children">
          {phase.children.map((child) => (
            <PhaseTreeNode
              key={child.id}
              phase={child}
              level={level + 1}
              siblings={phase.children}
              isReadOnly={isReadOnly}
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

const ReleaseModal = ({ projectId, releaseToEdit, releases, onClose, onSuccess, onCopyPhases, isCopyingPhases }) => {
  const [formData, setFormData] = useState(
    releaseToEdit || {
      version: '',
      name: '',
      description: '',
      start_date: '',
      end_date: '',
      status: 'planned'
    }
  );
  const [copyFromReleaseId, setCopyFromReleaseId] = useState(null);

  const isEditMode = !!releaseToEdit;

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      let newReleaseId;

      if (isEditMode) {
        await api.updateRelease(releaseToEdit.id, formData);
        newReleaseId = releaseToEdit.id;
      } else {
        const response = await api.createRelease(projectId, formData);
        newReleaseId = response.id;

        // Copy phases from selected release if in create mode
        if (copyFromReleaseId && !isCopyingPhases) {
          await onCopyPhases(newReleaseId, copyFromReleaseId);
        }
      }

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error saving release:', error);
      if (isEditMode) {
        alert('Failed to update release. Version may already exist.');
      } else {
        alert('Failed to create release. Version may already exist.');
      }
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <h3>{isEditMode ? 'Edit Release' : 'Create New Release'}</h3>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="card-body">
            <div className="grid grid-cols-2">
              <div className="form-group">
                <label className="form-label">Version *</label>
                <input
                  type="text"
                  className="form-control"
                  disabled={isEditMode}
                  value={formData.version}
                  onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                  placeholder="1.0, 2.0, 1.1"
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
                placeholder="What's included in this release?"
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
            {!isEditMode && releases && releases.length > 0 && (
              <div className="form-group">
                <label className="form-label">Copy Phases From (Optional)</label>
                <select
                  className="form-control"
                  value={copyFromReleaseId || ''}
                  onChange={(e) => setCopyFromReleaseId(e.target.value ? parseInt(e.target.value) : null)}
                  disabled={isCopyingPhases}
                >
                  <option value="">None</option>
                  {releases.map((release) => (
                    <option key={release.id} value={release.id}>
                      v{release.version} - {release.name || 'Unnamed Release'}
                    </option>
                  ))}
                </select>
                {isCopyingPhases && <small className="text-muted">Copying phases...</small>}
              </div>
            )}
          </div>
          <div className="card-footer" style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isCopyingPhases}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isCopyingPhases}>
              {isEditMode ? 'Update Release' : 'Create Release'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const PhaseModal = ({ parentPhaseId, onClose, onSubmit }) => {
  const [phaseName, setPhaseName] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      phase_name: phaseName,
      parent_id: parentPhaseId
    });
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
                value={phaseName}
                onChange={(e) => setPhaseName(e.target.value)}
                placeholder="e.g., Front End Development, Unit Testing, Code Review"
                required
                autoFocus
              />
              <small className="text-muted">
                {parentPhaseId ? 'This will be created as a sub-phase' : 'This will be created as a top-level phase'}
              </small>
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

export default ProjectDetail;
