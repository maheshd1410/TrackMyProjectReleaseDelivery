const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Database connection
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

// Middleware
app.use(cors());
app.use(express.json());

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access denied' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// Role-based authorization middleware
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
};

// ============== AUTH ROUTES ==============

// Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;

  db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  });
});

// Get current user
app.get('/api/auth/me', authenticateToken, (req, res) => {
  db.get('SELECT id, username, email, role FROM users WHERE id = ?', [req.user.id], (err, user) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(user);
  });
});

// ============== USER ROUTES ==============

// Get all users (admin only)
app.get('/api/users', authenticateToken, authorize('admin'), (req, res) => {
  db.all('SELECT id, username, email, role, created_at FROM users', [], (err, users) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(users);
  });
});

// Create user (admin only)
app.post('/api/users', authenticateToken, authorize('admin'), async (req, res) => {
  const { username, email, password, role } = req.body;

  const passwordHash = await bcrypt.hash(password, 10);

  db.run(
    'INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)',
    [username, email, passwordHash, role],
    function (err) {
      if (err) {
        return res.status(400).json({ error: 'User creation failed' });
      }
      res.status(201).json({ id: this.lastID, username, email, role });
    }
  );
});

// ============== PROJECT ROUTES ==============

// Get all projects (with filtering based on role)
app.get('/api/projects', authenticateToken, (req, res) => {
  let query = `
    SELECT p.*, u.username as owner_name
    FROM projects p
    JOIN users u ON p.owner_id = u.id
  `;
  let params = [];

  if (req.user.role === 'manager') {
    query += ' WHERE p.owner_id = ?';
    params.push(req.user.id);
  } else if (req.user.role === 'member') {
    query = `
      SELECT p.*, u.username as owner_name
      FROM projects p
      JOIN users u ON p.owner_id = u.id
      JOIN project_assignments pa ON p.id = pa.project_id
      WHERE pa.user_id = ?
    `;
    params.push(req.user.id);
  }

  db.all(query, params, (err, projects) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(projects);
  });
});

// Get single project
app.get('/api/projects/:id', authenticateToken, (req, res) => {
  db.get(
    'SELECT p.*, u.username as owner_name FROM projects p JOIN users u ON p.owner_id = u.id WHERE p.id = ?',
    [req.params.id],
    (err, project) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!project) {
        return res.status(404).json({ error: 'Project not found' });
      }
      res.json(project);
    }
  );
});

// Create project
app.post('/api/projects', authenticateToken, authorize('admin', 'manager'), (req, res) => {
  const { name, description, start_date, end_date, status } = req.body;
  const owner_id = req.user.role === 'admin' ? req.body.owner_id : req.user.id;

  db.get(
    'SELECT COUNT(*) as count FROM projects WHERE LOWER(name) = LOWER(?)',
    [name],
    (err, result) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (result.count > 0) {
        return res.status(400).json({ error: 'Project name already exists' });
      }

      db.run(
        'INSERT INTO projects (name, description, owner_id, start_date, end_date, status) VALUES (?, ?, ?, ?, ?, ?)',
        [name, description, owner_id, start_date, end_date, status || 'active'],
        function (err) {
          if (err) {
            return res.status(400).json({ error: 'Project creation failed' });
          }
          const projectId = this.lastID;
          res.status(201).json({ id: projectId, name, description, owner_id, start_date, end_date, status });
        }
      );
    }
  );
});

// Update project
app.put('/api/projects/:id', authenticateToken, authorize('admin', 'manager'), (req, res) => {
  const { name, description, start_date, end_date, status } = req.body;

  db.run(
    'UPDATE projects SET name = ?, description = ?, start_date = ?, end_date = ?, status = ? WHERE id = ?',
    [name, description, start_date, end_date, status, req.params.id],
    function (err) {
      if (err) {
        return res.status(400).json({ error: 'Project update failed' });
      }
      res.json({ id: req.params.id, name, description, start_date, end_date, status });
    }
  );
});

