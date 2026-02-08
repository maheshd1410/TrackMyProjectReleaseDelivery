# HealthPM - Quick Start Guide

## 🚀 Get Started in 5 Minutes

### Step 1: Open Two Terminal Windows

**Terminal 1 - Backend:**
```bash
cd healthcare-pm-app/backend
npm install
npm run init-db
npm start
```

**Terminal 2 - Frontend:**
```bash
cd healthcare-pm-app/frontend
npm install
npm start
```

### Step 2: Access the Application

Open your browser and go to: **http://localhost:3000**

### Step 3: Login

Use any of these demo accounts:

**Admin Access:**
- Email: `admin@healthcare.com`
- Password: `admin123`

**Manager Access:**
- Email: `john@healthcare.com`
- Password: `manager123`

**Team Member Access:**
- Email: `sarah@healthcare.com`
- Password: `member123`

## 🎯 What You Can Do

### As Admin
✅ Create and manage users
✅ View all projects
✅ Access full dashboard
✅ Manage all phases

### As Manager
✅ Create new projects
✅ Manage your projects
✅ Assign team members
✅ Update phase progress
✅ View your dashboard

### As Team Member
✅ View assigned projects
✅ Update phase status
✅ Track progress
✅ Add notes

## 📱 Application Features

### Dashboard
- Real-time project statistics
- Progress charts and visualizations
- Project status distribution
- Phase completion tracking

### Projects
- Create unlimited projects
- Track multiple phases:
  - Software Development (6 phases)
  - Quality Assurance (5 phases)
  - Product Quality (3 phases)

### Phase Management
- Status tracking (Not Started, In Progress, Complete)
- Percentage completion (0-100%)
- Planned and actual dates
- Notes for each phase

## 🎨 Beautiful Design

- Professional healthcare-appropriate color scheme
- Intuitive navigation with sidebar
- Responsive design for all screens
- Interactive charts and graphs
- Clean, modern interface

## 💡 Tips

1. **Start with Dashboard** - Get an overview of all projects
2. **Create a Project** - Click "New Project" to add your first project
3. **Update Phases** - Click into a project to manage its phases
4. **Track Progress** - Use percentage sliders for easy updates
5. **Export for ELT** - Dashboard is presentation-ready

## ⚙️ Technical Details

- **Backend**: Node.js + Express (Port 5000)
- **Frontend**: React 18 (Port 3000)
- **Database**: SQLite (automatically created)
- **Authentication**: JWT tokens
- **Charts**: Recharts library

## 🔧 Need Help?

Check the full README.md for:
- Detailed installation instructions
- API documentation
- Customization guide
- Troubleshooting tips
- Production deployment guide

---

**Enjoy managing your healthcare projects! 🏥✨**
