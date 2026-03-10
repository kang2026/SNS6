import express from "express";
import { createServer as createViteServer } from "vite";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Increase payload limit for base64 image uploads
  app.use(express.json({ limit: '50mb' }));

  // Ensure public/uploads directory exists
  const uploadsDir = path.resolve(process.cwd(), "public/uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  app.post("/api/save", (req, res) => {
    try {
      const data = req.body;
      
      // Helper to process base64 images
      const processImage = (imgSrc: string) => {
        if (imgSrc && imgSrc.startsWith('data:image')) {
          const matches = imgSrc.match(/^data:image\/([a-zA-Z0-9]+);base64,(.+)$/);
          if (matches && matches.length === 3) {
            const ext = matches[1] === 'jpeg' ? 'jpg' : matches[1];
            const buffer = Buffer.from(matches[2], 'base64');
            const filename = crypto.randomBytes(8).toString('hex') + '.' + ext;
            fs.writeFileSync(path.join(uploadsDir, filename), buffer);
            return '/uploads/' + filename;
          }
        }
        return imgSrc;
      };

      if (data.profile && data.profile.imageSrc) {
        data.profile.imageSrc = processImage(data.profile.imageSrc);
      }
      
      if (data.news && Array.isArray(data.news)) {
        data.news = data.news.map((item: any) => {
          if (item.imageSrc) {
            item.imageSrc = processImage(item.imageSrc);
          }
          return item;
        });
      }

      const dataPath = path.resolve(process.cwd(), "src/data.json");
      fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
      res.json({ success: true, data });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, error: String(error) });
    }
  });

  app.get("/api/data", (req, res) => {
    try {
      const dataPath = path.resolve(process.cwd(), "src/data.json");
      if (fs.existsSync(dataPath)) {
        const data = fs.readFileSync(dataPath, "utf-8");
        res.json(JSON.parse(data));
      } else {
        res.status(404).json({ error: "Not found" });
      }
    } catch (error) {
      res.status(500).json({ error: String(error) });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
