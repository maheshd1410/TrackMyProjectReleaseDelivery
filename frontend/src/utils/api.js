const API_URL = 'http://localhost:5000/api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };
};

export const api = {
  // Projects
  getProjects: async () => {
    const response = await fetch(`${API_URL}/projects`, {
      headers: getAuthHeaders()
    });
    return response.json();
  },

  getProject: async (id) => {
    const response = await fetch(`${API_URL}/projects/${id}`, {
      headers: getAuthHeaders()
    });
    return response.json();
  },

  createProject: async (projectData) => {
    const response = await fetch(`${API_URL}/projects`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(projectData)
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Project creation failed');
    }
    return data;
  },

  updateProject: async (id, projectData) => {
    const response = await fetch(`${API_URL}/projects/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(projectData)
    });
    return response.json();
  },

  deleteProject: async (id) => {
    const response = await fetch(`${API_URL}/projects/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Project deletion failed');
    }
    return data;
  },

  // Releases (V2)
  getReleases: async (projectId) => {
    const response = await fetch(`${API_URL}/projects/${projectId}/releases`, {
      headers: getAuthHeaders()
    });
    return response.json();
  },

  getRelease: async (releaseId) => {
    const response = await fetch(`${API_URL}/releases/${releaseId}`, {
      headers: getAuthHeaders()
    });
    return response.json();
  },

  createRelease: async (projectId, releaseData) => {
    const response = await fetch(`${API_URL}/projects/${projectId}/releases`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(releaseData)
    });
    return response.json();
  },

  updateRelease: async (releaseId, releaseData) => {
    const response = await fetch(`${API_URL}/releases/${releaseId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(releaseData)
    });
    return response.json();
  },

  deleteRelease: async (releaseId) => {
    const response = await fetch(`${API_URL}/releases/${releaseId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return response.json();
  },

  // Phases (V2 - belong to releases now)
  getReleasePhases: async (releaseId) => {
    const response = await fetch(`${API_URL}/releases/${releaseId}/phases`, {
      headers: getAuthHeaders()
    });
    return response.json();
  },

  getReleasePhasesTree: async (releaseId) => {
    const response = await fetch(`${API_URL}/releases/${releaseId}/phases/tree`, {
      headers: getAuthHeaders()
    });
    return response.json();
  },

  getSubPhases: async (phaseId) => {
    const response = await fetch(`${API_URL}/phases/${phaseId}/subphases`, {
      headers: getAuthHeaders()
    });
    return response.json();
  },

  createPhase: async (releaseId, phaseData) => {
    const response = await fetch(`${API_URL}/releases/${releaseId}/phases`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(phaseData)
    });
    return response.json();
  },

  updatePhase: async (phaseId, phaseData) => {
    const response = await fetch(`${API_URL}/phases/${phaseId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(phaseData)
    });
    return response.json();
  },

  deletePhase: async (phaseId) => {
    const response = await fetch(`${API_URL}/phases/${phaseId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return response.json();
  },

  // Assignments
  getProjectAssignments: async (projectId) => {
    const response = await fetch(`${API_URL}/projects/${projectId}/assignments`, {
      headers: getAuthHeaders()
    });
    return response.json();
  },

  assignUserToProject: async (projectId, userId, role) => {
    const response = await fetch(`${API_URL}/projects/${projectId}/assignments`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ user_id: userId, role })
    });
    return response.json();
  },

  // Users
  getUsers: async () => {
    const response = await fetch(`${API_URL}/users`, {
      headers: getAuthHeaders()
    });
    return response.json();
  },

  createUser: async (userData) => {
    const response = await fetch(`${API_URL}/users`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(userData)
    });
    return response.json();
  },

  // Dashboard
  getDashboardStats: async () => {
    const response = await fetch(`${API_URL}/dashboard/stats`, {
      headers: getAuthHeaders()
    });
    return response.json();
  },

  getDashboardProgress: async () => {
    const response = await fetch(`${API_URL}/dashboard/progress`, {
      headers: getAuthHeaders()
    });
    return response.json();
  }
};
