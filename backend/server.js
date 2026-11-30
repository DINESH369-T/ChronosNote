
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const Event = require("./models/Event");
const Task = require("./models/Task");
const Note = require("./models/Note");
const Habit = require("./models/Habit");
const app = express();
const PORT = 5000;

// ==============================
// MIDDLEWARE
// ==============================

app.use(express.json());
app.use(cors());

// ==============================
// ROOT ROUTE
// ==============================

app.get("/", (req, res) => {
    res.send("ChronosNote Backend is Running!");
});

// ==============================
// API TEST ROUTE
// ==============================

app.get("/api/test", (req, res) => {
    res.json({
        message: "ChronosNote API is working!",
        database:
            mongoose.connection.readyState === 1
                ? "MongoDB Connected"
                : "MongoDB Not Connected"
    });
});

// ========================================
// CALENDAR EVENT APIs
// ========================================

// CREATE EVENT
app.post("/api/events", async (req, res) => {
    try {
        const event = new Event(req.body);
        const savedEvent = await event.save();

        res.status(201).json(savedEvent);
    } catch (error) {
        res.status(400).json({
            message: "Failed to create event",
            error: error.message
        });
    }
});

// GET ALL EVENTS
app.get("/api/events", async (req, res) => {
    try {
        const events = await Event.find().sort({ start: 1 });

        res.status(200).json(events);
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch events",
            error: error.message
        });
    }
});

// UPDATE EVENT
app.put("/api/events/:id", async (req, res) => {
    try {
        const updatedEvent = await Event.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedEvent) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        res.status(200).json(updatedEvent);
    } catch (error) {
        res.status(400).json({
            message: "Failed to update event",
            error: error.message
        });
    }
});

// DELETE EVENT
app.delete("/api/events/:id", async (req, res) => {
    try {
        const deletedEvent = await Event.findByIdAndDelete(
            req.params.id
        );

        if (!deletedEvent) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        res.status(200).json({
            message: "Event deleted successfully",
            deletedEvent
        });
    } catch (error) {
        res.status(400).json({
            message: "Failed to delete event",
            error: error.message
        });
    }
});

// ========================================
// TASK MANAGEMENT APIs
// ========================================

// CREATE TASK
app.post("/api/tasks", async (req, res) => {
    try {
        const task = new Task(req.body);
        const savedTask = await task.save();

        res.status(201).json(savedTask);
    } catch (error) {
        res.status(400).json({
            message: "Failed to create task",
            error: error.message
        });
    }
});

// GET ALL TASKS
app.get("/api/tasks", async (req, res) => {
    try {
        const tasks = await Task.find().sort({
            createdAt: -1
        });

        res.status(200).json(tasks);
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch tasks",
            error: error.message
        });
    }
});

// UPDATE TASK
app.put("/api/tasks/:id", async (req, res) => {
    try {
        const updatedTask = await Task.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedTask) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        res.status(200).json(updatedTask);
    } catch (error) {
        res.status(400).json({
            message: "Failed to update task",
            error: error.message
        });
    }
});

// DELETE TASK
app.delete("/api/tasks/:id", async (req, res) => {
    try {
        const deletedTask = await Task.findByIdAndDelete(
            req.params.id
        );

        if (!deletedTask) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        res.status(200).json({
            message: "Task deleted successfully",
            deletedTask
        });
    } catch (error) {
        res.status(400).json({
            message: "Failed to delete task",
            error: error.message
        });
    }
});

// ========================================
// SMART NOTES APIs
// ========================================

// CREATE A NEW NOTE
app.post("/api/notes", async (req, res) => {
    try {
        const { date, title, content, folder } = req.body;

        if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({
                message: "A valid date in YYYY-MM-DD format is required"
            });
        }

        const note = new Note({
            date,
            title: title || "Untitled Note",
            content: content || "",
            folder: folder || "Personal"
        });

        const savedNote = await note.save();

        res.status(201).json({
            message: "Note created successfully",
            note: savedNote
        });
    } catch (error) {
        res.status(400).json({
            message: "Failed to create note",
            error: error.message
        });
    }
});

// GET ALL NOTES
app.get("/api/notes", async (req, res) => {
    try {
        const notes = await Note.find().sort({
            isPinned: -1,
            updatedAt: -1
        });

        res.status(200).json(notes);
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch notes",
            error: error.message
        });
    }
});

// GET ONE NOTE BY ITS ID
app.get("/api/notes/:id", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid note ID"
            });
        }

        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({
                message: "Note not found"
            });
        }

        res.status(200).json(note);
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch note",
            error: error.message
        });
    }
});

