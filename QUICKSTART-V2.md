# HealthPM V2.0 - Quick Start Guide

## 🚀 Get Started in 5 Minutes

### Step 1: Backend Setup

```bash
cd healthcare-pm-app/backend
npm install
npm run init-db    # This now uses V2 schema with releases!
npm start
```

### Step 2: Frontend Setup

```bash
cd healthcare-pm-app/frontend
npm install
npm start
```

### Step 3: Login

Open **http://localhost:3000** and use:
- **Admin**: admin@healthcare.com / admin123
- **Manager**: john@healthcare.com / manager123

## ✨ New V2 Features Demo

### Try This Workflow:

1. **View Sample Data**
   - Login and go to "Patient Portal V2" project
   - You'll see 3 pre-created releases (v1.0, v1.1, v2.0)
   - Click on different releases to see them highlighted

2. **Create a New Release**
   - Click "New Release"
   - Version: "1.2"
   - Name: "Bug Fix Release"
   - Set dates and status
   - Click "Create Release"

3. **Add a Custom Phase**
   - Scroll to "Project Phases" section
   - Click "New Phase"
   - Name: "Security Audit"
   - Category: Custom
   - Click "Create Phase"

4. **Create Sub-Phases** (This is the cool part!)
   - Find "Front End Coding" phase
   - Click the "+" icon next to it
   - Name: "Login Component"
   - Create it
   - Add another: "Dashboard Component"
   - Click the arrow (▼) to collapse/expand

5. **Nest Even Deeper**
   - Find "Login Component" (the sub-phase you just created)
   - Click "+" next to it
   - Name: "Email Validation"
   - Now you have Phase → Sub-phase → Sub-sub-phase!

6. **Update Progress**
   - Click pencil icon on any phase
   - Change status to "In Progress"
   - Set percentage to 50%
   - Click save icon

7. **Delete a Phase**
   - Click trash icon on any phase
   - Confirm deletion
   - Notice: All sub-phases are deleted too!

## 🎯 Key Differences from V1

| Feature | V1 | V2 |
|---------|----|----|
| Releases | ❌ None | ✅ Multiple per project |
| Phase Hierarchy | ❌ Flat list | ✅ Unlimited nesting |
| Phase CRUD | ⚠️ Update only | ✅ Full Create/Delete |
| Phase Reusability | ❌ No | ✅ Across releases |

## 📱 UI Tips

- **Release Cards**: Click to select a release (blue border shows selection)
- **Phase Tree**: Arrow buttons expand/collapse nested phases
- **Quick Edit**: Pencil icon for inline editing
- **Add Sub-phase**: "+" icon creates child phases
- **Color Badges**: Different colors for each phase category

## 🎨 Phase Categories

- **Software Dev** (Blue): Front-end, back-end, testing
- **QA** (Green): All testing phases
- **Product Quality** (Orange): IQ, OQ, PQ
- **Custom** (Gray): Your own custom phases

## 💡 Pro Tips

1. Create your phase structure first, then assign to releases
2. Use releases to track sprints or major milestones
3. Sub-phases are great for breaking down work
4. Delete removes ALL children - be careful!
5. Same phases can appear in multiple releases

## 📊 What You Get Out of the Box

**Sample Project**: Patient Portal V2
- ✅ 3 Releases (v1.0, v1.1, v2.0)
- ✅ 14 Standard phases across 3 categories
- ✅ Some phases already assigned to Release v1.0
- ✅ Ready to add your own sub-phases!

## 🔧 Troubleshooting

**Backend won't start?**
```bash
# Make sure you deleted old database
rm database.sqlite
npm run init-db
npm start
```

**Frontend errors?**
```bash
# Clear and reinstall
rm -rf node_modules
npm install
npm start
```

**Don't see releases?**
- Make sure backend is running V2 database
- Check you ran `npm run init-db` (not `init-db-v1`)

## 📖 Learn More

- **Full features**: See V2-UPGRADE-GUIDE.md
- **API docs**: See README.md
- **Examples**: Play with "Patient Portal V2" project

---

**Enjoy the power of V2! 🚀**