// Delete project
app.delete('/api/projects/:id', authenticateToken, authorize('admin', 'manager'), (req, res) => {
  db.run('DELETE FROM projects WHERE id = ?', [req.params.id], function (err) {
    if (err) {
      return res.status(400).json({ error: 'Project deletion failed' });
    }
    res.json({ message: 'Project deleted successfully' });
  });
});

// ============== PHASE ROUTES ==============

// Helper function to cascade phase completion to all descendants
const cascadePhaseCompletion = (db, phaseId, callback, visited = new Set()) => {
  console.log('Cascading completion to descendants of phase:', phaseId);
  
  // Cycle detection: if this phase was already visited, skip to prevent infinite recursion
  if (visited.has(phaseId)) {
    console.log('Phase', phaseId, 'already visited, skipping to prevent cycle');
    return callback(null);
  }
  
  // Mark this phase as visited
  visited.add(phaseId);
  
  // Query all direct children of this phase
  db.all('SELECT id FROM phases WHERE parent_id = ?', [phaseId], (err, children) => {
    if (err) {
      console.error('Error querying children phases:', err);
      return callback(err);
    }
    
    // Base case: no children, cascade complete
    if (!children || children.length === 0) {
      return callback(null);
    }
    
    let completedCount = 0;
    const totalChildren = children.length;
    let cascadeError = null;
    
    // Update each child and recursively cascade to their descendants
    children.forEach(child => {
      db.run(
        'UPDATE phases SET percentage = 100, status = ? WHERE id = ?',
        ['complete', child.id],
        function (updateErr) {
          if (updateErr) {
            console.error('Error updating child phase:', updateErr);
            cascadeError = updateErr;
          }
          
          // Recursively cascade to this child's descendants, passing visited set
          cascadePhaseCompletion(db, child.id, (recursiveErr) => {
            if (recursiveErr) {
              console.error('Error in recursive cascade:', recursiveErr);
              cascadeError = recursiveErr;
            }
            
            completedCount++;
            
            // Once all children are processed, call the main callback
            if (completedCount === totalChildren) {
              callback(cascadeError);
            }
          }, visited);
        }
      );
    });
  });
};

// Helper function to log phase audit trail
const logPhaseAudit = (db, phaseId, userId, changedField, oldValue, newValue, callback) => {
  db.run(
    'INSERT INTO phase_audits (phase_id, user_id, changed_field, old_value, new_value) VALUES (?, ?, ?, ?, ?)',
    [phaseId, userId, changedField, String(oldValue), String(newValue)],
    (err) => {
      if (err) {
        console.error('Error logging phase audit:', err);
      }
      // Call callback even on error - audit logging should not block operations
      callback(err);
    }
  );
};

// Get phases for a release (flat list)
app.get('/api/releases/:releaseId/phases', authenticateToken, (req, res) => {
  db.all(
    'SELECT * FROM phases WHERE release_id = ? ORDER BY order_index',
    [req.params.releaseId],
    (err, phases) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(phases);
    }
  );
});

// Get hierarchical phase tree for a release
app.get('/api/releases/:releaseId/phases/tree', authenticateToken, (req, res) => {
  db.all(
    'SELECT * FROM phases WHERE release_id = ? ORDER BY order_index',
    [req.params.releaseId],
    (err, allPhases) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      // Build hierarchical structure
      const phaseMap = {};
      const rootPhases = [];
      
      allPhases.forEach(phase => {
        phaseMap[phase.id] = { ...phase, children: [] };
      });
      
      allPhases.forEach(phase => {
        if (phase.parent_id === null) {
          rootPhases.push(phaseMap[phase.id]);
        } else if (phaseMap[phase.parent_id]) {
          phaseMap[phase.parent_id].children.push(phaseMap[phase.id]);
        }
      });
      
      res.json(rootPhases);
    }
  );
});

