import { useCallback, useEffect, useMemo, useState } from "react";
import "./Dashboard.css";

const API = {
    events: "http://localhost:5000/api/events",
    tasks: "http://localhost:5000/api/tasks",
    notes: "http://localhost:5000/api/notes",
    habits: "http://localhost:5000/api/habits"
};

function localDate(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function toDate(value) {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

function getItems(data, key) {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.[key])) return data[key];
    return [];
}

function isCompleted(task) {
    return String(task.status || "").toLowerCase() === "completed";
}

function Dashboard() {
    const [events, setEvents] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [notes, setNotes] = useState([]);
    const [habits, setHabits] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const today = localDate();

    const fetchDashboardData = useCallback(async () => {
        setLoading(true);
        setError("");

        const results = await Promise.allSettled(
            Object.entries(API).map(async ([key, url]) => {
                const response = await fetch(url);

                if (!response.ok) {
                    throw new Error(`${key} API returned ${response.status}`);
                }

                return { key, data: await response.json() };
            })
        );

        const failed = [];

        results.forEach(result => {
            if (result.status === "rejected") {
                failed.push(result.reason?.message || "An API failed");
                return;
            }

            const { key, data } = result.value;

            if (key === "events") setEvents(getItems(data, "events"));
            if (key === "tasks") setTasks(getItems(data, "tasks"));
            if (key === "notes") setNotes(getItems(data, "notes"));
            if (key === "habits") setHabits(getItems(data, "habits"));
        });

        if (failed.length) {
            setError(
                "Some dashboard information could not be loaded. Check that your backend is running."
            );
        }

        setLoading(false);
    }, []);

    useEffect(() => {
        fetchDashboardData();
    }, [fetchDashboardData]);

    const stats = useMemo(() => {
        const completedTasks = tasks.filter(isCompleted);
        const pendingTasks = tasks.filter(task => !isCompleted(task));

        const overdueTasks = pendingTasks.filter(task => {
            const due = task.dueDate ? localDate(new Date(task.dueDate)) : "";
            return due && due < today;
        });

        const completedHabits = habits.filter(habit =>
            (habit.completedDates || []).includes(today)
        );

        const todayEvents = events.filter(event => {
            const start = toDate(event.start);
            return start && localDate(start) === today;
        });

        return {
            completedTasks: completedTasks.length,
            pendingTasks: pendingTasks.length,
            overdueTasks: overdueTasks.length,
            todayEvents: todayEvents.length,
            completedHabits: completedHabits.length,
            totalHabits: habits.length,
            habitProgress: habits.length
                ? Math.round((completedHabits.length / habits.length) * 100)
                : 0
        };
    }, [events, tasks, habits, today]);

    const upcomingEvents = useMemo(() => {
        const now = new Date();

        return [...events]
            .filter(event => {
                const start = toDate(event.start);
                return start && start >= now;
            })
            .sort((a, b) => new Date(a.start) - new Date(b.start))
            .slice(0, 5);
    }, [events]);

    const upcomingTasks = useMemo(() => {
        return [...tasks]
            .filter(task => !isCompleted(task) && task.dueDate)
            .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
            .slice(0, 5);
    }, [tasks]);

    const recentNotes = useMemo(() => {
        return [...notes]
            .sort((a, b) =>
                new Date(b.updatedAt || b.createdAt || 0) -
                new Date(a.updatedAt || a.createdAt || 0)
            )
            .slice(0, 5);
    }, [notes]);

    const weeklyActivity = useMemo(() => {
        return Array.from({ length: 7 }, (_, index) => {
            const date = new Date();
            date.setHours(0, 0, 0, 0);
            date.setDate(date.getDate() - (6 - index));

            const dateKey = localDate(date);

            const habitCompletions = habits.reduce((total, habit) => {
                return total +
                    ((habit.completedDates || []).includes(dateKey) ? 1 : 0);
            }, 0);

            const taskCompletions = tasks.filter(task => {
                if (!isCompleted(task)) return false;

                const completedAt = toDate(task.updatedAt);
                return completedAt && localDate(completedAt) === dateKey;
            }).length;

            return {
                date: dateKey,
                label: date.toLocaleDateString("en-US", {
                    weekday: "short"
                }),
                habits: habitCompletions,
                tasks: taskCompletions,
                total: habitCompletions + taskCompletions
            };
        });
    }, [habits, tasks]);

    const maxActivity = Math.max(
        1,
        ...weeklyActivity.map(day => day.total)
    );

    const greeting = new Date().getHours() < 12
        ? "Good morning"
        : new Date().getHours() < 17
            ? "Good afternoon"
            : "Good evening";

    return (
        <div className="dashboard-page">

            {/* HEADER */}
            <section className="dashboard-header">
                <div>
                    <p className="dashboard-eyebrow">YOUR PRODUCTIVITY SPACE</p>
                    <h1>{greeting}!</h1>
                    <p>
                        Here's your productivity overview for today.
                    </p>
                    <span className="dashboard-date">
                        {new Date().toLocaleDateString("en-US", {
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                            year: "numeric"
                        })}
                    </span>
                </div>

                <button
                    className="dashboard-refresh"
                    onClick={fetchDashboardData}
                    disabled={loading}
                >
                    ↻ {loading ? "Refreshing..." : "Refresh"}
                </button>
            </section>

            {error && (
                <div className="dashboard-error">
                    {error}
                </div>
            )}

            {/* SUMMARY CARDS */}
            <section className="dashboard-stats">
                <div className="dashboard-stat-card blue">
                    <div className="dashboard-stat-top">
                        <span>📅</span>
                        <span>Today's Events</span>
                    </div>
                    <h2>{loading ? "—" : stats.todayEvents}</h2>
                    <p>Scheduled for today</p>
                </div>

                <div className="dashboard-stat-card green">
                    <div className="dashboard-stat-top">
                        <span>✓</span>
                        <span>Completed Tasks</span>
                    </div>
                    <h2>{loading ? "—" : stats.completedTasks}</h2>
                    <p>{stats.pendingTasks} tasks remaining</p>
                </div>

                <div className="dashboard-stat-card orange">
                    <div className="dashboard-stat-top">
                        <span>🔥</span>
                        <span>Habit Progress</span>
                    </div>
                    <h2>{loading ? "—" : `${stats.habitProgress}%`}</h2>
                    <p>
                        {stats.completedHabits} of {stats.totalHabits} completed today
                    </p>
                </div>

                <div className="dashboard-stat-card purple">
                    <div className="dashboard-stat-top">
                        <span>📝</span>
                        <span>Total Notes</span>
                    </div>
                    <h2>{loading ? "—" : notes.length}</h2>
                    <p>Saved notes</p>
                </div>
            </section>

            {/* TASK ANALYTICS */}
            <section className="dashboard-panel">
                <div className="dashboard-panel-heading">
                    <div>
                        <h2>Task Overview</h2>
                        <p>Your current task progress</p>
                    </div>
                </div>

                <div className="dashboard-task-overview">
                    <div className="dashboard-task-number">
                        <span className="task-dot completed-dot"></span>
                        <div>
                            <strong>{stats.completedTasks}</strong>
                            <p>Completed</p>
                        </div>
                    </div>

                    <div className="dashboard-task-number">
                        <span className="task-dot pending-dot"></span>
                        <div>
                            <strong>{stats.pendingTasks}</strong>
                            <p>Pending</p>
                        </div>
                    </div>

                    <div className="dashboard-task-number">
                        <span className="task-dot overdue-dot"></span>
                        <div>
                            <strong>{stats.overdueTasks}</strong>
                            <p>Overdue</p>
                        </div>
                    </div>
                </div>

                <div className="dashboard-progress-track">
                    <div
                        className="dashboard-progress-fill"
                        style={{
                            width: `${tasks.length
                                ? (stats.completedTasks / tasks.length) * 100
                                : 0}%`
                        }}
                    />
                </div>

                <p className="dashboard-progress-caption">
                    {tasks.length
                        ? `${Math.round((stats.completedTasks / tasks.length) * 100)}% of all tasks completed`
                        : "No tasks created yet"}
                </p>
            </section>

            {/* HABIT PROGRESS */}
            <section className="dashboard-panel">
                <div className="dashboard-panel-heading">
                    <div>
                        <h2>Today's Habit Progress</h2>
                        <p>Keep building your daily consistency</p>
                    </div>
                    <strong className="dashboard-percentage">
                        {stats.habitProgress}%
                    </strong>
                </div>

                <div className="dashboard-progress-track habit-track">
                    <div
                        className="dashboard-progress-fill habit-fill"
                        style={{ width: `${stats.habitProgress}%` }}
                    />
                </div>

                <p className="dashboard-progress-caption">
                    {stats.completedHabits} out of {stats.totalHabits} habits completed today
                </p>

                {habits.length > 0 && (
                    <div className="dashboard-habit-list">
                        {habits.slice(0, 5).map(habit => {
                            const done = (habit.completedDates || []).includes(today);

                            return (
                                <div className="dashboard-habit-item" key={habit._id}>
                                    <span className={done ? "habit-status done" : "habit-status"}>
                                        {done ? "✓" : "○"}
                                    </span>
                                    <span>{habit.name}</span>
                                    <span className="dashboard-habit-label">
                                        {done ? "Completed" : "Pending"}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* WEEKLY ACTIVITY */}
            <section className="dashboard-panel">
                <div className="dashboard-panel-heading">
                    <div>
                        <h2>Weekly Productivity</h2>
                        <p>Task and habit completions over the last 7 days</p>
                    </div>
                </div>

                <div className="dashboard-chart">
                    {weeklyActivity.map(day => (
                        <div className="dashboard-chart-column" key={day.date}>
                            <div className="dashboard-chart-value">
                                {day.total}
                            </div>

                            <div className="dashboard-chart-bars">
                                <div
                                    className="dashboard-chart-bar habit-bar"
                                    style={{
                                        height: `${day.habits
                                            ? Math.max(5, (day.habits / maxActivity) * 120)
                                            : 0}px`
                                    }}
                                    title={`${day.habits} habit completions`}
                                />
                                <div
                                    className="dashboard-chart-bar task-bar"
                                    style={{
                                        height: `${day.tasks
                                            ? Math.max(5, (day.tasks / maxActivity) * 120)
                                            : 0}px`
                                    }}
                                    title={`${day.tasks} task completions`}
                                />
                            </div>

                            <span>{day.label}</span>
                        </div>
                    ))}
                </div>

                <div className="dashboard-chart-legend">
                    <span><i className="legend-habit"></i> Habit completions</span>
                    <span><i className="legend-task"></i> Task completions</span>
                </div>
            </section>

            {/* UPCOMING ITEMS */}
            <div className="dashboard-two-columns">

                <section className="dashboard-panel">
                    <div className="dashboard-panel-heading">
                        <div>
                            <h2>Upcoming Events</h2>
                            <p>Your next scheduled events</p>
                        </div>
                    </div>

                    {upcomingEvents.length === 0 ? (
                        <p className="dashboard-empty">No upcoming events.</p>
                    ) : (
                        <div className="dashboard-list">
                            {upcomingEvents.map(event => (
                                <div className="dashboard-list-item" key={event._id || event.id}>
                                    <span className="dashboard-list-icon">📅</span>
                                    <div>
                                        <strong>{event.title}</strong>
                                        <p>
                                            {toDate(event.start)?.toLocaleString("en-US", {
                                                day: "numeric",
                                                month: "short",
                                                hour: "numeric",
                                                minute: "2-digit"
                                            })}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="dashboard-panel">
                    <div className="dashboard-panel-heading">
                        <div>
                            <h2>Upcoming Tasks</h2>
                            <p>Tasks waiting for completion</p>
                        </div>
                    </div>

                    {upcomingTasks.length === 0 ? (
                        <p className="dashboard-empty">No pending tasks with due dates.</p>
                    ) : (
                        <div className="dashboard-list">
                            {upcomingTasks.map(task => (
                                <div className="dashboard-list-item" key={task._id}>
                                    <span className="dashboard-list-icon">✓</span>
                                    <div>
                                        <strong>{task.title}</strong>
                                        <p>
                                            Due: {toDate(task.dueDate)?.toLocaleDateString("en-US", {
                                                day: "numeric",
                                                month: "short",
                                                year: "numeric"
                                            })}
                                        </p>
                                    </div>
                                    <span className={`dashboard-priority ${String(task.priority || "").toLowerCase()}`}>
                                        {task.priority || "Normal"}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

            </div>

            {/* RECENT NOTES */}
            <section className="dashboard-panel">
                <div className="dashboard-panel-heading">
                    <div>
                        <h2>Recently Updated Notes</h2>
                        <p>Your latest saved notes</p>
                    </div>
                </div>

                {recentNotes.length === 0 ? (
                    <p className="dashboard-empty">No notes available yet.</p>
                ) : (
                    <div className="dashboard-notes-list">
                        {recentNotes.map(note => (
                            <div className="dashboard-note-item" key={note._id}>
                                <span>📝</span>
                                <div>
                                    <strong>{note.title || "Untitled Note"}</strong>
                                    <p>{note.folder || "Personal"} folder</p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

        </div>
    );
}

export default Dashboard;
