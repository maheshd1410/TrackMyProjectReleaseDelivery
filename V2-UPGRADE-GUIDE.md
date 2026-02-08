# HealthPM Version 2.0 - Upgrade Guide

## 🎉 What's New in V2

### 1. **Release Management**
- Create multiple releases per project (e.g., v1.0, v1.1, v2.0)
- Track release versions with semantic versioning
- Each release has its own:
  - Start and end dates
  - Status (Planned, In Progress, Released, Cancelled)
  - Description
  - Associated phases

### 2. **Unlimited Hierarchical Phases**
- Create phases within phases (unlimited nesting)
- Example structure:
  ```
  Front End Coding
  ├── UI Components
  │   ├── Header Component
  │   ├── Footer Component
  │   └── Navigation
  ├── State Management
  └── API Integration
      ├── User API
      └── Data API
  ```

### 3. **Full Phase CRUD Operations**
- **Create**: Add new phases at any level
- **Read**: View all phases in hierarchical tree
- **Update**: Edit status, percentage, dates
- **Delete**: Remove phases (auto-removes sub-phases)

### 4. **Phase Reusability**
- Phases belong to the project
- Same phases can be used across multiple releases
- Assign/remove phases from releases as needed

## 🚀 Upgrading from V1 to V2

### Option 1: Fresh Installation (Recommended for Testing)

1. **Backup your existing database** (if you have data you want to keep):
   ```bash
   cd healthcare-pm-app/backend
   cp database.sqlite database-v1-backup.sqlite
   ```

2. **Delete the old database**:
   ```bash
   rm database.sqlite
   ```

3. **Initialize V2 database**:
   ```bash
   npm run init-db
   ```

4. **Restart backend**:
   ```bash
   npm start
   ```

### Option 2: Keep V1 (Run Both Versions)

If you want to keep V1 running:

1. **For V1**: Use `npm run init-db-v1`
2. **For V2**: Use `npm run init-db` (default)

You can switch between versions by deleting database.sqlite and running the appropriate init command.

## 📋 New Features Walkthrough

### Creating a Release

1. Open any project
2. Click "New Release" button
3. Fill in:
   - **Version**: e.g., "1.0", "2.0", "1.1"
   - **Name**: e.g., "Initial Release", "Feature Update"
   - **Description**: What's included in this release
   - **Dates**: Start and end dates
   - **Status**: Planned, In Progress, Released, or Cancelled

### Managing Phases

#### Create a Top-Level Phase
1. In project detail, click "New Phase"
2. Enter phase name
3. Select category (Software Dev, QA, Product Quality, or Custom)
4. Click "Create Phase"

#### Create a Sub-Phase
1. Find the parent phase
2. Click the "+" icon next to it
3. Enter sub-phase name
4. Click "Create Phase"

#### Edit Phase
1. Click the pencil icon next to any phase
2. Update status or percentage
3. Click the save icon

#### Delete Phase
1. Click the trash icon next to any phase
2. Confirm deletion
3. **Note**: This will delete all sub-phases too!

### Viewing Hierarchical Phases

- Click the arrow icon (▼) to expand/collapse sub-phases
- Sub-phases are indented for visual clarity
- Each level can have unlimited nested sub-phases

## 🎯 Use Cases

### Use Case 1: Sprint-Based Development

**Project**: Patient Portal V2

**Releases**:
- v0.1 (Sprint 1)
- v0.2 (Sprint 2)
- v1.0 (Production Release)

**Phases** (reused across releases):
- Front End Development
  - Login Screen
  - Dashboard
  - Patient Records
- Backend Development
  - Authentication API
  - Patient Data API
- Testing
  - Unit Tests
  - Integration Tests

### Use Case 2: Multi-Phase Product Delivery

**Project**: EHR Integration

**Releases**:
- v1.0 - Basic Integration
- v2.0 - Advanced Features
- v3.0 - Enterprise Features

**Phases**:
- IQ (Installation Qualification)
  - Hardware Setup
  - Software Installation
  - Network Configuration
- OQ (Operational Qualification)
  - Functional Testing
  - Performance Testing
- PQ (Product Qualification)
  - User Acceptance Testing
  - Production Validation

## 🔧 API Changes

### New Endpoints

**Releases**:
- `GET /api/projects/:projectId/releases` - List all releases
- `POST /api/projects/:projectId/releases` - Create release
- `PUT /api/releases/:id` - Update release
- `DELETE /api/releases/:id` - Delete release
- `GET /api/releases/:releaseId/phases` - Get phases for release
- `POST /api/releases/:releaseId/phases` - Assign phase to release
- `DELETE /api/releases/:releaseId/phases/:phaseId` - Remove phase from release

**Enhanced Phases**:
- `POST /api/projects/:projectId/phases` - Create new phase (with optional parent_id)
- `DELETE /api/phases/:id` - Delete phase and sub-phases
- `GET /api/phases/:phaseId/subphases` - Get direct children
- `GET /api/projects/:projectId/phases/tree` - Get hierarchical tree

## 📊 Database Schema Changes

### New Tables

**releases**:
```sql
id, project_id, version, name, description, 
start_date, end_date, status, created_at
```

**release_phases** (many-to-many):
```sql
id, release_id, phase_id
```

### Updated Tables

**phases**:
- Added `parent_id` - Links to parent phase (NULL for top-level)
- Added `order_index` - For custom ordering
- Updated `phase_category` - Now allows 'custom'

## 💡 Tips & Best Practices

1. **Version Naming**: Use semantic versioning (1.0, 1.1, 2.0) for clarity
2. **Phase Hierarchy**: Don't go too deep - 3-4 levels max for usability
3. **Release Planning**: Plan releases before assigning phases
4. **Phase Reusability**: Create comprehensive phase templates, then assign to releases
5. **Status Updates**: Update phase status regularly for accurate dashboards

## 🐛 Troubleshooting

**Q: I don't see my old data after upgrading**  
A: V2 uses a new database schema. Run `init-db` creates fresh data. Restore your V1 backup if needed.

**Q: Can I migrate my V1 data to V2?**  
A: Currently, you'll need to recreate your projects. A migration script can be created if needed.

**Q: Phases aren't showing in hierarchical view**  
A: Make sure you're using the V2 database (run `npm run init-db`).

**Q: I can't delete a phase**  
A: You need Admin or Manager role. Also, deleting removes all sub-phases.

## 📞 Support

For issues or feature requests, check the main README.md or contact your development team.

---

**Version 2.0** - Built with ❤️ for advanced healthcare project management
