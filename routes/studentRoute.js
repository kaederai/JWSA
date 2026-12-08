const express = require('express');
const Student = require('../models/Student');

const router = express.Router();

router.get('/', async (req, res) => {
    try {
        const searchTerm = typeof req.query.q === 'string' ? req.query.q.trim() : '';
        const filter = searchTerm
            ? {
                $or: [
                    { name: { $regex: escapeRegex(searchTerm), $options: 'i' } },
                    { email: { $regex: escapeRegex(searchTerm), $options: 'i' } },
                    { course: { $regex: escapeRegex(searchTerm), $options: 'i' } },
                    {
                        $expr: {
                            $or: [
                                {
                                    $regexMatch: {
                                        input: { $ifNull: [{ $toString: '$id' }, ''] },
                                        regex: escapeRegex(searchTerm),
                                        options: 'i'
                                    }
                                },
                                {
                                    $regexMatch: {
                                        input: { $ifNull: [{ $toString: '$yearLevel' }, ''] },
                                        regex: escapeRegex(searchTerm),
                                        options: 'i'
                                    }
                                }
                            ]
                        }
                    }
                ]
            }
            : {};

        const students = await Student.find(filter).sort({ id: -1 });
        return res.status(200).json(students);
    } catch (error) {
        return sendDatabaseError(res, error);
    }
});

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.get('/:id', async (req, res) => {
    const id = parseStudentId(req.params.id);
    if (id === null) {
        return res.status(400).json({ message: 'Invalid student ID' });
    }

    try {
        const student = await Student.findOne({ id });
        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        return res.status(200).json(student);
    } catch (error) {
        return sendDatabaseError(res, error);
    }
});

router.post('/', async (req, res) => {
    const validationError = validateStudentBody(req.body);
    if (validationError) {
        return res.status(400).json({ message: validationError });
    }

    try {
        const student = new Student({
            id: await nextStudentId(),
            name: req.body.name.trim(),
            email: req.body.email.trim(),
            course: req.body.course.trim(),
            yearLevel: Number(req.body.yearLevel)
        });

        const savedStudent = await student.save();
        return res.status(201).json(savedStudent);
    } catch (error) {
        return sendDatabaseError(res, error);
    }
});

router.put('/:id', async (req, res) => {
    const id = parseStudentId(req.params.id);
    if (id === null) {
        return res.status(400).json({ message: 'Invalid student ID' });
    }

    const validationError = validateStudentBody(req.body);
    if (validationError) {
        return res.status(400).json({ message: validationError });
    }

    try {
        const student = await Student.findOneAndUpdate(
            { id },
            {
                name: req.body.name.trim(),
                email: req.body.email.trim(),
                course: req.body.course.trim(),
                yearLevel: Number(req.body.yearLevel)
            },
            { new: true, runValidators: true }
        );

        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        return res.status(200).json(student);
    } catch (error) {
        return sendDatabaseError(res, error);
    }
});

router.delete('/:id', async (req, res) => {
    const id = parseStudentId(req.params.id);
    if (id === null) {
        return res.status(400).json({ message: 'Invalid student ID' });
    }

    try {
        const student = await Student.findOneAndDelete({ id });
        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        return res.status(200).json({ message: 'Student deleted successfully' });
    } catch (error) {
        return sendDatabaseError(res, error);
    }
});

function validateStudentBody(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return 'Send a student object in the request body';
    }

    const requiredTextFields = ['name', 'email', 'course'];
    const missingFields = requiredTextFields.filter((field) => {
        return typeof body[field] !== 'string' || !body[field].trim();
    });

    if (missingFields.length > 0) {
        return `These fields must contain text: ${missingFields.join(', ')}`;
    }

    const yearLevel = typeof body.yearLevel === 'string' && body.yearLevel.trim() !== ''
        ? Number(body.yearLevel)
        : body.yearLevel;
    if (!Number.isInteger(yearLevel) || yearLevel < 1) {
        return 'yearLevel must be a positive whole number';
    }

    return null;
}

function parseStudentId(value) {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function nextStudentId() {
    const lastStudent = await Student.findOne().sort({ id: -1 }).select({ id: 1 }).lean();
    return lastStudent ? lastStudent.id + 1 : 1;
}

function sendDatabaseError(res, error) {
    if (error.name === 'ValidationError') {
        return res.status(400).json({ message: error.message });
    }

    if (error.code === 11000) {
        const field = Object.keys(error.keyPattern || {})[0];
        const message = field === 'email'
            ? 'A student with this email already exists'
            : 'A student with this ID already exists';
        return res.status(409).json({ message });
    }

    console.error(`Student database request failed: ${error.message}`);
    return res.status(500).json({ message: 'Unable to complete student request' });
}

module.exports = router;
