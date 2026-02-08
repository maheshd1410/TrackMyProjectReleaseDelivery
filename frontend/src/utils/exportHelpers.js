import html2canvas from 'html2canvas';

/**
 * Format date consistently for exports
 * @param {Date|string} date - Date to format
 * @returns {string} Formatted date string
 */
export const formatDate = (date) => {
  if (!date) return 'N/A';
  const d = new Date(date);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

/**
 * Get hex color for status badges
 * @param {string} status - Status value
 * @returns {string} Hex color code
 */
export const getStatusColor = (status) => {
  const statusColors = {
    'not_started': '#6b7280',
    'in_progress': '#3b82f6',
    'complete': '#10b981',
    'on_hold': '#f59e0b',
    'released': '#10b981'
  };
  return statusColors[status] || '#6b7280';
};

/**
 * Get text/symbol for risk flags
 * @param {string} riskType - Risk type (regulatory, quality, timeline)
 * @returns {string} Risk icon text
 */
export const getRiskIcon = (riskType) => {
  const riskIcons = {
    'regulatory': 'R',
    'quality': 'Q',
    'timeline': 'T'
  };
  return riskIcons[riskType] || '';
};

/**
 * Calculate phase statistics from phase tree
 * @param {Array} phasesTree - Hierarchical phase array
 * @returns {Object} Phase statistics
 */
export const calculatePhaseStats = (phasesTree) => {
  const stats = {
    total: 0,
    completed: 0,
    inProgress: 0,
    notStarted: 0,
    regulatoryRisks: 0,
    qualityRisks: 0,
    timelineRisks: 0
  };

  const countPhases = (phases) => {
    phases.forEach(phase => {
      stats.total++;
      if (phase.status === 'complete') stats.completed++;
      else if (phase.status === 'in_progress') stats.inProgress++;
      else if (phase.status === 'not_started') stats.notStarted++;

      if (phase.risk_regulatory) stats.regulatoryRisks++;
      if (phase.risk_quality) stats.qualityRisks++;
      if (phase.risk_timeline) stats.timelineRisks++;

      if (phase.children && phase.children.length > 0) {
        countPhases(phase.children);
      }
    });
  };

  countPhases(phasesTree);
  return stats;
};

/**
 * Flatten phase tree for export with indentation
 * @param {Array} phases - Hierarchical phase array
 * @param {number} level - Current indentation level
 * @param {Array} result - Accumulator for results
 * @returns {Array} Flattened phase array with level information
 */
export const flattenPhaseTreeForExport = (phases, level = 0, result = []) => {
  phases.forEach(phase => {
    const indent = '  '.repeat(level);
    const phaseName = phase.phase_name || phase.name || 'Unnamed';
    const progressValue = phase.percentage !== undefined ? phase.percentage : (phase.completion_percentage || 0);
    result.push({
      ...phase,
      level,
      indentedName: `${indent}${phaseName}`,
      progressValue,
      riskFlags: [
        phase.risk_regulatory ? 'R' : '',
        phase.risk_quality ? 'Q' : '',
        phase.risk_timeline ? 'T' : ''
      ].filter(Boolean).join(', ') || 'None',
      phaseTypeDisplay: phase.phase_type ? phase.phase_type.toUpperCase() : 'GENERAL',
      statusDisplay: phase.status.replace('_', ' ').toUpperCase()
    });

    if (phase.children && phase.children.length > 0) {
      flattenPhaseTreeForExport(phase.children, level + 1, result);
    }
  });

  return result;
};

/**
 * Capture chart as base64 image using html2canvas
 * @param {string} elementId - DOM element ID or className to capture
 * @returns {Promise<string>} Base64 data URL of captured image
 */
export const captureChartAsImage = async (elementId) => {
  try {
    // Find element by ID or className
    const element = document.getElementById(elementId) || 
                    document.querySelector(`.${elementId}`);
    
    if (!element) {
      console.warn(`Element ${elementId} not found for chart capture`);
      return null;
    }

    const canvas = await html2canvas(element, {
      backgroundColor: '#ffffff',
      scale: 2, // Higher quality
      logging: false
    });

    return canvas.toDataURL('image/png');
  } catch (error) {
    console.error('Error capturing chart:', error);
    return null;
  }
};

/**
 * Get status label for display
 * @param {string} status - Status value
 * @returns {string} Display label
 */
export const getStatusLabel = (status) => {
  const labels = {
    'not_started': 'Not Started',
    'in_progress': 'In Progress',
    'complete': 'Complete',
    'on_hold': 'On Hold',
    'released': 'Released'
  };
  return labels[status] || status;
};

/**
 * Get phase type color for PPT
 * @param {string} phaseType - Phase type value
 * @returns {string} Hex color code
 */
export const getPhaseTypeColor = (phaseType) => {
  const colors = {
    'dev': '#3b82f6',
    'qa': '#f59e0b',
    'pq': '#10b981',
    'general': '#6b7280'
  };
  return colors[phaseType] || colors.general;
};
