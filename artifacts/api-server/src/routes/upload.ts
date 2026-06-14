import { Router, type Request, type Response } from "express";
import multer from "multer";
import { adminAuth } from "../middleware/admin-auth.js";
import { ObjectStorageService } from "../lib/objectStorage.js";

const router = Router();
const objectStorageService = new ObjectStorageService();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/") || file.mimetype === "application/octet-stream") {
      cb(null, true);
    } else {
      cb(new Error("Solo se permiten archivos de imagen."));
    }
  },
});

router.post(
  "/admin/upload",
  adminAuth,
  upload.single("image"),
  async (req: Request, res: Response) => {
    if (!req.file) {
      res.status(400).json({ error: "No se recibió ningún archivo." });
      return;
    }
    try {
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);

      const uploadRes = await fetch(uploadURL, {
        method: "PUT",
        headers: { "Content-Type": req.file.mimetype },
        body: req.file.buffer,
      });

      if (!uploadRes.ok) {
        req.log.error({ status: uploadRes.status }, "GCS upload failed");
        res.status(500).json({ error: "Error al subir la imagen." });
        return;
      }

      const url = `/api/storage${objectPath}`;
      res.json({ url });
    } catch (err) {
      req.log.error({ err }, "Upload to object storage failed");
      res.status(500).json({ error: "Error al subir la imagen." });
    }
  }
);

export default router;
