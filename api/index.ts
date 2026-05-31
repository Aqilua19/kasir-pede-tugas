import express from "express";
import { GoogleGenAI } from "@google/genai";

const app = express();
app.use(express.json());

// Gemini setup
const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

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
      history: (history || []).map((msg: any) => ({
        role: msg.role === 'model' ? 'model' : 'user',
        parts: [{ text: msg.parts[0].text }]
      }))
    });

    const response = await chat.sendMessage({ message: prompt });
    res.json({ text: response.text });
  } catch (err: any) {
    console.error("[API] Chat error:", err);
    res.status(500).json({ error: "Failed to get AI response", details: err?.message });
  }
});

// For Vercel Serverless Function, export the express app
export default app;
