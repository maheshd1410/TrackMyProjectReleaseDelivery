# HealthPM - Healthcare Project Management System

A full-stack web application designed for Senior Engineering Managers in healthcare to manage multiple software projects across their engineering lifecycle phases.

## Features

### 🎯 Core Capabilities
- **Multi-Project Management**: Track unlimited healthcare application projects
- **Phase Tracking**: Software Development, QA, and Product Quality phases
- **Role-Based Access**: Admin, Engineering Manager, and Team Member roles
- **Executive Dashboard**: Real-time metrics and visualizations for leadership presentations
- **Progress Monitoring**: Track status, completion percentage, and milestone dates

### 📊 Engineering Phases

**Software Development**
- Front End Coding
- Back End Coding
- Code Quality
- Code Management
- Unit Testing
- Vulnerability Testing

**Quality Assurance**
- Sanity Testing
- Regression Testing
- Integration Testing
- End to End Testing
- Performance Testing

**Product Quality**
- IQ (Installation Qualification)
- OQ (Operational Qualification)
- PQ (Product Qualification)

### 👥 User Roles

1. **Admin User**
   - Full system access
   - Create/manage users
   - Create/manage all projects
   - View all dashboards

2. **Engineering Manager**
   - Create and manage own projects
   - Assign team members
   - Update project phases
   - View project dashboards

3. **Team Member**
   - View assigned projects
   - Update phase progress
   - Read-only dashboard access

## Technology Stack

### Backend
- **Node.js** with Express
- **SQLite** database (easy localhost setup)
- **JWT** authentication
- **bcrypt** for password hashing

### Frontend
- **React 18** with React Router
- **Recharts** for data visualization
- **Lucide React** for icons
- **date-fns** for date formatting
- Custom CSS with modern design system

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Step 1: Install Backend Dependencies

```bash
cd healthcare-pm-app/backend
npm install
```

### Step 2: Initialize Database

```bash
npm run init-db
```

This will create the SQLite database with sample data including:
- 4 demo users (admin, manager, and 2 members)
- 2 sample projects with all phases

### Step 3: Start Backend Server

```bash
npm start
```

The backend will run on `http://localhost:5000`

### Step 4: Install Frontend Dependencies

Open a new terminal:

```bash
cd healthcare-pm-app/frontend
npm install
```

### Step 5: Start Frontend Application

```bash
npm start
```

The frontend will run on `http://localhost:3000`

## Demo Accounts

The application comes with pre-configured demo accounts:

| Role    | Email                   | Password    |
|---------|-------------------------|-------------|
| Admin   | admin@healthcare.com    | admin123    |
| Manager | john@healthcare.com     | manager123  |
| Member  | sarah@healthcare.com    | member123   |
| Member  | mike@healthcare.com     | member123   |

## Usage Guide

### For Admin Users

1. **Login** with admin credentials
2. **Create Users** via Users menu
3. **View Dashboard** for overall portfolio metrics
4. **Create Projects** and assign managers
5. **Monitor Progress** across all projects

### For Engineering Managers

1. **Login** with manager credentials
2. **Create New Projects** from Projects page
3. **Manage Phases** by clicking into project details
4. **Update Progress** for each engineering phase
5. **Track Milestones** with planned and actual dates
6. **View Dashboard** for your project portfolio

### For Team Members

1. **Login** with member credentials
2. **View Assigned Projects**
3. **Update Phase Status** and completion percentage
4. **Add Notes** to track blockers or achievements
5. **Monitor Progress** via dashboard

## Project Structure

```
healthcare-pm-app/
├── backend/
│   ├── server.js           # Express server and API routes
│   ├── init-db.js          # Database initialization script
│   ├── database.sqlite     # SQLite database (auto-generated)
│   ├── package.json
│   └── .env
│
└── frontend/
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── components/
    │   │   ├── Layout.js   # Main layout with sidebar
    │   │   └── Layout.css
    │   ├── pages/
    │   │   ├── Login.js
    │   │   ├── Dashboard.js
    │   │   ├── Projects.js
    │   │   ├── ProjectDetail.js
    │   │   └── Users.js
    │   ├── context/
    │   │   └── AuthContext.js
    │   ├── utils/
    │   │   └── api.js
    │   ├── App.js
    │   ├── App.css
    │   └── index.js
    └── package.json
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### Projects
- `GET /api/projects` - Get all projects (filtered by role)
- `GET /api/projects/:id` - Get single project
- `POST /api/projects` - Create new project
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

### Phases
- `GET /api/projects/:projectId/phases` - Get project phases
- `PUT /api/phases/:id` - Update phase

### Users (Admin only)
- `GET /api/users` - Get all users
- `POST /api/users` - Create new user

### Dashboard
- `GET /api/dashboard/stats` - Get project statistics
- `GET /api/dashboard/progress` - Get progress data

## Customization

### Adding New Phases
Edit `backend/init-db.js` and `backend/server.js` to add custom phase categories or phase names.

### Changing Colors
Modify CSS variables in `frontend/src/App.css`:
```css
:root {
  --primary: #0066CC;
  --secondary: #00A896;
  /* ... */
}
```

### Adding Features
The modular structure makes it easy to add:
- Email notifications
- File uploads
- Comments system
- Advanced reporting
- Calendar integration

## Database Schema

### users
- id, username, email, password_hash, role, created_at

### projects
- id, name, description, owner_id, start_date, end_date, status, created_at

### phases
- id, project_id, phase_category, phase_name, status, percentage, planned_start_date, planned_end_date, actual_start_date, actual_end_date, notes

### project_assignments
- id, project_id, user_id, role

### phase_assignments
- id, phase_id, user_id

## Troubleshooting

### Backend won't start
- Ensure port 5000 is not in use
- Check database.sqlite file was created
- Verify all dependencies installed

### Frontend won't start
- Ensure port 3000 is not in use
- Clear npm cache: `npm cache clean --force`
- Delete node_modules and reinstall

### Database issues
- Delete database.sqlite and run `npm run init-db` again
- Check file permissions

### CORS errors
- Ensure backend is running on port 5000
- Check frontend is running on port 3000

## Production Deployment

For production use:

1. Change JWT_SECRET in backend/.env
2. Use PostgreSQL instead of SQLite
3. Add environment-specific configs
4. Enable HTTPS
5. Add rate limiting
6. Implement proper logging
7. Set up backups

## Support & Contribution

This is a custom-built application for healthcare engineering management. Feel free to extend and customize it for your specific needs.

## License

This application is provided as-is for internal use.

---

Built with ❤️ for Healthcare Engineering Teams
