export const getGeminiResponse = async (prompt: string, history: any[] = []) => {
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, history })
    });
    
    if (!response.ok) throw new Error("Failed to fetch AI response");
    
    const data = await response.json();
    return data.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Maaf, terjadi kesalahan saat menghubungi layanan pelanggan AI. Silakan coba lagi nanti.";
  }
};