// Create new phase for a release
app.post('/api/releases/:releaseId/phases', authenticateToken, authorize('admin', 'manager'), (req, res) => {
  const { parent_id, phase_name, order_index } = req.body;

  db.run(
    'INSERT INTO phases (release_id, parent_id, phase_name, order_index) VALUES (?, ?, ?, ?)',
    [req.params.releaseId, parent_id || null, phase_name, order_index || 0],
    function (err) {
      if (err) {
        return res.status(400).json({ error: 'Phase creation failed' });
      }
      res.status(201).json({ 
        id: this.lastID, 
        release_id: req.params.releaseId, 
        parent_id, 
        phase_name,
        order_index
      });
    }
  );
});

// Get sub-phases (children) of a phase
app.get('/api/phases/:phaseId/subphases', authenticateToken, (req, res) => {
  db.all(
    'SELECT * FROM phases WHERE parent_id = ? ORDER BY order_index',
    [req.params.phaseId],
    (err, subphases) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(subphases);
    }
  );
});

// Delete phase (and all sub-phases due to CASCADE)
app.delete('/api/phases/:id', authenticateToken, authorize('admin', 'manager'), (req, res) => {
  db.run('DELETE FROM phases WHERE id = ?', [req.params.id], function (err) {
    if (err) {
      return res.status(400).json({ error: 'Phase deletion failed' });
    }
    res.json({ message: 'Phase deleted successfully' });
  });
});

// Update phase
app.put('/api/phases/:id', authenticateToken, (req, res) => {
  let { phase_name, status, percentage, planned_start_date, planned_end_date, actual_start_date, actual_end_date, notes, risk_regulatory, risk_quality, risk_timeline, phase_type } = req.body;

  // First, fetch the current phase data for audit trail
  db.get('SELECT * FROM phases WHERE id = ?', [req.params.id], (fetchErr, oldPhase) => {
    if (fetchErr) {
      return res.status(500).json({ error: 'Failed to fetch phase data' });
    }
    if (!oldPhase) {
      return res.status(404).json({ error: 'Phase not found' });
    }

    // Auto-complete logic: if percentage is 100, set status to complete
    const shouldCascade = percentage >= 100;
    if (percentage >= 100) {
      percentage = 100;
      status = 'complete';
    } else if (percentage > 0 && status === 'not_started') {
      status = 'in_progress';
    } else if (percentage === 0 && status === 'complete') {
      status = 'not_started';
    }

    // Set defaults for new fields
    risk_regulatory = risk_regulatory !== undefined ? risk_regulatory : oldPhase.risk_regulatory;
    risk_quality = risk_quality !== undefined ? risk_quality : oldPhase.risk_quality;
    risk_timeline = risk_timeline !== undefined ? risk_timeline : oldPhase.risk_timeline;
    phase_type = phase_type || oldPhase.phase_type;

    db.run(
      `UPDATE phases SET phase_name = COALESCE(?, phase_name), status = ?, percentage = ?, 
       planned_start_date = ?, planned_end_date = ?, actual_start_date = ?, actual_end_date = ?, notes = ?,
       risk_regulatory = ?, risk_quality = ?, risk_timeline = ?, phase_type = ?
       WHERE id = ?`,
      [phase_name, status, percentage, planned_start_date, planned_end_date, actual_start_date, actual_end_date, notes, risk_regulatory, risk_quality, risk_timeline, phase_type, req.params.id],
      function (err) {
        if (err) {
          return res.status(400).json({ error: 'Phase update failed' });
        }
        
        // Log audit trail for changed fields
        const fieldsToAudit = ['status', 'percentage', 'risk_regulatory', 'risk_quality', 'risk_timeline', 'phase_type'];
        const newValues = { status, percentage, risk_regulatory, risk_quality, risk_timeline, phase_type };
        
        let auditsPending = 0;
        let auditsCompleted = 0;
        
        fieldsToAudit.forEach(field => {
          if (newValues[field] !== undefined && String(oldPhase[field]) !== String(newValues[field])) {
            auditsPending++;
            logPhaseAudit(db, req.params.id, req.user.id, field, oldPhase[field], newValues[field], () => {
              auditsCompleted++;
              // Continue after all audits are logged (or attempted)
              if (auditsCompleted === auditsPending) {
                proceedAfterAudit();
              }
            });
          }
        });
        
        // If no audits needed, proceed immediately
        if (auditsPending === 0) {
          proceedAfterAudit();
        }
        
        function proceedAfterAudit() {
          // If phase reached 100%, cascade completion to all descendants
          if (shouldCascade) {
            console.log('Phase reached 100%, cascading to descendants');
            cascadePhaseCompletion(db, req.params.id, (cascadeErr) => {
              if (cascadeErr) {
                console.error('Error during cascade, but main update succeeded:', cascadeErr);
              }
              // Send response after cascade completes (or fails)
              res.json({ id: req.params.id, phase_name, status, percentage, risk_regulatory, risk_quality, risk_timeline, phase_type });
            });
          } else {
            // No cascade needed, send response immediately
            res.json({ id: req.params.id, phase_name, status, percentage, risk_regulatory, risk_quality, risk_timeline, phase_type });
          }
        }
      }
    );
  });
});

