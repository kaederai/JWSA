const express = require('express');
const Teacher = require('../models/Teacher');

const router = express.Router();

router.get('/', async (req, res) => {
    try {
        const searchTerm = typeof req.query.q === 'string' ? req.query.q.trim() : '';
        const escapedSearchTerm = escapeRegex(searchTerm);
        const filter = searchTerm
            ? {
                $or: [
                    { name: { $regex: escapedSearchTerm, $options: 'i' } },
                    { email: { $regex: escapedSearchTerm, $options: 'i' } },
                    { subject: { $regex: escapedSearchTerm, $options: 'i' } },
                    { department: { $regex: escapedSearchTerm, $options: 'i' } },
                    {
                        $expr: {
                            $regexMatch: {
                                input: { $ifNull: [{ $toString: '$id' }, ''] },
                                regex: escapedSearchTerm,
                                options: 'i'
                            }
                        }
                    }
                ]
            }
            : {};

        const teachers = await Teacher.find(filter).sort({ id: -1 });
        return res.status(200).json(teachers);
    } catch (error) {
        return sendDatabaseError(res, error);
    }
});

router.get('/:id', async (req, res) => {
    const id = parseTeacherId(req.params.id);
    if (id === null) {
        return res.status(400).json({ message: 'Invalid teacher ID' });
    }

    try {
        const teacher = await Teacher.findOne({ id });
        if (!teacher) {
            return res.status(404).json({ message: 'Teacher not found' });
        }
        return res.status(200).json(teacher);
    } catch (error) {
        return sendDatabaseError(res, error);
    }
});

router.post('/', async (req, res) => {
    const validationError = validateTeacherBody(req.body);
    if (validationError) {
        return res.status(400).json({ message: validationError });
    }

    try {
        const teacher = new Teacher({
            id: await nextTeacherId(),
            name: req.body.name.trim(),
            email: req.body.email.trim(),
            subject: req.body.subject.trim(),
            department: req.body.department.trim()
        });
        const savedTeacher = await teacher.save();
        return res.status(201).json(savedTeacher);
    } catch (error) {
        return sendDatabaseError(res, error);
    }
});

router.put('/:id', async (req, res) => {
    const id = parseTeacherId(req.params.id);
    if (id === null) {
        return res.status(400).json({ message: 'Invalid teacher ID' });
    }

    const validationError = validateTeacherBody(req.body);
    if (validationError) {
        return res.status(400).json({ message: validationError });
    }

    try {
        const teacher = await Teacher.findOneAndUpdate(
            { id },
            {
                name: req.body.name.trim(),
                email: req.body.email.trim(),
                subject: req.body.subject.trim(),
                department: req.body.department.trim()
            },
            { new: true, runValidators: true }
        );

        if (!teacher) {
            return res.status(404).json({ message: 'Teacher not found' });
        }
        return res.status(200).json(teacher);
    } catch (error) {
        return sendDatabaseError(res, error);
    }
});

router.delete('/:id', async (req, res) => {
    const id = parseTeacherId(req.params.id);
    if (id === null) {
        return res.status(400).json({ message: 'Invalid teacher ID' });
    }

    try {
        const teacher = await Teacher.findOneAndDelete({ id });
        if (!teacher) {
            return res.status(404).json({ message: 'Teacher not found' });
        }
        return res.status(200).json({ message: 'Teacher deleted successfully' });
    } catch (error) {
        return sendDatabaseError(res, error);
    }
});

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function validateTeacherBody(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return 'Send a teacher object in the request body';
    }

    const requiredTextFields = ['name', 'email', 'subject', 'department'];
    const missingFields = requiredTextFields.filter((field) => {
        return typeof body[field] !== 'string' || !body[field].trim();
    });

    if (missingFields.length > 0) {
        return `These fields must contain text: ${missingFields.join(', ')}`;
    }
    return null;
}

function parseTeacherId(value) {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function nextTeacherId() {
    const lastTeacher = await Teacher.findOne().sort({ id: -1 }).select({ id: 1 }).lean();
    return lastTeacher ? lastTeacher.id + 1 : 1;
}

function sendDatabaseError(res, error) {
    if (error.name === 'ValidationError') {
        return res.status(400).json({ message: error.message });
    }

    if (error.code === 11000) {
        const field = Object.keys(error.keyPattern || {})[0];
        const message = field === 'email'
            ? 'A teacher with this email already exists'
            : 'A teacher with this ID already exists';
        return res.status(409).json({ message });
    }

    console.error(`Teacher database request failed: ${error.message}`);
    return res.status(500).json({ message: 'Unable to complete teacher request' });
}

module.exports = router;
