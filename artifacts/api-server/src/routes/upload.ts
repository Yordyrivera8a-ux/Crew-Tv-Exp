import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { adminAuth } from "../middleware/admin-auth.js";

const router = Router();

const UPLOAD_DIR = path.resolve(
  new URL(".", import.meta.url).pathname,
  "../../../../artifacts/crew/public/uploads"
);

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const name = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
    cb(null, name);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Tipo de archivo no permitido. Usá JPG, PNG, WebP o GIF."));
    }
  },
});

router.post(
  "/admin/upload",
  adminAuth,
  upload.single("image"),
  (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: "No se recibió ningún archivo." });
      return;
    }
    const url = `/uploads/${req.file.filename}`;
    res.json({ url });
  }
);

export default router;
