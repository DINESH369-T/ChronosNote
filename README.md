# ChronosNote – Smart Calendar & Productivity Workspace

**ChronosNote** is a full-stack calendar and productivity management application designed to help users organize their schedules, manage daily tasks, maintain notes, track habits, and monitor their productivity through a centralized dashboard.

The application brings multiple productivity tools together in one workspace, making it easier to plan daily activities, manage responsibilities, and build consistent habits.

---

## 🚀 Project Overview

ChronosNote is developed using the **MERN stack** (MongoDB, Express.js, React.js, and Node.js).

It provides an interactive calendar, task management system, rich-text note editor, habit tracker, and productivity dashboard. Data is stored in MongoDB, allowing users to retain their information even after refreshing the application.

### Key Objectives

- Organize events and schedules using an interactive calendar.
- Manage tasks with priorities, categories, due dates, and statuses.
- Create and maintain rich-text notes.
- Track daily habits and monitor consistency.
- Analyze productivity through a centralized dashboard.
- Integrate tasks and calendar activities into a unified workspace.

---

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| React.js | Frontend user interface |
| Vite | Frontend development and build tool |
| Node.js | Backend runtime |
| Express.js | REST API development |
| MongoDB Atlas | Cloud database |
| Mongoose | MongoDB object modeling |
| React Big Calendar | Interactive calendar |
| date-fns | Date formatting and manipulation |
| React Quill | Rich-text note editor |
| CSS3 | Styling and responsive layouts |
| Browser Notification API | Event reminders |

---

## ✨ Features and Development Phases

The project was developed in seven phases, with each phase introducing a major productivity feature.

### Phase 1 – Project Setup and Architecture

Established the initial project structure and development environment.

**What was implemented:**
- Created separate frontend and backend applications.
- Configured React with Vite.
- Set up Node.js and Express.js.
- Connected the backend to MongoDB Atlas.
- Established the initial application architecture.

### Phase 2 – Smart Calendar

Developed an interactive calendar to manage schedules and events.

**What was implemented:**
- Monthly, weekly, and daily calendar views.
- Create, view, edit, and delete events.
- Event title and description.
- Event categories and priority levels.
- Start and end date/time management.
- MongoDB integration for persistent event storage.

### Phase 3 – Browser Reminder Notifications

Introduced browser notifications to remind users about scheduled events.

**What was implemented:**
- Browser notification permission handling.
- Event reminder configuration.
- Notifications before scheduled events.
- Integration with the calendar module.

**Note:** Browser notifications depend on browser permissions and the application remaining active in the browser.

### Phase 4 – Task Management and Calendar Integration

Developed a dedicated task management system and connected it with the calendar.

**What was implemented:**
- Create, view, update, and delete tasks.
- Task titles and descriptions.
- Due dates and priorities.
- Task categories and status management.
- Task filtering and progress summaries.
- Display tasks alongside events in the calendar.
- Update task status through the integrated workflow.

### Phase 5 – Smart Notes

Introduced a rich-text note-taking workspace.

**What was implemented:**
- Create and manage multiple notes.
- Rich-text editing using React Quill.
- Automatic saving of notes.
- Search and note organization.
- Pin and unpin important notes.
- Organize notes into folders.
- Persistent note storage using MongoDB.

### Phase 6 – Habit Tracker

Developed a habit tracking module to encourage consistency and monitor daily progress.

**What was implemented:**
- Create and manage daily habits.
- Mark habits as completed for individual dates.
- Track daily completion.
- Calculate habit streaks.
- View seven-day habit history.
- Monitor habit completion progress.

### Phase 7 – Productivity Dashboard

Created a centralized dashboard that provides an overview of the user's productivity.

**What was implemented:**
- Today's scheduled events.
- Task statistics and completion information.
- Habit completion progress.
- Total notes overview.
- Upcoming activities.
- Recently created notes.
- Weekly task and habit progress visualization.

The dashboard combines information from the calendar, tasks, notes, and habits modules into one place.

---

## 📂 Project Structure

```text
ChronosNote/
│
├── backend/
│   ├── models/
│   │   ├── Event.js
│   │   ├── Task.js
│   │   ├── Note.js
│   │   └── Habit.js
│   │
│   ├── .env
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Calendar.jsx
│   │   │   ├── Calendar.css
│   │   │   ├── ReminderNotifications.jsx
│   │   │   ├── Tasks.jsx
│   │   │   ├── Tasks.css
│   │   │   ├── SmartNotes.jsx
│   │   │   ├── SmartNotes.css
│   │   │   ├── Habits.jsx
│   │   │   ├── Habits.css
│   │   │   ├── Dashboard.jsx
│   │   │   └── Dashboard.css
│   │   │
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   │
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## ⚙️ Installation and Setup

Follow these steps to run ChronosNote locally.

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/ChronosNote.git
```

```bash
cd ChronosNote
```

### 2. Configure the Backend

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder:

```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
```

Replace the MongoDB placeholder with your own MongoDB Atlas connection string.

Start the backend using the development script configured in `backend/package.json`. For example:

```bash
npm run dev
```

If your project uses a different start script, use the corresponding command.

### 3. Configure the Frontend

Open another terminal:

```bash
cd frontend
npm install
```

Start the Vite development server:

```bash
npm run dev
```

### 4. Access the Application

Open the following URL in your browser:

```text
http://localhost:5173
```

The backend runs on port `5000`, while the frontend runs on port `5173`.

---

## 🗄️ Database

ChronosNote uses MongoDB Atlas to store application data.

The backend uses Mongoose models to manage the following collections:

| Model | Description |
|---|---|
| Event | Stores calendar events and reminder information |
| Task | Stores tasks, due dates, priorities, and statuses |
| Note | Stores rich-text notes and organization information |
| Habit | Stores habits and their completion information |

Data is retrieved and updated through Express.js API endpoints.

---

## 🔄 Application Workflow

1. The user interacts with the React frontend.
2. React components send HTTP requests to the Express backend.
3. Express processes requests using the appropriate routes and controllers.
4. Mongoose communicates with MongoDB Atlas.
5. The backend returns the requested data.
6. The frontend updates the interface with the latest information.

This architecture separates the user interface, backend processing, and database management.

---

## 🔮 Future Enhancements

The following improvements can be considered for future versions:

- User registration and login authentication.
- Individual user accounts and personalized workspaces.
- AI-powered daily productivity summaries.
- Intelligent task recommendations.
- Advanced productivity analytics.
- Improved reminder scheduling.
- Data export and backup functionality.

---

## 🎯 Project Status

<text>**Completed:** Phases 1–7</text>

ChronosNote currently includes the Smart Calendar, Browser Reminders, Task Management, Calendar–Task Integration, Smart Notes, Habit Tracker, and Productivity Dashboard.

Authentication and additional intelligent productivity features are planned for future development.

---

## 👨‍💻 Author

Developed as a full-stack web development project to explore modern web technologies and build an integrated productivity management solution.

**ChronosNote – Organize Your Time. Manage Your Tasks. Build Better Habits.**
