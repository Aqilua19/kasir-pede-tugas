import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { GoogleGenAI } from "@google/genai";

const app = express();
const PORT = 3000;

// Gemini setup
const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

async function startServer() {
  app.use(express.json());

  // API Routes
  app.post("/api/chat", async (req, res) => {
    const { prompt, history } = req.body;
    try {
      if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is not set");
      }
      
      const chat = ai.chats.create({ 
        model: "gemini-3-flash-preview",
        config: {
          systemInstruction: "Anda adalah Customer Service untuk 'Boulangerie Heritage', sebuah outlet roti bakar yang populer. Tugas Anda adalah membantu pelanggan dan staf dengan pertanyaan seputar menu, stok, operasional, dan bantuan teknis aplikasi POS. Bahasa yang digunakan adalah Bahasa Indonesia yang ramah, sopan, dan profesional. Anda diperbolehkan menggunakan format Markdown. Jika ditanya tentang menu, 'Boulangerie Heritage' memiliki varian seperti Roti Bakar Cokelat, Keju, Kacang, Strawberry, dan Blueberry dengan harga rata-rata Rp 15.000 - Rp 25.000."
        },
        history: history.map((msg: any) => ({
          role: msg.role === 'model' ? 'model' : 'user',
          parts: [{ text: msg.parts[0].text }]
        }))
      });

      const response = await chat.sendMessage({ message: prompt });
      res.json({ text: response.text });
    } catch (err) {
      console.error("[API] Chat error:", err);
      res.status(500).json({ error: "Failed to get AI response" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    console.log("[DEV] Initializing Vite middleware with vite-node...");
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        hmr: false 
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
