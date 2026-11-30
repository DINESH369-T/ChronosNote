
import { useState } from "react";
import Dashboard from "./components/Dashboard";
import Calendar from "./components/Calendar";
import Tasks from "./components/Tasks";
import SmartNotes from "./components/SmartNotes";
import Habits from "./components/Habits";
import "./App.css";

function App() {
    const [activePage, setActivePage] = useState("dashboard");

    return (
        <div className="app-container">

            {/* APPLICATION HEADER */}
            <header className="app-header">
                <div className="brand-icon">C</div>

                <div className="brand-text">
                    <h1>ChronosNote</h1>
                    <p>Your Smart Calendar and Productivity Workspace</p>
                </div>
            </header>

            {/* NAVIGATION */}
            <nav className="app-navigation">

                <button
                    className={activePage === "dashboard" ? "nav-item active" : "nav-item"}
                    onClick={() => setActivePage("dashboard")}
                >
                    <span>▦</span>
                    Dashboard
                </button>

                <button
                    className={activePage === "calendar" ? "nav-item active" : "nav-item"}
                    onClick={() => setActivePage("calendar")}
                >
                    <span>📅</span>
                    Calendar
                </button>

                <button
                    className={activePage === "tasks" ? "nav-item active" : "nav-item"}
                    onClick={() => setActivePage("tasks")}
                >
                    <span>✓</span>
                    Tasks
                </button>

                <button
                    className={activePage === "notes" ? "nav-item active" : "nav-item"}
                    onClick={() => setActivePage("notes")}
                >
                    <span>📝</span>
                    Smart Notes
                </button>

                <button
                    className={activePage === "habits" ? "nav-item active" : "nav-item"}
                    onClick={() => setActivePage("habits")}
                >
                    <span>🎯</span>
                    Habits
                </button>

            </nav>

            {/* MAIN CONTENT */}
            <main className="app-main">

                {activePage === "dashboard" && <Dashboard />}

                {activePage === "calendar" && <Calendar />}

                {activePage === "tasks" && <Tasks />}

                {activePage === "notes" && <SmartNotes />}

                {activePage === "habits" && <Habits />}

            </main>

            {/* FOOTER */}
            <footer className="app-footer">
                ChronosNote · Organize your time and tasks
            </footer>

        </div>
    );
}

export default App;
