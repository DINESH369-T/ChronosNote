import ReminderNotifications from "./ReminderNotifications";
import { useState, useEffect, useMemo } from "react";
import "./Calendar.css";
import {
    Calendar as BigCalendar,
    dateFnsLocalizer
} from "react-big-calendar";

import {
    format,
    parse,
    startOfWeek,
    getDay
} from "date-fns";

import { enUS } from "date-fns/locale";

import "react-big-calendar/lib/css/react-big-calendar.css";

const API_URL = "http://localhost:5000/api/events";
const TASK_API_URL = "http://localhost:5000/api/tasks";

const locales = {
    "en-US": enUS
};

const localizer = dateFnsLocalizer({
    format,
    parse,
    startOfWeek,
    getDay,
    locales
});

// Convert Date to datetime-local input format
function toLocalInputValue(date) {
    const offset = date.getTimezoneOffset() * 60000;

    return new Date(date.getTime() - offset)
        .toISOString()
        .slice(0, 16);
}

// Convert MongoDB event into React Big Calendar event
function mapApiEvent(event) {
    return {
        ...event,
        id: event._id,
        start: new Date(event.start),
        end: new Date(event.end),
        isTask: false
    };
}

// Convert MongoDB task into a calendar item
function mapApiTask(task) {
    if (!task.dueDate) return null;

    const start = new Date(task.dueDate);

    if (Number.isNaN(start.getTime())) return null;

    // Display tasks as 30-minute calendar items
    const end = new Date(start.getTime() + 30 * 60 * 1000);

    return {
        ...task,
        id: `task-${task._id}`,
        taskId: task._id,
        start,
        end,
        title: task.title,
        isTask: true
    };
}

