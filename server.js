import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import nodemailer from 'nodemailer';
import path from 'path';
import fs from 'fs';
import mysql from 'mysql2/promise';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

// Multer storage config
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname || '');
    const safeName = file.fieldname + '-' + Date.now() + ext;
    cb(null, safeName);
  }
});
const upload = multer({ storage });

// MySQL pool
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

async function ensureTables() {
  const createTableSQL = `
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      phone VARCHAR(20) NOT NULL,
      profile_pic VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;
  const conn = await pool.getConnection();
  try {
    await conn.query(createTableSQL);
  } finally {
    conn.release();
  }
}

const app = express();
const PORT = process.env.PORT || 5000;

// Static
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// Nodemailer (Gmail App Password or OAuth2; using App Password here)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Routes

// Health
app.get('/api', (req, res) => {
  res.json({ status: 'ok', message: 'Vehicle App API' });
});

// Create (Register)
app.post('/api/users', upload.single('profilePic'), async (req, res) => {
  try {
    const { name, email, phone } = req.body;
    if (!name || !email || !phone) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(400).json({ error: 'name, email, phone are required' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'profilePic file is required' });
    }

    const profilePath = '/uploads/' + path.basename(req.file.path);

    const [result] = await pool.query(
      'INSERT INTO users (name, email, phone, profile_pic) VALUES (?, ?, ?, ?)',
      [name, email, phone, profilePath]
    );

    // Send confirmation email
    const html = `
      <div style="font-family:Arial,sans-serif">
        <h2>Registration Successful</h2>
        <p>Hi ${name},</p>
        <p>Your registration on <strong>Vehicle Sales & Service</strong> was successful.</p>
        <ul>
          <li><strong>Email:</strong> ${email}</li>
          <li><strong>Phone:</strong> ${phone}</li>
        </ul>
        <p>Thank you for registering.</p>
      </div>
    `;

    let emailInfo = null;
    try {
      emailInfo = await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: 'Registration Successful — Vehicle Sales & Service',
        text: `Hi ${name}, your registration was successful. Email: ${email}, Phone: ${phone}.`,
        html
      });
    } catch (e) {
      // Continue even if email fails
      console.error('Email send failed:', e.message);
    }

    res.status(201).json({
      message: 'User registered successfully',
      id: result.insertId,
      emailSent: !!emailInfo
    });
  } catch (err) {
    console.error(err);
    if (req.file) fs.unlink(req.file.path, () => {});
    if (err && err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Email already exists' });
    }
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Read all
app.get('/api/users', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM users ORDER BY id DESC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Read one
app.get('/api/users/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Update
app.put('/api/users/:id', upload.single('profilePic'), async (req, res) => {
  const id = req.params.id;
  const { name, email, phone } = req.body;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT * FROM users WHERE id = ?', [id]);
    if (!rows.length) {
      if (req.file) fs.unlink(req.file.path, () => {});
      await conn.rollback();
      return res.status(404).json({ error: 'User not found' });
    }
    const current = rows[0];

    let newProfile = current.profile_pic;
    let oldFile = null;
    if (req.file) {
      newProfile = '/uploads/' + path.basename(req.file.path);
      // mark old file for deletion after commit
      if (current.profile_pic && current.profile_pic.startsWith('/uploads/')) {
        oldFile = path.join(__dirname, current.profile_pic);
      }
    }

    const updated = {
      name: name ?? current.name,
      email: email ?? current.email,
      phone: phone ?? current.phone,
      profile_pic: newProfile
    };

    await conn.query(
      'UPDATE users SET name=?, email=?, phone=?, profile_pic=? WHERE id=?',
      [updated.name, updated.email, updated.phone, updated.profile_pic, id]
    );
    await conn.commit();

    if (oldFile && fs.existsSync(oldFile)) {
      fs.unlink(oldFile, () => {});
    }

    res.json({ message: 'User updated successfully' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    if (req.file) fs.unlink(req.file.path, () => {});
    if (err && err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Email already exists' });
    }
    res.status(500).json({ error: 'Internal Server Error' });
  } finally {
    conn.release();
  }
});

// Delete
app.delete('/api/users/:id', async (req, res) => {
  const id = req.params.id;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT * FROM users WHERE id = ?', [id]);
    if (!rows.length) {
      await conn.rollback();
      return res.status(404).json({ error: 'User not found' });
    }
    const user = rows[0];
    await conn.query('DELETE FROM users WHERE id = ?', [id]);
    await conn.commit();

    // Delete file after commit
    if (user.profile_pic && user.profile_pic.startsWith('/uploads/')) {
      const filePath = path.join(__dirname, user.profile_pic);
      if (fs.existsSync(filePath)) fs.unlink(filePath, () => {});
    }

    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ error: 'Internal Server Error' });
  } finally {
    conn.release();
  }
});

// Serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

ensureTables().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Failed to initialize database tables:', err);
  process.exit(1);
});
