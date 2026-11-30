import { useEffect, useState } from "react";
import "./Tasks.css";
const API_URL = "http://localhost:5000/api/tasks";

const initialForm = {
    title: "",
    description: "",
    dueDate: "",
    priority: "Medium",
    status: "Pending",
    category: "Personal"
};

function formatDateForInput(date) {
    if (!date) return "";

    const value = new Date(date);

    if (Number.isNaN(value.getTime())) return "";

    const offset = value.getTimezoneOffset();
    const localDate = new Date(value.getTime() - offset * 60000);

    return localDate.toISOString().slice(0, 16);
}

function formatDisplayDate(date) {
    if (!date) return "No due date";

    return new Date(date).toLocaleString([], {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function Tasks() {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    const [showForm, setShowForm] = useState(false);
    const [editingTask, setEditingTask] = useState(null);

    const [formData, setFormData] = useState(initialForm);

    const [statusFilter, setStatusFilter] = useState("All");
    const [priorityFilter, setPriorityFilter] = useState("All");

    // FETCH TASKS
    const fetchTasks = async () => {
        try {
            setError("");

            const response = await fetch(API_URL);

            if (!response.ok) {
                throw new Error("Unable to load tasks.");
            }

            const data = await response.json();
            setTasks(data);

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTasks();
    }, []);

    // HANDLE FORM INPUTS
    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    // OPEN ADD FORM
    const openAddForm = () => {
        setEditingTask(null);
        setFormData(initialForm);
        setShowForm(true);
        setError("");
    };

    // OPEN EDIT FORM
    const openEditForm = (task) => {
        setEditingTask(task);

        setFormData({
            title: task.title || "",
            description: task.description || "",
            dueDate: formatDateForInput(task.dueDate),
            priority: task.priority || "Medium",
            status: task.status || "Pending",
            category: task.category || "Personal"
        });

        setShowForm(true);
        setError("");
    };

    // SAVE TASK
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.title.trim()) {
            setError("Please enter a task title.");
            return;
        }

        try {
            setSaving(true);
            setError("");

            const payload = {
                ...formData,
                title: formData.title.trim(),
                dueDate: formData.dueDate
                    ? new Date(formData.dueDate).toISOString()
                    : null
            };

            const url = editingTask
                ? `${API_URL}/${editingTask._id}`
                : API_URL;

            const response = await fetch(url, {
                method: editingTask ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error || result.message || "Unable to save task."
                );
            }

            if (editingTask) {
                setTasks((previous) =>
                    previous.map((task) =>
                        task._id === editingTask._id ? result : task
                    )
                );
            } else {
                setTasks((previous) => [result, ...previous]);
            }

            setShowForm(false);
            setEditingTask(null);
            setFormData(initialForm);

        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    // DELETE TASK
    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this task?"
        );

        if (!confirmed) return;

        try {
            setError("");

            const response = await fetch(`${API_URL}/${id}`, {
                method: "DELETE"
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Unable to delete task.");
            }

            setTasks((previous) =>
                previous.filter((task) => task._id !== id)
            );

        } catch (err) {
            setError(err.message);
        }
    };

    // UPDATE TASK STATUS
    const updateStatus = async (task, newStatus) => {
        try {
            setError("");

            const response = await fetch(`${API_URL}/${task._id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    status: newStatus
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Unable to update status.");
            }

            setTasks((previous) =>
                previous.map((item) =>
                    item._id === task._id ? result : item
                )
            );

        } catch (err) {
            setError(err.message);
        }
    };

    // FILTER TASKS
    const filteredTasks = tasks.filter((task) => {
        const matchesStatus =
            statusFilter === "All" || task.status === statusFilter;

        const matchesPriority =
            priorityFilter === "All" || task.priority === priorityFilter;

        return matchesStatus && matchesPriority;
    });

    // DASHBOARD COUNTS
    const totalTasks = tasks.length;

    const completedTasks = tasks.filter(
        (task) => task.status === "Completed"
    ).length;

    const pendingTasks = tasks.filter(
        (task) => task.status === "Pending"
    ).length;

    const inProgressTasks = tasks.filter(
        (task) => task.status === "In Progress"
    ).length;

    const overdueTasks = tasks.filter((task) => {
        return (
            task.dueDate &&
            new Date(task.dueDate).getTime() < Date.now() &&
            task.status !== "Completed"
        );
    }).length;

    const isOverdue = (task) => {
        return (
            task.dueDate &&
            new Date(task.dueDate).getTime() < Date.now() &&
            task.status !== "Completed"
        );
    };

    return (
        <div className="tasks-page">

            {/* PAGE HEADER */}
            <div className="tasks-heading">
                <div>
                    <h2>My Tasks</h2>
                    <p>Organize your work, track progress and stay productive.</p>
                </div>

                <button
                    className="add-task-button"
                    onClick={openAddForm}
                >
                    + Add New Task
                </button>
            </div>

            {/* ERROR MESSAGE */}
            {error && (
                <div className="task-error">
                    {error}
                    <button onClick={() => setError("")}>×</button>
                </div>
            )}

            {/* SUMMARY CARDS */}
            <div className="task-summary">

                <div className="task-summary-card">
                    <span>Total Tasks</span>
                    <strong>{totalTasks}</strong>
                </div>

                <div className="task-summary-card">
                    <span>Pending</span>
                    <strong>{pendingTasks}</strong>
                </div>

                <div className="task-summary-card">
                    <span>In Progress</span>
                    <strong>{inProgressTasks}</strong>
                </div>

                <div className="task-summary-card">
                    <span>Completed</span>
                    <strong>{completedTasks}</strong>
                </div>

                <div className="task-summary-card overdue-summary">
                    <span>Overdue</span>
                    <strong>{overdueTasks}</strong>
                </div>

            </div>

            {/* TASK FORM */}
            {showForm && (
                <div className="task-form-card">

                    <div className="task-form-heading">
                        <h3>
                            {editingTask ? "Edit Task" : "Create New Task"}
                        </h3>

                        <button
                            type="button"
                            className="close-task-form"
                            onClick={() => setShowForm(false)}
                        >
                            ×
                        </button>
                    </div>

                    <form onSubmit={handleSubmit}>

                        <div className="task-form-grid">

                            <div className="task-field full-width">
                                <label>Task Title *</label>

                                <input
                                    type="text"
                                    name="title"
                                    value={formData.title}
                                    onChange={handleChange}
                                    placeholder="Enter task title"
                                    required
                                />
                            </div>

                            <div className="task-field full-width">
                                <label>Description</label>

                                <textarea
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    placeholder="Describe your task..."
                                    rows="3"
                                />
                            </div>

                            <div className="task-field">
                                <label>Due Date</label>

                                <input
                                    type="datetime-local"
                                    name="dueDate"
                                    value={formData.dueDate}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="task-field">
                                <label>Priority</label>

                                <select
                                    name="priority"
                                    value={formData.priority}
                                    onChange={handleChange}
                                >
                                    <option value="Low">Low</option>
                                    <option value="Medium">Medium</option>
                                    <option value="High">High</option>
                                </select>
                            </div>

                            <div className="task-field">
                                <label>Status</label>

                                <select
                                    name="status"
                                    value={formData.status}
                                    onChange={handleChange}
                                >
                                    <option value="Pending">Pending</option>
                                    <option value="In Progress">In Progress</option>
                                    <option value="Completed">Completed</option>
                                </select>
                            </div>

                            <div className="task-field">
                                <label>Category</label>

                                <select
                                    name="category"
                                    value={formData.category}
                                    onChange={handleChange}
                                >
                                    <option value="Personal">Personal</option>
                                    <option value="Work">Work</option>
                                    <option value="Study">Study</option>
                                    <option value="Health">Health</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>

                        </div>

                        <div className="task-form-actions">

                            <button
                                type="button"
                                className="cancel-task-button"
                                onClick={() => setShowForm(false)}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="save-task-button"
                                disabled={saving}
                            >
                                {saving
                                    ? "Saving..."
                                    : editingTask
                                        ? "Update Task"
                                        : "Save Task"}
                            </button>

                        </div>

                    </form>
                </div>
            )}

            {/* FILTERS */}
            <div className="task-filter-bar">

                <div>
                    <label>Filter by status</label>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="All">All Statuses</option>
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                    </select>
                </div>

                <div>
                    <label>Filter by priority</label>

                    <select
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value)}
                    >
                        <option value="All">All Priorities</option>
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                    </select>
                </div>

                <span className="task-result-count">
                    Showing {filteredTasks.length} of {totalTasks} tasks
                </span>

            </div>

            {/* TASK LIST */}
            <div className="task-list-section">

                <div className="task-list-heading">
                    <h3>Your Tasks</h3>
                </div>

                {loading ? (
                    <div className="task-empty-state">
                        Loading your tasks...
                    </div>
                ) : filteredTasks.length === 0 ? (
                    <div className="task-empty-state">
                        <div className="empty-task-icon">✓</div>
                        <h3>No tasks found</h3>
                        <p>Create a task or change your filters to see tasks here.</p>

                        {tasks.length === 0 && (
                            <button
                                className="add-task-button"
                                onClick={openAddForm}
                            >
                                Create Your First Task
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="task-list">

                        {filteredTasks.map((task) => (
                            <div className="task-card" key={task._id}>

                                <div className="task-card-main">

                                    <div className="task-card-title-row">

                                        <h4 className={
                                            task.status === "Completed"
                                                ? "completed-task-title"
                                                : ""
                                        }>
                                            {task.title}
                                        </h4>

                                        <span className={`task-priority priority-${task.priority.toLowerCase()}`}>
                                            {task.priority}
                                        </span>

                                    </div>

                                    {task.description && (
                                        <p className="task-description">
                                            {task.description}
                                        </p>
                                    )}

                                    <div className="task-meta">

                                        <span className="task-category">
                                            {task.category}
                                        </span>

                                        <span className={
                                            isOverdue(task)
                                                ? "task-due-date overdue"
                                                : "task-due-date"
                                        }>
                                            {isOverdue(task) ? "Overdue · " : "Due · "}
                                            {formatDisplayDate(task.dueDate)}
                                        </span>

                                    </div>

                                </div>

                                <div className="task-card-actions">

                                    <select
                                        className="task-status-select"
                                        value={task.status}
                                        onChange={(e) =>
                                            updateStatus(task, e.target.value)
                                        }
                                        aria-label={`Status for ${task.title}`}
                                    >
                                        <option value="Pending">Pending</option>
                                        <option value="In Progress">In Progress</option>
                                        <option value="Completed">Completed</option>
                                    </select>

                                    <button
                                        className="edit-task-button"
                                        onClick={() => openEditForm(task)}
                                    >
                                        Edit
                                    </button>

                                    <button
                                        className="delete-task-button"
                                        onClick={() => handleDelete(task._id)}
                                    >
                                        Delete
                                    </button>

                                </div>

                            </div>
                        ))}

                    </div>
                )}

            </div>

        </div>
    );
}

export default Tasks;
