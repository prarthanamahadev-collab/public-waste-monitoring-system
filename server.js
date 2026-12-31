const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// Ensure uploads directory exists
if (!fs.existsSync('./uploads')) {
    fs.mkdirSync('./uploads');
}

// Configure Multer for photo uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// In-memory store (Replace with PostgreSQL/MongoDB for production)
let complaints = [];

// 1. Submit a new garbage complaint (Citizen)
app.post('/api/complaints', upload.single('photo'), (req, res) => {
    const { latitude, longitude, wasteType, description, address } = req.body;

    if (!latitude || !longitude || !req.file) {
        return res.status(400).json({ error: 'Photo and GPS coordinates are required.' });
    }

    const ticketId = 'WM-' + Math.floor(100000 + Math.random() * 900000);
    const newComplaint = {
        ticketId,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        address: address || 'Pinned GPS Location',
        wasteType: wasteType || 'Mixed Municipal Waste',
        description: description || '',
        photoUrl: `/uploads/${req.file.filename}`,
        status: 'Pending',
        assignedTeam: 'Unassigned',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    complaints.unshift(newComplaint);
    res.status(201).json({ message: 'Complaint registered successfully', complaint: newComplaint });
});

// 2. Get all complaints (Municipal Dashboard)
app.get('/api/complaints', (req, res) => {
    res.json(complaints);
});

// 3. Track specific complaint by Ticket ID (Citizen)
app.get('/api/complaints/:ticketId', (req, res) => {
    const complaint = complaints.find(c => c.ticketId === req.params.ticketId.toUpperCase());
    if (!complaint) {
        return res.status(404).json({ error: 'Ticket ID not found.' });
    }
    res.json(complaint);
});

// 4. Update complaint status / Assign crew (Municipal Authority)
app.patch('/api/complaints/:ticketId', (req, res) => {
    const complaint = complaints.find(c => c.ticketId === req.params.ticketId.toUpperCase());
    if (!complaint) {
        return res.status(404).json({ error: 'Ticket ID not found.' });
    }

    const { status, assignedTeam } = req.body;
    if (status) complaint.status = status;
    if (assignedTeam) complaint.assignedTeam = assignedTeam;
    complaint.updatedAt = new Date().toISOString();

    res.json({ message: 'Status updated', complaint });
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});

