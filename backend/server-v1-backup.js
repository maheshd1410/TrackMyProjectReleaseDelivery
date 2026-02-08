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

  db.run(
    'INSERT INTO projects (name, description, owner_id, start_date, end_date, status) VALUES (?, ?, ?, ?, ?, ?)',
    [name, description, owner_id, start_date, end_date, status || 'active'],
    function (err) {
      if (err) {
        return res.status(400).json({ error: 'Project creation failed' });
      }

      // Create default phases for the project
      const projectId = this.lastID;
      const phases = [];

      const SOFTWARE_DEV_PHASES = [
        'Front End Coding', 'Back End Coding', 'Code Quality',
        'Code Management', 'Unit Testing', 'Vulnerability Testing'
      ];
      const QA_PHASES = [
        'Sanity Testing', 'Regression Testing', 'Integration Testing',
        'End to End Testing', 'Performance Testing'
      ];
      const PRODUCT_QUALITY_PHASES = [
        'IQ (Installation Qualification)', 'OQ (Operational Qualification)', 'PQ (Product Qualification)'
      ];

      SOFTWARE_DEV_PHASES.forEach(phase => {
        phases.push([projectId, 'software_dev', phase]);
      });
      QA_PHASES.forEach(phase => {
        phases.push([projectId, 'qa', phase]);
      });
      PRODUCT_QUALITY_PHASES.forEach(phase => {
        phases.push([projectId, 'product_quality', phase]);
      });

      const stmt = db.prepare('INSERT INTO phases (project_id, phase_category, phase_name) VALUES (?, ?, ?)');
      phases.forEach(phase => stmt.run(phase));
      stmt.finalize();

      res.status(201).json({ id: projectId, name, description, owner_id, start_date, end_date, status });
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

// Get phases for a project
app.get('/api/projects/:projectId/phases', authenticateToken, (req, res) => {
  db.all(
    'SELECT * FROM phases WHERE project_id = ? ORDER BY phase_category, id',
    [req.params.projectId],
    (err, phases) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(phases);
    }
  );
});

// Update phase
app.put('/api/phases/:id', authenticateToken, (req, res) => {
  const { status, percentage, planned_start_date, planned_end_date, actual_start_date, actual_end_date, notes } = req.body;

  db.run(
    `UPDATE phases SET status = ?, percentage = ?, planned_start_date = ?, planned_end_date = ?, 
     actual_start_date = ?, actual_end_date = ?, notes = ? WHERE id = ?`,
    [status, percentage, planned_start_date, planned_end_date, actual_start_date, actual_end_date, notes, req.params.id],
    function (err) {
      if (err) {
        return res.status(400).json({ error: 'Phase update failed' });
      }
      res.json({ id: req.params.id, status, percentage });
    }
  );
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
  const queries = {
    totalProjects: 'SELECT COUNT(*) as count FROM projects',
    activeProjects: "SELECT COUNT(*) as count FROM projects WHERE status = 'active'",
    completedProjects: "SELECT COUNT(*) as count FROM projects WHERE status = 'completed'",
    onHoldProjects: "SELECT COUNT(*) as count FROM projects WHERE status = 'on_hold'"
  };

  if (req.user.role === 'manager') {
    Object.keys(queries).forEach(key => {
      queries[key] += ` WHERE owner_id = ${req.user.id}`;
    });
  } else if (req.user.role === 'member') {
    Object.keys(queries).forEach(key => {
      queries[key] = queries[key].replace('FROM projects', 'FROM projects p JOIN project_assignments pa ON p.id = pa.project_id');
      queries[key] += ` ${queries[key].includes('WHERE') ? 'AND' : 'WHERE'} pa.user_id = ${req.user.id}`;
    });
  }

  const stats = {};
  let completed = 0;
  const total = Object.keys(queries).length;

  Object.entries(queries).forEach(([key, query]) => {
    db.get(query, [], (err, result) => {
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
      db.all(
        'SELECT phase_category, AVG(percentage) as avg_percentage FROM phases WHERE project_id = ? GROUP BY phase_category',
        [project.id],
        (err, phases) => {
          if (!err) {
            const projectProgress = {
              id: project.id,
              name: project.name,
              software_dev: 0,
              qa: 0,
              product_quality: 0,
              overall: 0
            };

            phases.forEach(phase => {
              projectProgress[phase.phase_category] = Math.round(phase.avg_percentage);
            });

            projectProgress.overall = Math.round(
              (projectProgress.software_dev + projectProgress.qa + projectProgress.product_quality) / 3
            );

            progressData.push(projectProgress);
          }

          completed++;
          if (completed === projects.length) {
            res.json(progressData);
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