// UPDATE NOTE
app.put("/api/notes/:id", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid note ID"
            });
        }

        const allowedFields = [
            "title",
            "content",
            "date",
            "folder",
            "isPinned"
        ];

        const updates = {};

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        const updatedNote = await Note.findByIdAndUpdate(
            req.params.id,
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedNote) {
            return res.status(404).json({
                message: "Note not found"
            });
        }

        res.status(200).json({
            message: "Note updated successfully",
            note: updatedNote
        });
    } catch (error) {
        res.status(400).json({
            message: "Failed to update note",
            error: error.message
        });
    }
});

// PERMANENTLY DELETE NOTE
app.delete("/api/notes/:id", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid note ID"
            });
        }

        const deletedNote = await Note.findByIdAndDelete(
            req.params.id
        );

        if (!deletedNote) {
            return res.status(404).json({
                message: "Note not found"
            });
        }

        res.status(200).json({
            message: "Note permanently deleted",
            deletedNote
        });
    } catch (error) {
        res.status(500).json({
            message: "Failed to delete note",
            error: error.message
        });
    }
});


// ========================================
// HABIT TRACKER APIs
// ========================================

// CREATE HABIT
app.post("/api/habits", async (req, res) => {
    try {
        const { name, description } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                message: "Habit name is required"
            });
        }

        const habit = new Habit({
            name: name.trim(),
            description: description || ""
        });

        const savedHabit = await habit.save();

        res.status(201).json({
            message: "Habit created successfully",
            habit: savedHabit
        });
    } catch (error) {
        res.status(400).json({
            message: "Failed to create habit",
            error: error.message
        });
    }
});

// GET ALL HABITS
app.get("/api/habits", async (req, res) => {
    try {
        const habits = await Habit.find().sort({
            createdAt: -1
        });

        res.status(200).json(habits);
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch habits",
            error: error.message
        });
    }
});

// UPDATE HABIT DETAILS
app.put("/api/habits/:id", async (req, res) => {
    try {
        const updatedHabit = await Habit.findByIdAndUpdate(
            req.params.id,
            {
                name: req.body.name,
                description: req.body.description
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!updatedHabit) {
            return res.status(404).json({
                message: "Habit not found"
            });
        }

        res.status(200).json({
            message: "Habit updated successfully",
            habit: updatedHabit
        });
    } catch (error) {
        res.status(400).json({
            message: "Failed to update habit",
            error: error.message
        });
    }
});

// TOGGLE HABIT COMPLETION FOR A DATE
app.patch("/api/habits/:id/toggle", async (req, res) => {
    try {
        const { date } = req.body;

        if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({
                message: "Valid date in YYYY-MM-DD format is required"
            });
        }

        const habit = await Habit.findById(req.params.id);

        if (!habit) {
            return res.status(404).json({
                message: "Habit not found"
            });
        }

        if (habit.completedDates.includes(date)) {
            habit.completedDates = habit.completedDates.filter(
                item => item !== date
            );
        } else {
            habit.completedDates.push(date);
        }

        await habit.save();

        res.status(200).json({
            message: "Habit progress updated",
            habit
        });
    } catch (error) {
        res.status(400).json({
            message: "Failed to update habit progress",
            error: error.message
        });
    }
});

// DELETE HABIT
app.delete("/api/habits/:id", async (req, res) => {
    try {
        const deletedHabit = await Habit.findByIdAndDelete(
            req.params.id
        );

        if (!deletedHabit) {
            return res.status(404).json({
                message: "Habit not found"
            });
        }

        res.status(200).json({
            message: "Habit deleted successfully",
            deletedHabit
        });
    } catch (error) {
        res.status(400).json({
            message: "Failed to delete habit",
            error: error.message
        });
    }
});


// ========================================
// CONNECT TO MONGODB
// ========================================

async function startServer() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected Successfully");

        // Remove only the old unique date index.
        // This keeps all existing note documents.
        const indexes = await Note.collection.indexes();

        const oldDateIndex = indexes.find((index) => {
            return (
                index.unique === true &&
                index.key &&
                index.key.date === 1 &&
                Object.keys(index.key).length === 1
            );
        });

        if (oldDateIndex) {
            await Note.collection.dropIndex(oldDateIndex.name);
            console.log("Old unique note-date index removed.");
        }

        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:");
        console.error(error.message);
        process.exit(1);
    }
}

startServer();
