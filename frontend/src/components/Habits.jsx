import { useCallback, useEffect, useMemo, useState } from "react";
import "./Habits.css";

const API_URL = "http://localhost:5000/api/habits";

function getLocalDate(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function getStreak(completedDates) {
    const completed = new Set(completedDates || []);
    let cursor = new Date();
    cursor.setHours(0, 0, 0, 0);

    // If today is not completed, allow the streak to continue from yesterday.
    if (!completed.has(getLocalDate(cursor))) {
        cursor.setDate(cursor.getDate() - 1);
    }

    let streak = 0;

    while (completed.has(getLocalDate(cursor))) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
    }

    return streak;
}

function getLastSevenDays() {
    return Array.from({ length: 7 }, (_, index) => {
        const date = new Date();
        date.setHours(0, 0, 0, 0);
        date.setDate(date.getDate() - (6 - index));

        return {
            date: getLocalDate(date),
            day: date.toLocaleDateString("en-US", { weekday: "short" }),
            number: date.getDate()
        };
    });
}

function Habits() {
    const [habits, setHabits] = useState([]);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [busyId, setBusyId] = useState(null);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);

    const today = getLocalDate();
    const weekDays = useMemo(() => getLastSevenDays(), []);

    const fetchHabits = useCallback(async () => {
        try {
            setError("");
            const response = await fetch(API_URL);

            if (!response.ok) {
                throw new Error("Unable to load habits.");
            }

            const data = await response.json();
            setHabits(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchHabits();
    }, [fetchHabits]);

    const completedToday = habits.filter(habit =>
        (habit.completedDates || []).includes(today)
    ).length;

    const progress = habits.length
        ? Math.round((completedToday / habits.length) * 100)
        : 0;

    const resetForm = () => {
        setName("");
        setDescription("");
        setEditingId(null);
        setShowForm(false);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!name.trim()) {
            setError("Please enter a habit name.");
            return;
        }

        try {
            setSaving(true);
            setError("");

            const isEditing = Boolean(editingId);

            const response = await fetch(
                isEditing ? `${API_URL}/${editingId}` : API_URL,
                {
                    method: isEditing ? "PUT" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        name: name.trim(),
                        description: description.trim()
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not save habit.");
            }

            resetForm();
            await fetchHabits();
        } catch (err) {
            setError(err.message || "Could not save habit.");
        } finally {
            setSaving(false);
        }
    };

    const startEditing = (habit) => {
        setEditingId(habit._id);
        setName(habit.name);
        setDescription(habit.description || "");
        setShowForm(true);
        setError("");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const toggleHabit = async (habit) => {
        try {
            setBusyId(habit._id);
            setError("");

            const response = await fetch(
                `${API_URL}/${habit._id}/toggle`,
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ date: today })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not update habit.");
            }

            setHabits(current =>
                current.map(item =>
                    item._id === habit._id ? data.habit : item
                )
            );
        } catch (err) {
            setError(err.message || "Could not update habit.");
        } finally {
            setBusyId(null);
        }
    };

    const deleteHabit = async (habit) => {
        const confirmed = window.confirm(
            `Permanently delete "${habit.name}" and its history?`
        );

        if (!confirmed) return;

        try {
            setBusyId(habit._id);
            setError("");

            const response = await fetch(`${API_URL}/${habit._id}`, {
                method: "DELETE"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not delete habit.");
            }

            setHabits(current =>
                current.filter(item => item._id !== habit._id)
            );

            if (editingId === habit._id) resetForm();
        } catch (err) {
            setError(err.message || "Could not delete habit.");
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div className="habits-page">
            <div className="habits-header">
                <div>
                    <p className="habits-eyebrow">BUILD BETTER ROUTINES</p>
                    <h1>Habit Tracker</h1>
                    <p className="habits-subtitle">
                        Small steps every day lead to big results.
                    </p>
                </div>

                <button
                    className="habit-add-button"
                    onClick={() => {
                        if (showForm) {
                            resetForm();
                        } else {
                            setEditingId(null);
                            setName("");
                            setDescription("");
                            setShowForm(true);
                        }
                    }}
                >
                    {showForm ? "Cancel" : "+ Add Habit"}
                </button>
            </div>

            {error && (
                <div className="habit-error">
                    {error}
                </div>
            )}

            {showForm && (
                <form className="habit-form" onSubmit={handleSubmit}>
                    <h2>{editingId ? "Edit Habit" : "Create a New Habit"}</h2>

                    <label htmlFor="habit-name">Habit name</label>
                    <input
                        id="habit-name"
                        type="text"
                        placeholder="e.g. Practice DSA"
                        value={name}
                        onChange={event => setName(event.target.value)}
                        maxLength={100}
                        required
                    />

                    <label htmlFor="habit-description">Description</label>
                    <textarea
                        id="habit-description"
                        placeholder="What do you want to achieve?"
                        value={description}
                        onChange={event => setDescription(event.target.value)}
                        rows={3}
                    />

                    <button
                        type="submit"
                        className="habit-save-button"
                        disabled={saving}
                    >
                        {saving
                            ? "Saving..."
                            : editingId
                                ? "Update Habit"
                                : "Create Habit"}
                    </button>
                </form>
            )}

            <div className="habit-stats">
                <div className="habit-stat-card">
                    <span className="habit-stat-icon">🎯</span>
                    <div>
                        <p>Total Habits</p>
                        <h2>{habits.length}</h2>
                    </div>
                </div>

                <div className="habit-stat-card">
                    <span className="habit-stat-icon">✅</span>
                    <div>
                        <p>Completed Today</p>
                        <h2>{completedToday} / {habits.length}</h2>
                    </div>
                </div>

                <div className="habit-stat-card">
                    <span className="habit-stat-icon">📈</span>
                    <div>
                        <p>Daily Progress</p>
                        <h2>{progress}%</h2>
                    </div>
                </div>
            </div>

            <section className="habit-progress-section">
                <div className="habit-section-heading">
                    <div>
                        <h2>Today's Progress</h2>
                        <p>
                            {new Date().toLocaleDateString("en-US", {
                                weekday: "long",
                                day: "numeric",
                                month: "long",
                                year: "numeric"
                            })}
                        </p>
                    </div>
                    <strong>{progress}%</strong>
                </div>

                <div className="habit-progress-track">
                    <div
                        className="habit-progress-fill"
                        style={{ width: `${progress}%` }}
                    />
                </div>
            </section>

            <section className="habit-list-section">
                <div className="habit-section-heading">
                    <div>
                        <h2>Your Daily Habits</h2>
                        <p>Check off each habit as you complete it.</p>
                    </div>
                </div>

                {loading ? (
                    <p className="habit-empty">Loading habits...</p>
                ) : habits.length === 0 ? (
                    <div className="habit-empty">
                        <span>🌱</span>
                        <h3>No habits yet</h3>
                        <p>Create your first habit and start building consistency.</p>
                        <button
                            className="habit-add-button"
                            onClick={() => setShowForm(true)}
                        >
                            + Create Your First Habit
                        </button>
                    </div>
                ) : (
                    <div className="habit-cards">
                        {habits.map(habit => {
                            const isCompleted =
                                (habit.completedDates || []).includes(today);

                            const streak = getStreak(habit.completedDates);

                            return (
                                <article
                                    className={`habit-card ${isCompleted ? "completed" : ""}`}
                                    key={habit._id}
                                >
                                    <div className="habit-card-top">
                                        <button
                                            className={`habit-check ${isCompleted ? "checked" : ""}`}
                                            onClick={() => toggleHabit(habit)}
                                            disabled={busyId === habit._id}
                                            aria-label={
                                                isCompleted
                                                    ? "Mark incomplete"
                                                    : "Mark complete"
                                            }
                                        >
                                            {isCompleted ? "✓" : ""}
                                        </button>

                                        <div className="habit-card-info">
                                            <h3>{habit.name}</h3>
                                            <p>
                                                {habit.description ||
                                                    "Keep going, one day at a time."}
                                            </p>
                                        </div>

                                        <span className="habit-frequency">
                                            Daily
                                        </span>
                                    </div>

                                    <div className="habit-card-bottom">
                                        <span className="habit-streak">
                                            🔥 {streak} day{streak === 1 ? "" : "s"} streak
                                        </span>

                                        <div className="habit-week">
                                            {weekDays.map(day => {
                                                const done =
                                                    (habit.completedDates || []).includes(day.date);

                                                return (
                                                    <div
                                                        className="habit-week-day"
                                                        key={day.date}
                                                        title={`${day.date}${done ? " - Completed" : " - Not completed"}`}
                                                    >
                                                        <span>{day.day}</span>
                                                        <span
                                                            className={`habit-week-dot ${done ? "done" : ""} ${day.date === today ? "today" : ""}`}
                                                        >
                                                            {done ? "✓" : day.number}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        <div className="habit-actions">
                                            <button
                                                onClick={() => startEditing(habit)}
                                                disabled={busyId === habit._id}
                                            >
                                                Edit
                                            </button>
                                            <button
                                                className="habit-delete"
                                                onClick={() => deleteHabit(habit)}
                                                disabled={busyId === habit._id}
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}

export default Habits;