// ============== RELEASE ROUTES ==============

// Get all releases for a project
app.get('/api/projects/:projectId/releases', authenticateToken, (req, res) => {
  db.all(
    'SELECT * FROM releases WHERE project_id = ? ORDER BY version',
    [req.params.projectId],
    (err, releases) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(releases);
    }
  );
});

// Get single release
app.get('/api/releases/:id', authenticateToken, (req, res) => {
  db.get('SELECT * FROM releases WHERE id = ?', [req.params.id], (err, release) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!release) {
      return res.status(404).json({ error: 'Release not found' });
    }
    res.json(release);
  });
});

// Create release
app.post('/api/projects/:projectId/releases', authenticateToken, authorize('admin', 'manager'), (req, res) => {
  const { version, name, description, start_date, end_date, status } = req.body;

  db.run(
    'INSERT INTO releases (project_id, version, name, description, start_date, end_date, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [req.params.projectId, version, name, description, start_date, end_date, status || 'planned'],
    function (err) {
      if (err) {
        return res.status(400).json({ error: 'Release creation failed. Version may already exist.' });
      }
      res.status(201).json({ 
        id: this.lastID, 
        project_id: req.params.projectId, 
        version, 
        name, 
        description, 
        start_date, 
        end_date, 
        status 
      });
    }
  );
});

// Update release
app.put('/api/releases/:id', authenticateToken, authorize('admin', 'manager'), (req, res) => {
  const { version, name, description, start_date, end_date, status } = req.body;

  db.run(
    'UPDATE releases SET version = ?, name = ?, description = ?, start_date = ?, end_date = ?, status = ? WHERE id = ?',
    [version, name, description, start_date, end_date, status, req.params.id],
    function (err) {
      if (err) {
        return res.status(400).json({ error: 'Release update failed' });
      }
      res.json({ id: req.params.id, version, name, description, start_date, end_date, status });
    }
  );
});

// Delete release
app.delete('/api/releases/:id', authenticateToken, authorize('admin', 'manager'), (req, res) => {
  db.run('DELETE FROM releases WHERE id = ?', [req.params.id], function (err) {
    if (err) {
      return res.status(400).json({ error: 'Release deletion failed' });
    }
    res.json({ message: 'Release deleted successfully' });
  });
});


// ============== ASSIGNMENT ROUTES ==============

// Get project assignments
app.get('/api/projects/:projectId/assignments', authenticateToken, (req, res) => {
  db.all(
    `SELECT pa.*, u.username, u.email FROM project_assignments pa 
     JOIN users u ON pa.user_id = u.id WHERE pa.project_id = ?`,
    [req.params.projectId],
    (err, assignments) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(assignments);
    }
  );
});

// Assign user to project
app.post('/api/projects/:projectId/assignments', authenticateToken, authorize('admin', 'manager'), (req, res) => {
  const { user_id, role } = req.body;

  db.run(
    'INSERT INTO project_assignments (project_id, user_id, role) VALUES (?, ?, ?)',
    [req.params.projectId, user_id, role || 'member'],
    function (err) {
      if (err) {
        return res.status(400).json({ error: 'Assignment failed' });
      }
      res.status(201).json({ id: this.lastID, project_id: req.params.projectId, user_id, role });
    }
  );
});

