
const mongoose = require("mongoose");

const habitSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            default: ""
        },

        frequency: {
            type: String,
            enum: ["Daily"],
            default: "Daily"
        },

        completedDates: {
            type: [String],
            default: []
        }
    },
    {
        timestamps: true
    }
);

const Habit = mongoose.model("Habit", habitSchema);

module.exports = Habit;
