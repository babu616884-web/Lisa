import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import cors from 'cors';

const JWT_SECRET = 'your-super-secret-key-mahamud';
const PORT = 3000;

// Simple JSON Database setup
const DB_PATH = path.join(process.cwd(), 'db.json');
if (!fs.existsSync(DB_PATH)) {
  fs.writeFileSync(DB_PATH, JSON.stringify({
    users: [
      {
        id: 'admin-id',
        email: 'admin@mahamud.com',
        password: bcrypt.hashSync('1234567890', 10),
        role: 'admin',
        status: 'active',
        createdAt: new Date().toISOString()
      }
    ],
    content: [],
    logs: []
  }, null, 2));
}

const getDB = () => JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
const saveDB = (db: any) => fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));

// Multer setup for universal uploader
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ storage });

async function startServer() {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

  // --- Auth Routes ---
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    const db = getDB();
    const user = db.users.find((u: any) => u.email === email);

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (user.status === 'blocked') {
      return res.status(403).json({ message: 'Your account is blocked' });
    }

    const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET);
    res.json({ token, user: { id: user.id, email: user.email, role: user.role, status: user.status } });
  });

  // Middleware to verify JWT
  const authenticate = (req: any, res: any, next: any) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'Unauthorized' });
    try {
      req.user = jwt.verify(token, JWT_SECRET);
      next();
    } catch {
      res.status(401).json({ message: 'Invalid token' });
    }
  };

  const isAdmin = (req: any, res: any, next: any) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    next();
  };

  // --- User Management ---
  app.get('/api/users', authenticate, isAdmin, (req, res) => {
    const db = getDB();
    res.json(db.users.filter((u: any) => u.role !== 'admin'));
  });

  app.post('/api/users', authenticate, isAdmin, (req, res) => {
    const { email, password } = req.body;
    const db = getDB();
    if (db.users.find((u: any) => u.email === email)) {
      return res.status(400).json({ message: 'User already exists' });
    }
    const newUser = {
      id: Math.random().toString(36).substr(2, 9),
      email,
      password: bcrypt.hashSync(password, 10),
      role: 'user',
      status: 'active',
      createdAt: new Date().toISOString()
    };
    db.users.push(newUser);
    db.logs.push({ action: `Added user ${email}`, timestamp: new Date().toISOString() });
    saveDB(db);
    res.status(201).json(newUser);
  });

  app.patch('/api/users/:id/status', authenticate, isAdmin, (req, res) => {
    const { status } = req.body;
    const db = getDB();
    const user = db.users.find((u: any) => u.id === req.params.id);
    if (user) {
      user.status = status;
      db.logs.push({ action: `${status === 'blocked' ? 'Blocked' : 'Unblocked'} user ${user.email}`, timestamp: new Date().toISOString() });
      saveDB(db);
      res.json(user);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  });

  // --- Content Management ---
  app.get('/api/content', authenticate, (req, res) => {
    const db = getDB();
    res.json(db.content);
  });

  app.post('/api/content', authenticate, isAdmin, upload.single('file'), (req, res) => {
    const { title, type, link, category } = req.body;
    const db = getDB();
    const newContent = {
      id: Math.random().toString(36).substr(2, 9),
      title,
      type, // 'file', 'link', 'text', 'code'
      category: category || 'General',
      url: req.file ? `/uploads/${req.file.filename}` : link,
      fileName: req.file?.originalname,
      createdAt: new Date().toISOString()
    };
    db.content.push(newContent);
    db.logs.push({ action: `Uploaded ${title}`, timestamp: new Date().toISOString() });
    saveDB(db);
    res.status(201).json(newContent);
  });

  app.get('/api/logs', authenticate, isAdmin, (req, res) => {
    const db = getDB();
    res.json(db.logs.slice(-50).reverse());
  });

  // --- Vite Middleware ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
