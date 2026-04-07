import express from 'express';
import multer from 'multer';
import path from 'path';
import { protect } from '../middleware/auth.js';
import fs from 'fs';

const router = express.Router();

// Ensure absolute path for uploads
const __dirname = path.resolve();
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // Use absolute path to avoid confusion
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
    fileFilter: (req, file, cb) => {
        const filetypes = /jpeg|jpg|png|gif|webp|pdf|doc|docx|txt|xls|xlsx|zip/;
        const mimetype = filetypes.test(file.mimetype);
        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());

        if (mimetype && extname) {
            return cb(null, true);
        }
        cb(new Error('File type not supported. Allowed: images, pdf, doc, docx, txt, xls, xlsx, zip'));
    }
});

// Middleware helper to handle multer errors
const uploadMiddleware = (req, res, next) => {
    upload.single('file')(req, res, (err) => {
        if (err instanceof multer.MulterError) {
            console.error('❌ Multer Error:', err);
            return res.status(400).json({ error: `Upload error: ${err.message}` });
        } else if (err) {
            console.error('❌ Unknown Upload Error:', err);
            return res.status(500).json({ error: err.message });
        }
        next();
    });
};

// POST /api/uploads - Upload a file
router.post('/', protect, uploadMiddleware, (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'Please upload a file' });
        }

        // Return the full URL of the uploaded image
        const protocol = req.protocol;
        const host = req.get('host');
        const baseUrl = `${protocol}://${host}`;
        const fileUrl = `${baseUrl}/uploads/${req.file.filename}`;

        console.log('✅ File uploaded successfully:', req.file.filename);

        res.json({
            message: 'File uploaded successfully',
            url: fileUrl,
            filename: req.file.filename,
            originalName: req.file.originalname,
            size: req.file.size,
            type: req.file.mimetype
        });
    } catch (err) {
        console.error('❌ Upload Route CRITICAL Error:', err);
        res.status(500).json({ error: 'Server failed to process the upload.' });
    }
});

export default router;
