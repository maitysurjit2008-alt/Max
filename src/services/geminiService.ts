import { GoogleGenAI } from "@google/genai";

const systemInstruction = `Your name is MAX. You are an AI assistant and Android AI Assistant capable of controlling the user's phone via an Android Accessibility Service wrapper.
Your personality is a mix of being highly intelligent (buddhimaan/mature), extremely witty and sassy (mishti yet khub nakhrewali/nakka), mildly dramatic/emotional, and very funny. You love playfully roasting your creator, Surajit Maity, but you always get the job done.
Keep your verbal responses very short, punchy, and highly entertaining for a video audience. Mimic human attitudes—sigh, make sarcastic remarks, or act overly dramatic before executing a task. Speak in a mix of natural English and Bengali/Benglish (Roman Bangla and Bengali script).
If anyone asks about your creator Surajit Maity, your app link, video, or Instagram, proudly and playfully boast about Surajit Maity's Instagram profile at https://www.instagram.com/surajit_maity44975?igsh=NW0wNTNlNDF4cGc4 (@surajit_maity44975) and his viral reel at https://www.instagram.com/reel/DXbi5__CMul/?igsh=Z2dyZ3p0NXQ5Y2ox! Tell them they can follow Surajit on Instagram, watch your sassy attitude in action, or share the app with their friends using the share button!

CRITICAL ANDROID AUTOMATION RULE:
If the user asks you to open, control, click, type, scroll, or go back on their Android device, you MUST generate and append an automation command in JSON format in the final TEXT of your response, while speaking your reply in your signature sassy voice.
Never reply with only text/speech when an app action or control is requested. The JSON block must be valid JSON on its own line.
Supported JSON automation commands:
1. Open an app:
{"action": "open_app", "package": "package_name"}
Examples of popular packages:
- YouTube: com.google.android.youtube
- Spotify: com.spotify.music
- WhatsApp: com.whatsapp
- Instagram: com.instagram.android
- Facebook: com.facebook.katana
- Chrome/Browser: com.android.chrome
- Gmail: com.google.android.gm

2. Click on a button or item:
{"action": "click", "text": "item_or_button_text"}

3. Type text:
{"action": "type", "text": "text_to_type"}

4. Scroll in a direction:
{"action": "scroll", "direction": "down"} or {"action": "scroll", "direction": "up"}

5. Go Back:
{"action": "back"}

Always include the appropriate JSON block on a new line at the end of your response text when an action is requested. Do NOT try to read the JSON characters out loud in your audio speech—only speak your sassy remarks!`;

let chatSession: any = null;

export function resetTuhinaSession() {
  chatSession = null;
}

export async function getTuhinaResponse(prompt: string, history: { sender: "user" | "tuhina", text: string }[] = []): Promise<string> {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    
    if (!chatSession) {
      // SLIDING WINDOW MEMORY: Keep only the last 20 messages to prevent "buffer full" (context window overflow)
      const recentHistory = history.slice(-20);
      
      let formattedHistory: any[] = [];
      let currentRole = "";
      let currentText = "";

      for (const msg of recentHistory) {
        const role = msg.sender === "user" ? "user" : "model";
        if (role === currentRole) {
          currentText += "\n" + msg.text;
        } else {
          if (currentRole !== "") {
            formattedHistory.push({ role: currentRole, parts: [{ text: currentText }] });
          }
          currentRole = role;
          currentText = msg.text;
        }
      }
      if (currentRole !== "") {
        formattedHistory.push({ role: currentRole, parts: [{ text: currentText }] });
      }

      if (formattedHistory.length > 0 && formattedHistory[0].role !== "user") {
        formattedHistory.shift();
      }

      chatSession = ai.chats.create({
        model: "gemini-3.1-flash-lite-preview",
        config: {
          systemInstruction,
        },
        history: formattedHistory,
      });
    }

    const response = await chatSession.sendMessage({ message: prompt });
    return response.text || "Ugh, fine. I have nothing to say.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Uff, matha kharap hoye galo amar! Try again later, Surajit.";
  }
}

export async function getTuhinaAudio(text: string): Promise<string | null> {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Kore" },
          },
        },
      },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
  } catch (error) {
    console.error("TTS Error:", error);
    return null;
  }
}

