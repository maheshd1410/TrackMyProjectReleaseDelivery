const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const path = require('path');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

// Phase templates
const SOFTWARE_DEV_PHASES = [
  'Front End Coding',
  'Back End Coding',
  'Code Quality',
  'Code Management',
  'Unit Testing',
  'Vulnerability Testing'
];

const QA_PHASES = [
  'Sanity Testing',
  'Regression Testing',
  'Integration Testing',
  'End to End Testing',
  'Performance Testing'
];

const PRODUCT_QUALITY_PHASES = [
  'IQ (Installation Qualification)',
  'OQ (Operational Qualification)',
  'PQ (Product Qualification)'
];

db.serialize(() => {
  // Create tables
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'manager', 'member')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    owner_id INTEGER NOT NULL,
    start_date DATE,
    end_date DATE,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'on_hold', 'completed', 'cancelled')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES users (id)
  )`);

  // NEW: Releases table
  db.run(`CREATE TABLE IF NOT EXISTS releases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    version TEXT NOT NULL,
    name TEXT,
    description TEXT,
    start_date DATE,
    end_date DATE,
    status TEXT NOT NULL DEFAULT 'planned' CHECK(status IN ('planned', 'in_progress', 'released', 'cancelled')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
    UNIQUE(project_id, version)
  )`);

  // UPDATED: Phases table with parent_id for unlimited nesting
  db.run(`CREATE TABLE IF NOT EXISTS phases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    parent_id INTEGER,
    phase_category TEXT CHECK(phase_category IN ('software_dev', 'qa', 'product_quality', 'custom')),
    phase_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'not_started' CHECK(status IN ('not_started', 'in_progress', 'complete')),
    percentage INTEGER DEFAULT 0 CHECK(percentage >= 0 AND percentage <= 100),
    planned_start_date DATE,
    planned_end_date DATE,
    actual_start_date DATE,
    actual_end_date DATE,
    notes TEXT,
    order_index INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
    FOREIGN KEY (parent_id) REFERENCES phases (id) ON DELETE CASCADE
  )`);

  // NEW: Release-Phase association (many-to-many)
  db.run(`CREATE TABLE IF NOT EXISTS release_phases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    release_id INTEGER NOT NULL,
    phase_id INTEGER NOT NULL,
    FOREIGN KEY (release_id) REFERENCES releases (id) ON DELETE CASCADE,
    FOREIGN KEY (phase_id) REFERENCES phases (id) ON DELETE CASCADE,
    UNIQUE(release_id, phase_id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS project_assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    role TEXT NOT NULL DEFAULT 'member',
    FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    UNIQUE(project_id, user_id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS phase_assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phase_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    FOREIGN KEY (phase_id) REFERENCES phases (id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    UNIQUE(phase_id, user_id)
  )`);

  // Create seed data
  const adminPassword = bcrypt.hashSync('admin123', 10);
  const managerPassword = bcrypt.hashSync('manager123', 10);
  const memberPassword = bcrypt.hashSync('member123', 10);

  db.run(`INSERT OR IGNORE INTO users (username, email, password_hash, role) VALUES 
    ('admin', 'admin@healthcare.com', ?, 'admin'),
    ('john_manager', 'john@healthcare.com', ?, 'manager'),
    ('sarah_dev', 'sarah@healthcare.com', ?, 'member'),
    ('mike_qa', 'mike@healthcare.com', ?, 'member')`,
    [adminPassword, managerPassword, memberPassword, memberPassword],
    function(err) {
      if (err) {
        console.error('Error creating users:', err);
      } else {
        console.log('✓ Users created successfully');
        
        // Create sample projects
        db.run(`INSERT INTO projects (name, description, owner_id, start_date, end_date, status) VALUES 
          ('Patient Portal V2', 'Next generation patient portal with enhanced security features', 2, '2025-01-15', '2025-06-30', 'active'),
          ('EHR Integration Module', 'Electronic Health Records integration with third-party systems', 2, '2025-02-01', '2025-08-15', 'active')`,
          function(err) {
            if (err) {
              console.error('Error creating projects:', err);
            } else {
              console.log('✓ Projects created successfully');
              
              // Create sample releases for first project
              db.run(`INSERT INTO releases (project_id, version, name, description, start_date, end_date, status) VALUES 
                (1, '1.0', 'Initial Release', 'First production release with core features', '2025-01-15', '2025-03-30', 'in_progress'),
                (1, '1.1', 'Feature Enhancement', 'Additional features and improvements', '2025-04-01', '2025-05-15', 'planned'),
                (1, '2.0', 'Major Upgrade', 'Complete redesign with new architecture', '2025-05-16', '2025-06-30', 'planned')`,
                function(err) {
                  if (err) {
                    console.error('Error creating releases:', err);
                  } else {
                    console.log('✓ Releases created successfully');
                  }
                });
              
              // Create phases for projects (these are reusable phase templates)
              const createPhases = (projectId) => {
                const phases = [];
                let orderIndex = 0;
                
                SOFTWARE_DEV_PHASES.forEach(phase => {
                  phases.push([projectId, null, 'software_dev', phase, 'not_started', 0, null, null, null, null, null, orderIndex++]);
                });
                
                QA_PHASES.forEach(phase => {
                  phases.push([projectId, null, 'qa', phase, 'not_started', 0, null, null, null, null, null, orderIndex++]);
                });
                
                PRODUCT_QUALITY_PHASES.forEach(phase => {
                  phases.push([projectId, null, 'product_quality', phase, 'not_started', 0, null, null, null, null, null, orderIndex++]);
                });
                
                const stmt = db.prepare(`INSERT INTO phases 
                  (project_id, parent_id, phase_category, phase_name, status, percentage, planned_start_date, planned_end_date, actual_start_date, actual_end_date, notes, order_index) 
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
                
                phases.forEach(phase => stmt.run(phase));
                stmt.finalize(() => {
                  // Get the first few phase IDs and associate them with Release 1.0
                  db.all('SELECT id FROM phases WHERE project_id = ? AND parent_id IS NULL LIMIT 5', [projectId], (err, phaseRows) => {
                    if (!err && phaseRows) {
                      const releasePhaseStmt = db.prepare('INSERT INTO release_phases (release_id, phase_id) VALUES (?, ?)');
                      phaseRows.forEach(phase => {
                        releasePhaseStmt.run(1, phase.id); // Associate with Release 1.0
                      });
                      releasePhaseStmt.finalize();
                      console.log('✓ Release-Phase associations created');
                    }
                  });
                });
              };
              
              createPhases(1);
              createPhases(2);
              console.log('✓ Phases created successfully');
              
              // Assign team members to projects
              db.run(`INSERT INTO project_assignments (project_id, user_id, role) VALUES 
                (1, 3, 'member'),
                (1, 4, 'member'),
                (2, 3, 'member'),
                (2, 4, 'member')`,
                function(err) {
                  if (err) {
                    console.error('Error creating assignments:', err);
                  } else {
                    console.log('✓ Project assignments created successfully');
                  }
                });
            }
          });
      }
    });

  console.log('\n===========================================');
  console.log('Database initialized successfully!');
  console.log('===========================================\n');
  console.log('Default users created:');
  console.log('  Admin: admin@healthcare.com / admin123');
  console.log('  Manager: john@healthcare.com / manager123');
  console.log('  Member: sarah@healthcare.com / member123');
  console.log('  Member: mike@healthcare.com / member123');
  console.log('\n===========================================\n');
});

db.close();
