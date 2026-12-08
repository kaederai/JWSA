const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true },
        name: { type: String, required: true, trim: true },
        email: { type: String, default: "", trim: true },
        course: { type: String, required: true, trim: true },
        yearLevel: { type: Number, default: null },
    },
    { versionKey: false, collection: "students" }
);

module.exports = mongoose.model("Student", studentSchema);
