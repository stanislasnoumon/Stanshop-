import { GoogleGenAI, Modality } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

export const generateMusic = async (prompt: string, audioData?: string, mimeType?: string) => {
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set");
  }

  const ai = new GoogleGenAI({ apiKey });
  
  const parts: any[] = [{ text: prompt }];
  
  if (audioData && mimeType) {
    parts.push({
      inlineData: {
        data: audioData,
        mimeType: mimeType
      }
    });
  }

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts", // Using TTS model as it's optimized for audio output
    contents: [{ parts }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  return base64Audio;
};

export const processAudio = async (instruction: string, audioData: string, mimeType: string) => {
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set");
  }

  const ai = new GoogleGenAI({ apiKey });
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-native-audio-preview-12-2025",
    contents: [
      {
        parts: [
          { text: instruction },
          {
            inlineData: {
              data: audioData,
              mimeType: mimeType
            }
          }
        ]
      }
    ],
    config: {
      responseModalities: [Modality.AUDIO]
    }
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  return base64Audio;
};