// ============== DASHBOARD ROUTES ==============

// Get dashboard stats
app.get('/api/dashboard/stats', authenticateToken, (req, res) => {
  const baseQueries = {
    totalProjects: 'SELECT COUNT(*) as count FROM projects',
    activeProjects: "SELECT COUNT(*) as count FROM projects WHERE status = 'active'",
    completedProjects: "SELECT COUNT(*) as count FROM projects WHERE status = 'completed'",
    onHoldProjects: "SELECT COUNT(*) as count FROM projects WHERE status = 'on_hold'"
  };

  const queries = Object.entries(baseQueries).reduce((acc, [key, baseQuery]) => {
    let query = baseQuery;
    let params = [];

    if (req.user.role === 'manager') {
      query += query.includes('WHERE') ? ' AND owner_id = ?' : ' WHERE owner_id = ?';
      params = [req.user.id];
    } else if (req.user.role === 'member') {
      query = query.replace('FROM projects', 'FROM projects p JOIN project_assignments pa ON p.id = pa.project_id');
      query += query.includes('WHERE') ? ' AND pa.user_id = ?' : ' WHERE pa.user_id = ?';
      params = [req.user.id];
    } else if (req.user.role === 'elt') {
      // ELT sees all projects (no filtering)
    }

    acc[key] = { query, params };
    return acc;
  }, {});

  const stats = {};
  let completed = 0;
  const total = Object.keys(queries).length;

  Object.entries(queries).forEach(([key, config]) => {
    db.get(config.query, config.params, (err, result) => {
      if (!err) {
        stats[key] = result.count;
      }
      completed++;
      if (completed === total) {
        res.json(stats);
      }
    });
  });
});

// Get project progress
app.get('/api/dashboard/progress', authenticateToken, (req, res) => {
  let projectQuery = 'SELECT id, name FROM projects';
  let params = [];

  if (req.user.role === 'manager') {
    projectQuery += ' WHERE owner_id = ?';
    params.push(req.user.id);
  } else if (req.user.role === 'member') {
    projectQuery = `
      SELECT p.id, p.name FROM projects p
      JOIN project_assignments pa ON p.id = pa.project_id
      WHERE pa.user_id = ?
    `;
    params.push(req.user.id);
  } else if (req.user.role === 'elt') {
    // ELT sees all projects
  }

  db.all(projectQuery, params, (err, projects) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    const progressData = [];
    let completed = 0;

    if (projects.length === 0) {
      return res.json([]);
    }

    projects.forEach(project => {
      // Get releases for each project
      db.all(
        'SELECT id, version, name, status FROM releases WHERE project_id = ? ORDER BY version',
        [project.id],
        (err, releases) => {
          if (!err && releases.length > 0) {
            let releasesProcessed = 0;
            const projectReleases = [];

            releases.forEach(release => {
              // Get average progress for each release
              db.get(
                'SELECT AVG(percentage) as avg_percentage, COUNT(*) as phase_count FROM phases WHERE release_id = ?',
                [release.id],
                (err, releaseProgress) => {
                  if (!err) {
                    projectReleases.push({
                      release_id: release.id,
                      version: release.version,
                      name: release.name,
                      status: release.status,
                      progress: Math.round(releaseProgress.avg_percentage || 0),
                      phase_count: releaseProgress.phase_count || 0
                    });
                  }

                  releasesProcessed++;
                  if (releasesProcessed === releases.length) {
                    progressData.push({
                      id: project.id,
                      name: project.name,
                      releases: projectReleases
                    });

                    completed++;
                    if (completed === projects.length) {
                      res.json(progressData);
                    }
                  }
                }
              );
            });
          } else {
            // Project with no releases
            progressData.push({
              id: project.id,
              name: project.name,
              releases: []
            });

            completed++;
            if (completed === projects.length) {
              res.json(progressData);
            }
          }
        }
      );
    });
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`\n===========================================`);
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`===========================================\n`);
});
