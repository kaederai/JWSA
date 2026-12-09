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
const teacherRoutes = require('./routes/teacherRoute');
const {
    clearAuthCookie,
    isAuthenticated,
    issueAuthCookie,
    requireAuth,
    verifyCredentials
} = require('./middleware/auth');

const app = express();
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/StudentDB';
const studentPage = path.join(__dirname, 'public', 'index.html');
const loginPage = path.join(__dirname, 'public', 'login.html');

app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));
app.use(express.urlencoded({ extended: false, limit: '8kb' }));

app.get('/login', (req, res, next) => {
    if (isAuthenticated(req)) return res.redirect('/');
    return res.sendFile(loginPage, (error) => {
        if (error) next(error);
    });
});

app.post('/login', (req, res) => {
    if (!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD) {
        console.error('Admin login is unavailable: set ADMIN_USERNAME and ADMIN_PASSWORD.');
        return res.status(503).send('Admin login is not configured. Set the admin credentials in the service environment.');
    }

    if (!verifyCredentials(req.body.username, req.body.password)) {
        return res.redirect(303, '/login?error=1');
    }

    issueAuthCookie(res);
    return res.redirect(303, '/');
});

app.post('/logout', (req, res) => {
    clearAuthCookie(res);
    return res.redirect(303, '/login');
});

app.use(requireAuth);

app.use('/api/students', studentRoutes);
app.use('/api/teachers', teacherRoutes);

app.get('/teachers', (req, res, next) => {
    res.sendFile(path.join(__dirname, 'public', 'teachers.html'), (error) => {
        if (error) next(error);
    });
});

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
        console.log(`JWSA Express is running at http://localhost:${port}`);
    });
}

if (require.main === module) {
    startServer().catch((error) => {
        console.error(`Unable to start JWSA Express: ${error.message}`);
        process.exitCode = 1;
    });
}

async function nextStudentId() {
    const lastStudent = await Student.findOne().sort({ id: -1 }).select({ id: 1 }).lean();
    return lastStudent ? lastStudent.id + 1 : 1;
}

module.exports = { app, connectToDatabase, startServer };
