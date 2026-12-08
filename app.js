try {
    require('dotenv').config();
} catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND' || !error.message.includes("'dotenv'")) {
        throw error;
    }
}

const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const Student = require('./models/Student');
const studentRoutes = require('./routes/studentRoute');

const app = express();
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/StudentDB';
const studentPage = path.join(__dirname, 'public', 'index.html');

app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));
app.use('/api/students', studentRoutes);

app.get('/', (req, res, next) => {
    res.sendFile(studentPage, (error) => {
        if (error) next(error);
    });
});

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error instanceof SyntaxError && 'body' in error) {
        return res.status(400).json({ message: 'Invalid JSON data' });
    }

    if (error.type === 'entity.too.large') {
        return res.status(413).json({ message: 'Request body must be 64 KB or smaller' });
    }

    console.error(`Unable to process request: ${error.message}`);
    return res.status(500).json({ message: 'Unable to process request' });
});

async function connectToDatabase() {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
    console.log(`Connected to MongoDB database "${mongoose.connection.name}"`);
}

async function seedStudent() {
    const studentData = {
        name: 'Jan Wilfred S. Agbuya',
        email: 'janwilfred@gmail.com',
        course: 'BSIT',
        yearLevel: 4
    };

    const existingStudent = await Student.findOne({ email: studentData.email });

    if (existingStudent) {
        console.log(`Student already exists: ${existingStudent.name}`);
        return existingStudent;
    }

    const newStudent = await Student.create({
        ...studentData,
        id: await nextStudentId()
    });
    console.log('Student successfully added');
    console.log(newStudent);
    return newStudent;
}

async function startServer() {
    await connectToDatabase();
    await seedStudent();

    const port = Number(process.env.PORT) || 3000;
    return app.listen(port, () => {
        console.log(`Student API is running at http://localhost:${port}`);
    });
}

if (require.main === module) {
    startServer().catch((error) => {
        console.error(`Unable to start Student API: ${error.message}`);
        process.exitCode = 1;
    });
}

async function nextStudentId() {
    const lastStudent = await Student.findOne().sort({ id: -1 }).select({ id: 1 }).lean();
    return lastStudent ? lastStudent.id + 1 : 1;
}

module.exports = { app, connectToDatabase, startServer };
