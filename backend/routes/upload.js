import { Router } from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { protect, requireRole } from '../middleware/auth.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) => (file.mimetype.startsWith('image/') ? cb(null, true) : cb(new Error('Only images allowed'))),
});

router.post('/', protect, requireRole('admin', 'staff'), upload.single('image'), async (req, res) => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    return res.status(500).json({ message: 'Image upload is not configured on the server (Cloudinary keys missing)' });
  }
  if (!req.file) return res.status(400).json({ message: 'No image received' });
  cloudinary.config({ cloud_name: CLOUDINARY_CLOUD_NAME, api_key: CLOUDINARY_API_KEY, api_secret: CLOUDINARY_API_SECRET });
  const result = await new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: `food-court/${req.user.collegeId}`, resource_type: 'image' }, (err, r) => (err ? reject(err) : resolve(r)))
      .end(req.file.buffer);
  });
  res.json({ url: result.secure_url });
});

export default router;
