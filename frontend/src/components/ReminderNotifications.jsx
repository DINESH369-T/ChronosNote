import { useEffect, useRef, useState } from "react";

const REMINDER_TIMES = {
    "At time of event": 0,
    "5 minutes before": 5 * 60 * 1000,
    "10 minutes before": 10 * 60 * 1000,
    "30 minutes before": 30 * 60 * 1000,
    "1 hour before": 60 * 60 * 1000,
    "1 day before": 24 * 60 * 60 * 1000
};

function ReminderNotifications({ events = [] }) {
    const [permission, setPermission] = useState(() => {
        if (
            typeof window !== "undefined" &&
            "Notification" in window
        ) {
            return Notification.permission;
        }

        return "unsupported";
    });

    // Stores reminders that have already been sent.
    const notifiedRef = useRef(new Set());

    // Request notification permission after a user clicks.
    const enableNotifications = async () => {
        if (!("Notification" in window)) {
            setPermission("unsupported");
            return;
        }

        try {
            const result = await Notification.requestPermission();
            setPermission(result);
        } catch (error) {
            console.error("Notification permission error:", error);
        }
    };

    // Check upcoming event reminders.
    useEffect(() => {
        if (
            permission !== "granted" ||
            !("Notification" in window)
        ) {
            return;
        }

        const checkReminders = () => {
            const now = Date.now();

            events.forEach((event) => {
                const reminderOffset =
                    REMINDER_TIMES[event.reminder];

                // Ignore events without a reminder.
                if (reminderOffset === undefined) {
                    return;
                }

                const eventStart = new Date(event.start).getTime();

                if (Number.isNaN(eventStart)) {
                    return;
                }

                const notificationTime =
                    eventStart - reminderOffset;

                const eventId = event.id || event._id;

                if (!eventId) {
                    return;
                }

                // Unique key for this event and reminder setting.
                const notificationKey =
                    `${eventId}-${eventStart}-${event.reminder}`;

                // Do not send the same notification twice.
                if (notifiedRef.current.has(notificationKey)) {
                    return;
                }

                // Send only when the reminder time has arrived.
                // The 30-second window allows for browser timer delays.
                if (
                    notificationTime <= now &&
                    now - notificationTime <= 30000
                ) {
                    const notification = new Notification(
                        `ChronosNote Reminder: ${event.title}`,
                        {
                            body:
                                event.reminder === "At time of event"
                                    ? "Your event is starting now!"
                                    : `Your event is coming up. ${event.description || ""}`,
                            icon: "/favicon.ico",
                            tag: notificationKey
                        }
                    );

                    notifiedRef.current.add(notificationKey);

                    notification.onclick = () => {
                        window.focus();
                        notification.close();
                    };
                }
            });
        };

        // Check immediately and then every 10 seconds.
        checkReminders();

        const intervalId = setInterval(
            checkReminders,
            10000
        );

        return () => clearInterval(intervalId);

    }, [events, permission]);

    return (
        <div className="notification-controls">
            {permission === "unsupported" ? (
                <span className="notification-status">
                    Notifications are not supported by this browser.
                </span>
            ) : permission === "granted" ? (
                <span className="notification-status enabled">
                    Notifications enabled
                </span>
            ) : permission === "denied" ? (
                <span className="notification-status denied">
                    Notifications blocked. Allow them in browser settings.
                </span>
            ) : (
                <button
                    type="button"
                    className="notification-button"
                    onClick={enableNotifications}
                >
                    Enable Notifications
                </button>
            )}
        </div>
    );
}

export default ReminderNotifications;
