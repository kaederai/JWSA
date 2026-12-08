const express = require("express");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const students = [];
let nextStudentId = 1;

function parseStudentId(value) {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
}

function validateStudentFields(body, { partial = false } = {}) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return "Request body must be a JSON object.";
    }

    const fields = ["name", "course"];
    const providedFields = fields.filter((field) => body[field] !== undefined);

    if ((!partial && providedFields.length !== fields.length) || (partial && providedFields.length === 0)) {
        return partial
            ? "Provide at least one field: name or course."
            : "Both name and course are required.";
    }

    for (const field of providedFields) {
        if (typeof body[field] !== "string" || body[field].trim() === "") {
            return `${field} must be a non-empty string.`;
        }
    }

    return null;
}

function requireStudentId(req, res) {
    const id = parseStudentId(req.params.id);
    if (id === null) {
        res.status(400).json({ message: "Invalid student ID." });
        return null;
    }
    return id;
}

app.get("/api/students", (req, res) => {
    res.status(200).json(students);
});

app.get("/api/students/:id", (req, res) => {
    const id = requireStudentId(req, res);
    if (id === null) return;

    const student = students.find((item) => item.id === id);
    if (!student) return res.status(404).json({ message: "Student not found." });
    res.status(200).json(student);
});

app.post("/api/students", (req, res) => {
    const validationError = validateStudentFields(req.body);
    if (validationError) {
        return res.status(400).json({ message: validationError });
    }

    const student = {
        id: nextStudentId++,
        name: req.body.name.trim(),
        course: req.body.course.trim(),
    };
    students.push(student);
    res.location(`/api/students/${student.id}`).status(201).json(student);
});

app.put("/api/students/:id", (req, res) => {
    const validationError = validateStudentFields(req.body);
    if (validationError) {
        return res.status(400).json({ message: validationError });
    }

    const id = requireStudentId(req, res);
    if (id === null) return;

    const student = students.find((item) => item.id === id);
    if (!student) return res.status(404).json({ message: "Student not found." });

    student.name = req.body.name.trim();
    student.course = req.body.course.trim();
    res.status(200).json(student);
});

app.patch("/api/students/:id", (req, res) => {
    const validationError = validateStudentFields(req.body, { partial: true });
    if (validationError) {
        return res.status(400).json({ message: validationError });
    }

    const id = requireStudentId(req, res);
    if (id === null) return;

    const student = students.find((item) => item.id === id);
    if (!student) return res.status(404).json({ message: "Student not found." });

    for (const field of ["name", "course"]) {
        if (req.body[field] !== undefined) student[field] = req.body[field].trim();
    }
    res.status(200).json(student);
});

app.delete("/api/students/:id", (req, res) => {
    const id = requireStudentId(req, res);
    if (id === null) return;

    const index = students.findIndex((item) => item.id === id);
    if (index === -1) return res.status(404).json({ message: "Student not found." });

    const [student] = students.splice(index, 1);
    res.status(200).json({ message: "Student deleted.", student });
});

app.get("/home", (req, res) => {
    res.send("Welcome to my page");
});

app.use((req, res) => {
    res.status(404).json({ message: "Endpoint not found." });
});

app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({ message: "Request body contains invalid JSON." });
    }

    console.error(err);
    res.status(500).json({ message: "An unexpected server error occurred." });
});

function startServer() {
    const port = process.env.PORT || 3000;
    app.listen(port, () => {
        console.log(`Server is running on http://localhost:${port}`);
    });
}

if (require.main === module) {
    startServer();
}

module.exports = app;