function Calendar() {
    const [events, setEvents] = useState([]);
    const [tasks, setTasks] = useState([]);

    const [currentDate, setCurrentDate] = useState(new Date());
    const [currentView, setCurrentView] = useState("month");

    const [modalType, setModalType] = useState(null);
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [selectedTask, setSelectedTask] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [formData, setFormData] = useState({
        title: "",
        description: "",
        start: "",
        end: "",
        category: "Personal",
        priority: "Medium",
        reminder: "None"
    });

    // ==========================================
    // LOAD EVENTS AND TASKS FROM MONGODB
    // ==========================================

    const fetchCalendarData = async () => {
        try {
            setLoading(true);
            setError("");

            const [eventResponse, taskResponse] = await Promise.all([
                fetch(API_URL),
                fetch(TASK_API_URL)
            ]);

            if (!eventResponse.ok) {
                throw new Error("Unable to fetch calendar events.");
            }

            if (!taskResponse.ok) {
                throw new Error("Unable to fetch tasks.");
            }

            const eventData = await eventResponse.json();
            const taskData = await taskResponse.json();

            setEvents(eventData.map(mapApiEvent));

            setTasks(
                taskData
                    .map(mapApiTask)
                    .filter(Boolean)
            );

        } catch (error) {
            setError(
                error.message ||
                "Failed to load calendar data. Please check your backend."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCalendarData();

        // Refresh calendar data when returning to the browser tab
        const handleFocus = () => {
            fetchCalendarData();
        };

        window.addEventListener("focus", handleFocus);

        return () => {
            window.removeEventListener("focus", handleFocus);
        };
    }, []);

    // Combine events and tasks for calendar display
    const calendarItems = useMemo(() => {
        return [...events, ...tasks];
    }, [events, tasks]);

    // ==========================================
    // OPEN ADD EVENT FORM
    // ==========================================

    const handleSelectSlot = (slotInfo) => {
        const start = slotInfo.start;

        const end = new Date(
            start.getTime() + 60 * 60 * 1000
        );

        setFormData({
            title: "",
            description: "",
            start: toLocalInputValue(start),
            end: toLocalInputValue(end),
            category: "Personal",
            priority: "Medium",
            reminder: "None"
        });

        setSelectedEvent(null);
        setSelectedTask(null);
        setError("");
        setModalType("add");
    };

    // ==========================================
    // OPEN EVENT OR TASK DETAILS
    // ==========================================

    const handleSelectEvent = (item) => {
        setError("");

        if (item.isTask) {
            setSelectedTask(item);
            setSelectedEvent(null);
            setModalType("task-details");
        } else {
            setSelectedEvent(item);
            setSelectedTask(null);
            setModalType("details");
        }
    };

    // ==========================================
    // OPEN EDIT EVENT FORM
    // ==========================================

    const handleEditEvent = (event) => {
        setFormData({
            title: event.title,
            description: event.description || "",
            start: toLocalInputValue(event.start),
            end: toLocalInputValue(event.end),
            category: event.category || "Personal",
            priority: event.priority || "Medium",
            reminder: event.reminder || "None"
        });

        setSelectedEvent(event);
        setSelectedTask(null);
        setError("");
        setModalType("edit");
    };

    // ==========================================
    // SAVE OR UPDATE EVENT IN MONGODB
    // ==========================================

    const handleSaveEvent = async (e) => {
        e.preventDefault();

        if (saving) return;

        if (!formData.title.trim()) {
            setError("Please enter an event title.");
            return;
        }

        const start = new Date(formData.start);
        const end = new Date(formData.end);

        if (
            !formData.start ||
            !formData.end ||
            Number.isNaN(start.getTime()) ||
            Number.isNaN(end.getTime()) ||
            end <= start
        ) {
            setError(
                "Please enter a valid end time after the start time."
            );
            return;
        }

        const eventData = {
            title: formData.title.trim(),
            description: formData.description.trim(),
            start: start.toISOString(),
            end: end.toISOString(),
            category: formData.category,
            priority: formData.priority,
            reminder: formData.reminder
        };

        try {
            setSaving(true);
            setError("");

            let response;

            if (modalType === "edit") {
                response = await fetch(
                    `${API_URL}/${selectedEvent.id}`,
                    {
                        method: "PUT",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(eventData)
                    }
                );
            } else {
                response = await fetch(API_URL, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(eventData)
                });
            }

            const savedEvent = await response.json();

            if (!response.ok) {
                throw new Error(
                    savedEvent.error ||
                    savedEvent.message ||
                    "Failed to save event."
                );
            }

            const formattedEvent = mapApiEvent(savedEvent);

            if (modalType === "edit") {
                setEvents((previousEvents) =>
                    previousEvents.map((event) =>
                        event.id === formattedEvent.id
                            ? formattedEvent
                            : event
                    )
                );
            } else {
                setEvents((previousEvents) => [
                    ...previousEvents,
                    formattedEvent
                ]);
            }

            closeModal();

        } catch (error) {
            setError(
                error.message ||
                "Something went wrong while saving the event."
            );
        } finally {
            setSaving(false);
        }
    };

    // ==========================================
    // DELETE EVENT FROM MONGODB
    // ==========================================

    const handleDeleteEvent = async () => {
        if (!deleteTarget || saving) return;

        try {
            setSaving(true);
            setError("");

            const response = await fetch(
                `${API_URL}/${deleteTarget.id}`,
                {
                    method: "DELETE"
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to delete event."
                );
            }

            setEvents((previousEvents) =>
                previousEvents.filter(
                    (event) => event.id !== deleteTarget.id
                )
            );

            setDeleteTarget(null);
            closeModal();

        } catch (error) {
            setError(
                error.message ||
                "Something went wrong while deleting the event."
            );
        } finally {
            setSaving(false);
        }
    };

    // ==========================================
    // UPDATE TASK STATUS FROM CALENDAR
    // ==========================================

    const handleTaskStatusChange = async (newStatus) => {
        if (!selectedTask || saving) return;

        try {
            setSaving(true);
            setError("");

            const response = await fetch(
                `${TASK_API_URL}/${selectedTask.taskId}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        status: newStatus
                    })
                }
            );

            const updatedTask = await response.json();

            if (!response.ok) {
                throw new Error(
                    updatedTask.message ||
                    updatedTask.error ||
                    "Unable to update task status."
                );
            }

            // Update the task in local state
            setTasks((previousTasks) =>
                previousTasks.map((task) =>
                    task.taskId === updatedTask._id
                        ? mapApiTask(updatedTask)
                        : task
                ).filter(Boolean)
            );

            // Update the selected task details
            setSelectedTask(
                mapApiTask(updatedTask)
            );

        } catch (error) {
            setError(
                error.message ||
                "Failed to update task status."
            );
        } finally {
            setSaving(false);
        }
    };

    // ==========================================
    // CLOSE MODALS
    // ==========================================

    const closeModal = () => {
        setModalType(null);
        setSelectedEvent(null);
        setSelectedTask(null);
        setError("");
    };

    // ==========================================
    // CUSTOM EVENT CARD
    // ==========================================

    const EventItem = ({ event }) => {
        const taskIcon = event.status === "Completed"
            ? "✓"
            : event.status === "In Progress"
                ? "↻"
                : "○";

        return (
            <div
                className={
                    event.isTask
                        ? "chronos-event-content chronos-task-event"
                        : "chronos-event-content"
                }
            >
                <span className="chronos-event-title">
                    {event.isTask
                        ? `${taskIcon} ${event.title}`
                        : event.title}
                </span>

                {!event.isTask && (
                    <div className="chronos-event-actions">
                        <button
                            type="button"
                            title="Edit event"
                            className="chronos-event-action edit-action"
                            onClick={(e) => {
                                e.stopPropagation();
                                handleEditEvent(event);
                            }}
                            onMouseDown={(e) => e.stopPropagation()}
                        >
                            ✎
                        </button>

                        <button
                            type="button"
                            title="Delete event"
                            className="chronos-event-action delete-action"
                            onClick={(e) => {
                                e.stopPropagation();
                                setDeleteTarget(event);
                            }}
                            onMouseDown={(e) => e.stopPropagation()}
                        >
                            🗑
                        </button>
                    </div>
                )}
            </div>
        );
    };

    // ==========================================
    // CALENDAR EVENT STYLING
    // ==========================================

    const eventStyleGetter = (item) => {
        if (item.isTask) {
            let backgroundColor = "#2563eb";

            if (item.status === "Completed") {
                backgroundColor = "#16a34a";
            } else if (item.status === "In Progress") {
                backgroundColor = "#d97706";
            }

            return {
                style: {
                    backgroundColor,
                    border: "none",
                    borderRadius: "5px",
                    color: "#ffffff",
                    padding: "2px 5px"
                }
            };
        }

        return {
            style: {
                backgroundColor: "#7c3aed",
                border: "none",
                borderRadius: "5px",
                color: "#ffffff",
                padding: "2px 5px"
            }
        };
    };

    // ==========================================
    // MAIN CALENDAR UI
    // ==========================================

    return (
        <div className="calendar-wrapper">

            <ReminderNotifications events={events} />

            <div className="calendar-heading">
                <h2>My Calendar</h2>

                <p>
                    Organize your schedule and manage your time.
                </p>
            </div>

            <div className="chronos-calendar-legend">
                <span>
                    <i className="legend-event"></i>
                    Calendar Events
                </span>

                <span>
                    <i className="legend-task"></i>
                    Tasks
                </span>

                <span>
                    <i className="legend-completed"></i>
                    Completed Tasks
                </span>
            </div>

            {error && (
                <div
                    className="chronos-api-message"
                    role="alert"
                    style={{
                        padding: "12px",
                        marginBottom: "15px",
                        borderRadius: "8px",
                        backgroundColor: "#ffe8e8",
                        color: "#b42318"
                    }}
                >
                    {error}
                </div>
            )}

            {loading && (
                <p className="chronos-loading">
                    Loading your events and tasks...
                </p>
            )}

            <div className="chronos-calendar">
                <BigCalendar
                    localizer={localizer}
                    events={calendarItems}

                    date={currentDate}
                    onNavigate={setCurrentDate}

                    view={currentView}
                    onView={setCurrentView}

                    startAccessor="start"
                    endAccessor="end"

                    views={["month", "week", "day"]}

                    selectable

                    onSelectSlot={handleSelectSlot}
                    onSelectEvent={handleSelectEvent}

                    components={{
                        event: EventItem
                    }}

                    eventPropGetter={eventStyleGetter}

                    popup

                    style={{ height: 650 }}

                    toolbar
                />
            </div>

            {/* ==================================
                ADD / EDIT EVENT MODAL
            ================================== */}

            {(modalType === "add" || modalType === "edit") && (
                <div
                    className="chronos-modal-overlay"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) {
                            closeModal();
                        }
                    }}
                >
                    <div className="chronos-modal">

                        <div className="chronos-modal-header">
                            <h2>
                                {modalType === "add"
                                    ? "Create New Event"
                                    : "Edit Event"}
                            </h2>

                            <button
                                type="button"
                                className="chronos-close-button"
                                onClick={closeModal}
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleSaveEvent}>

                            <label>Event Title *</label>

                            <input
                                type="text"
                                placeholder="Enter event title"
                                value={formData.title}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        title: e.target.value
                                    })
                                }
                                required
                            />

                            <label>Description</label>

                            <textarea
                                placeholder="Add event details..."
                                rows="3"
                                value={formData.description}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        description: e.target.value
                                    })
                                }
                            />

                            <div className="chronos-form-row">
                                <div>
                                    <label>Start Date & Time</label>

                                    <input
                                        type="datetime-local"
                                        value={formData.start}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                start: e.target.value
                                            })
                                        }
                                        required
                                    />
                                </div>

                                <div>
                                    <label>End Date & Time</label>

                                    <input
                                        type="datetime-local"
                                        value={formData.end}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                end: e.target.value
                                            })
                                        }
                                        required
                                    />
                                </div>
                            </div>

                            <div className="chronos-form-row">
                                <div>
                                    <label>Category</label>

                                    <select
                                        value={formData.category}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                category: e.target.value
                                            })
                                        }
                                    >
                                        <option>Personal</option>
                                        <option>Work</option>
                                        <option>Study</option>
                                        <option>Health</option>
                                        <option>Other</option>
                                    </select>
                                </div>

                                <div>
                                    <label>Priority</label>

                                    <select
                                        value={formData.priority}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                priority: e.target.value
                                            })
                                        }
                                    >
                                        <option>Low</option>
                                        <option>Medium</option>
                                        <option>High</option>
                                    </select>
                                </div>
                            </div>

                            <label>Reminder</label>

                            <select
                                value={formData.reminder}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        reminder: e.target.value
                                    })
                                }
                            >
                                <option value="None">No reminder</option>
                                <option value="At time of event">
                                    At time of event
                                </option>
                                <option value="5 minutes before">
                                    5 minutes before
                                </option>
                                <option value="10 minutes before">
                                    10 minutes before
                                </option>
                                <option value="30 minutes before">
                                    30 minutes before
                                </option>
                                <option value="1 hour before">
                                    1 hour before
                                </option>
                                <option value="1 day before">
                                    1 day before
                                </option>
                            </select>

                            <div className="chronos-modal-buttons">
                                <button
                                    type="button"
                                    className="chronos-cancel-button"
                                    onClick={closeModal}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="chronos-save-button"
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Saving..."
                                        : modalType === "add"
                                            ? "Save Event"
                                            : "Update Event"}
                                </button>
                            </div>

                        </form>
                    </div>
                </div>
            )}

            {/* ==================================
                EVENT DETAILS MODAL
            ================================== */}

            {modalType === "details" && selectedEvent && (
                <div className="chronos-modal-overlay">
                    <div className="chronos-modal">

                        <div className="chronos-modal-header">
                            <h2>Event Details</h2>

                            <button
                                type="button"
                                className="chronos-close-button"
                                onClick={closeModal}
                            >
                                ×
                            </button>
                        </div>

                        <div className="chronos-event-details">
                            <h3>{selectedEvent.title}</h3>

                            <p>
                                {selectedEvent.description ||
                                    "No description added."}
                            </p>

                            <div className="chronos-detail-item">
                                <strong>Start:</strong>
                                <span>
                                    {selectedEvent.start.toLocaleString()}
                                </span>
                            </div>

                            <div className="chronos-detail-item">
                                <strong>End:</strong>
                                <span>
                                    {selectedEvent.end.toLocaleString()}
                                </span>
                            </div>

                            <div className="chronos-detail-item">
                                <strong>Category:</strong>
                                <span>{selectedEvent.category}</span>
                            </div>

                            <div className="chronos-detail-item">
                                <strong>Priority:</strong>
                                <span>{selectedEvent.priority}</span>
                            </div>

                            <div className="chronos-detail-item">
                                <strong>Reminder:</strong>
                                <span>{selectedEvent.reminder}</span>
                            </div>
                        </div>

                        <div className="chronos-modal-buttons">
                            <button
                                type="button"
                                className="chronos-cancel-button"
                                onClick={closeModal}
                            >
                                Close
                            </button>

                            <button
                                type="button"
                                className="chronos-save-button"
                                onClick={() => handleEditEvent(selectedEvent)}
                            >
                                Edit Event
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ==================================
                TASK DETAILS MODAL
            ================================== */}

            {modalType === "task-details" && selectedTask && (
                <div className="chronos-modal-overlay">
                    <div className="chronos-modal">

                        <div className="chronos-modal-header">
                            <h2>Task Details</h2>

                            <button
                                type="button"
                                className="chronos-close-button"
                                onClick={closeModal}
                            >
                                ×
                            </button>
                        </div>

                        <div className="chronos-event-details">

                            <h3>{selectedTask.title.replace(/^✓\s*/, "")}</h3>

                            <p>
                                {selectedTask.description ||
                                    "No description added."}
                            </p>

                            <div className="chronos-detail-item">
                                <strong>Due Date:</strong>
                                <span>
                                    {selectedTask.start.toLocaleString()}
                                </span>
                            </div>

                            <div className="chronos-detail-item">
                                <strong>Category:</strong>
                                <span>{selectedTask.category}</span>
                            </div>

                            <div className="chronos-detail-item">
                                <strong>Priority:</strong>
                                <span>{selectedTask.priority}</span>
                            </div>

                            <div className="chronos-detail-item">
                                <strong>Status:</strong>

                                <select
                                    value={selectedTask.status}
                                    onChange={(e) =>
                                        handleTaskStatusChange(e.target.value)
                                    }
                                    disabled={saving}
                                >
                                    <option value="Pending">Pending</option>
                                    <option value="In Progress">
                                        In Progress
                                    </option>
                                    <option value="Completed">
                                        Completed
                                    </option>
                                </select>
                            </div>

                            {saving && (
                                <p>Updating task status...</p>
                            )}

                        </div>

                        <div className="chronos-modal-buttons">
                            <button
                                type="button"
                                className="chronos-cancel-button"
                                onClick={closeModal}
                            >
                                Close
                            </button>
                        </div>

                    </div>
                </div>
            )}

            {/* ==================================
                DELETE CONFIRMATION MODAL
            ================================== */}

            {deleteTarget && (
                <div className="chronos-modal-overlay">
                    <div className="chronos-modal chronos-delete-modal">

                        <h2>Delete Event?</h2>

                        <p>
                            Are you sure you want to delete
                            <strong> {deleteTarget.title}</strong>?
                        </p>

                        <div className="chronos-modal-buttons">
                            <button
                                type="button"
                                className="chronos-cancel-button"
                                onClick={() => setDeleteTarget(null)}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="chronos-delete-button"
                                onClick={handleDeleteEvent}
                                disabled={saving}
                            >
                                {saving ? "Deleting..." : "Delete Event"}
                            </button>
                        </div>

                    </div>
                </div>
            )}

        </div>
    );
}

export default Calendar;
