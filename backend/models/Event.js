const mongoose = require("mongoose");
const eventSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            default: ""
        },

        start: {
            type: Date,
            required: true
        },

        end: {
            type: Date,
            required: true
        },

        category: {
            type: String,
            enum: ["Personal", "Work", "Study", "Health", "Other"],
            default: "Personal"
        },

        priority: {
            type: String,
            enum: ["Low", "Medium", "High"],
            default: "Medium"
        },

        reminder: {
            type: String,
            default: "None"
        }
    },
    {
        timestamps: true
    }
);

// Ensure the end date is after the start date
eventSchema.pre("validate", function () {
    if (this.start && this.end && this.end <= this.start) {
        this.invalidate("end", "End time must be after start time");
    }
});

const Event = mongoose.model("Event", eventSchema);

module.exports = Event;
