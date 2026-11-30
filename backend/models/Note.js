
const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema(
    {
        date: {
            type: String,
            required: true
        },

        title: {
            type: String,
            default: "Untitled Note",
            trim: true
        },

        content: {
            type: String,
            default: ""
        },

        folder: {
            type: String,
            enum: ["Personal", "Work", "Study", "Ideas"],
            default: "Personal"
        },

        isPinned: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

const Note = mongoose.model("Note", noteSchema);

module.exports = Note;
