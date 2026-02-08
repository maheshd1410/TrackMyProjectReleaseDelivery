// MIGRATION NOTES:
// If database already exists, run these ALTER statements before using:
// ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
// ALTER TABLE users ADD CONSTRAINT users_role_check CHECK(role IN ('admin', 'manager', 'member', 'elt'));
// ALTER TABLE phases ADD COLUMN risk_regulatory INTEGER DEFAULT 0;
// ALTER TABLE phases ADD COLUMN risk_quality INTEGER DEFAULT 0;
// ALTER TABLE phases ADD COLUMN risk_timeline INTEGER DEFAULT 0;
// ALTER TABLE phases ADD COLUMN phase_type TEXT DEFAULT 'general' CHECK(phase_type IN ('dev', 'qa', 'pq', 'general'));
// Then create the phase_audits table using the CREATE statement below.

const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const path = require('path');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  // Create tables
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'manager', 'member', 'elt')),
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

  // Releases table - each release is independent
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

  // Phases now belong to RELEASES, not projects
  // This way each release has its own unique set of phases
  db.run(`CREATE TABLE IF NOT EXISTS phases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    release_id INTEGER NOT NULL,
    parent_id INTEGER,
    phase_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'not_started' CHECK(status IN ('not_started', 'in_progress', 'complete')),
    percentage INTEGER DEFAULT 0 CHECK(percentage >= 0 AND percentage <= 100),
    planned_start_date DATE,
    planned_end_date DATE,
    actual_start_date DATE,
    actual_end_date DATE,
    notes TEXT,
    order_index INTEGER DEFAULT 0,
    risk_regulatory INTEGER DEFAULT 0,
    risk_quality INTEGER DEFAULT 0,
    risk_timeline INTEGER DEFAULT 0,
    phase_type TEXT DEFAULT 'general' CHECK(phase_type IN ('dev', 'qa', 'pq', 'general')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (release_id) REFERENCES releases (id) ON DELETE CASCADE,
    FOREIGN KEY (parent_id) REFERENCES phases (id) ON DELETE CASCADE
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

  db.run(`CREATE TABLE IF NOT EXISTS phase_audits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phase_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    changed_field TEXT NOT NULL,
    old_value TEXT,
    new_value TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (phase_id) REFERENCES phases (id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);

  // Create seed data
  const adminPassword = bcrypt.hashSync('admin123', 10);
  const managerPassword = bcrypt.hashSync('manager123', 10);
  const memberPassword = bcrypt.hashSync('member123', 10);
  const eltPassword = bcrypt.hashSync('elt123', 10);

  db.run(`INSERT OR IGNORE INTO users (username, email, password_hash, role) VALUES 
    ('admin', 'admin@healthcare.com', ?, 'admin'),
    ('john_manager', 'john@healthcare.com', ?, 'manager'),
    ('sarah_dev', 'sarah@healthcare.com', ?, 'member'),
    ('mike_qa', 'mike@healthcare.com', ?, 'member'),
    ('elt_user', 'elt@healthcare.com', ?, 'elt')`,
    [adminPassword, managerPassword, memberPassword, memberPassword, eltPassword],
    function(err) {
      if (err) {
        console.error('Error creating users:', err);
      } else {
        console.log('✓ Users created successfully');
        
        // Create sample project
        db.run(`INSERT INTO projects (name, description, owner_id, start_date, end_date, status) VALUES 
          ('Patient Portal V2', 'Next generation patient portal with enhanced security features', 2, '2025-01-15', '2025-06-30', 'active')`,
          function(err) {
            if (err) {
              console.error('Error creating projects:', err);
            } else {
              console.log('✓ Projects created successfully');
              const projectId = this.lastID;
              
              // Create releases for the project
              db.run(`INSERT INTO releases (project_id, version, name, description, start_date, end_date, status) VALUES 
                (?, '1.0', 'Initial Release', 'First production release with core features', '2025-01-15', '2025-03-30', 'in_progress'),
                (?, '1.1', 'Feature Enhancement', 'Additional features and improvements', '2025-04-01', '2025-05-15', 'planned'),
                (?, '2.0', 'Major Upgrade', 'Complete redesign with new architecture', '2025-05-16', '2025-06-30', 'planned')`,
                [projectId, projectId, projectId],
                function(err) {
                  if (err) {
                    console.error('Error creating releases:', err);
                  } else {
                    console.log('✓ Releases created successfully');
                    
                    // Get release IDs and create phases for each release
                    db.all('SELECT id FROM releases WHERE project_id = ? ORDER BY version', [projectId], (err, releases) => {
                      if (!err && releases) {
                        // Create different phases for each release as examples
                        
                        // Release 1.0 - Focus on core features
                        const release1 = releases[0].id;
                        db.run(`INSERT INTO phases (release_id, parent_id, phase_name, status, percentage, order_index) VALUES 
                          (?, NULL, 'Software Development', 'in_progress', 60, 1),
                          (?, NULL, 'Quality Assurance', 'not_started', 0, 2),
                          (?, NULL, 'Product Quality', 'not_started', 0, 3)`,
                          [release1, release1, release1], function(err) {
                            if (!err) {
                              // Get the Software Development phase ID and add sub-phases
                              db.get('SELECT id FROM phases WHERE release_id = ? AND phase_name = "Software Development"', [release1], (err, swPhase) => {
                                if (!err && swPhase) {
                                  db.run(`INSERT INTO phases (release_id, parent_id, phase_name, status, percentage, order_index) VALUES 
                                    (?, ?, 'Front End Coding', 'complete', 100, 1),
                                    (?, ?, 'Back End Coding', 'in_progress', 50, 2),
                                    (?, ?, 'Unit Testing', 'in_progress', 30, 3)`,
                                    [release1, swPhase.id, release1, swPhase.id, release1, swPhase.id]);
                                }
                              });
                              
                              // Get QA phase and add sub-phases
                              db.get('SELECT id FROM phases WHERE release_id = ? AND phase_name = "Quality Assurance"', [release1], (err, qaPhase) => {
                                if (!err && qaPhase) {
                                  db.run(`INSERT INTO phases (release_id, parent_id, phase_name, status, percentage, order_index) VALUES 
                                    (?, ?, 'Sanity Testing', 'not_started', 0, 1),
                                    (?, ?, 'Integration Testing', 'not_started', 0, 2)`,
                                    [release1, qaPhase.id, release1, qaPhase.id]);
                                }
                              });
                            }
                          });
                        
                        // Release 1.1 - Different set of phases
                        if (releases.length > 1) {
                          const release2 = releases[1].id;
                          db.run(`INSERT INTO phases (release_id, parent_id, phase_name, status, percentage, order_index) VALUES 
                            (?, NULL, 'Feature Development', 'not_started', 0, 1),
                            (?, NULL, 'Performance Optimization', 'not_started', 0, 2),
                            (?, NULL, 'Security Enhancements', 'not_started', 0, 3)`,
                            [release2, release2, release2]);
                        }
                        
                        // Release 2.0 - Major redesign phases
                        if (releases.length > 2) {
                          const release3 = releases[2].id;
                          db.run(`INSERT INTO phases (release_id, parent_id, phase_name, status, percentage, order_index) VALUES 
                            (?, NULL, 'Architecture Redesign', 'not_started', 0, 1),
                            (?, NULL, 'Database Migration', 'not_started', 0, 2),
                            (?, NULL, 'UI/UX Overhaul', 'not_started', 0, 3)`,
                            [release3, release3, release3]);
                        }
                        
                        console.log('✓ Phases created for all releases');
                      }
                    });
                  }
                });
              
              // Assign team members to project
              db.run(`INSERT INTO project_assignments (project_id, user_id, role) VALUES 
                (?, 3, 'member'),
                (?, 4, 'member')`,
                [projectId, projectId],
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
  console.log('  ELT: elt@healthcare.com / elt123');
  console.log('\n===========================================\n');
  console.log('Sample Data:');
  console.log('  Project: Patient Portal V2');
  console.log('  Releases: 3 (v1.0, v1.1, v2.0)');
  console.log('  Each release has its own phases');
  console.log('\n===========================================\n');
});

db.close();
