import { GoogleGenAI, Modality, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- Thinking Model for Logic Puzzles ---
export const generatePuzzle = async (): Promise<any> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: `5-6 yaşındaki çocuklar için şifre çözme oyunu hazırla. 
      Kurallar:
      1. 3 farklı emoji seç (Örn: 🍎, 🍌, 🍇).
      2. Her emojiye 1 ile 9 arasında rastgele bir sayı ata.
      3. 'clues' (ipuçları) dizisinde 3 adet ipucu oluştur. Her ipucu, bu emojilerden oluşan 2'li veya 3'lü rastgele bir sıralama (sequence) ve bu sıralamanın sayısal karşılığı (answer) olmalı.
         Örnek İpucu: Eğer 🍎=3 ve 🍌=5 ise, sequence=["🍎", "🍌"] ve answer="35" olmalı.
      4. 'target' kısmında, bu emojilerden rastgele yeni bir sıralama oluştur.
      5. 'answer' target sıralamasının sayısal karşılığı olsun.
      
      Yalnızca geçerli JSON döndür.`,
      config: {
        thinkingConfig: { thinkingBudget: 32768 },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            clues: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sequence: { 
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "Emojilerden oluşan sıralama"
                  },
                  answer: { type: Type.STRING, description: "Sıralamanın sayısal karşılığı" }
                }
              }
            },
            target: {
              type: Type.OBJECT,
              properties: {
                sequence: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Sorulan emoji sıralaması"
                },
                answer: { type: Type.STRING, description: "Sıralamanın sayısal karşılığı" }
              }
            }
          }
        }
      }
    });
    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Puzzle Gen Error:", error);
    // Fallback puzzle
    return {
      clues: [
        { sequence: ["🍎", "🍌"], answer: "35" },
        { sequence: ["🍌", "⭐️"], answer: "52" },
        { sequence: ["⭐️", "🍎"], answer: "23" },
      ],
      target: { 
        sequence: ["🍌", "🍎", "⭐️"],
        answer: "532" 
      }
    };
  }
};

// --- Story Generation ---
export const generateStory = async (characters: string[]): Promise<string> => {
  try {
    const charList = characters.join(", ");
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: `5-6 yaşındaki çocuklar için Türkçe, kısa (maksimum 4-5 cümle), çok eğlenceli ve öğretici bir hikaye yaz. 
      Hikayede sırasıyla şu karakterler yer almalı: ${charList}. 
      Hikaye çocukların anlayabileceği basit bir dille yazılmalı.`,
      config: {
        thinkingConfig: { thinkingBudget: 32768 },
      }
    });
    return response.text || "Bir varmış bir yokmuş...";
  } catch (error) {
    console.error("Story Gen Error:", error);
    return "Üzgünüm, şu an hikaye oluşturamıyorum.";
  }
};


// --- Image Generation (Nano Banana) ---
export const generateImage = async (prompt: string, isLineArt: boolean = false): Promise<string | null> => {
  try {
    // Translating context to Turkish logic but keeping prompt understandable for model
    const finalPrompt = isLineArt 
      ? `5 yaşındaki bir çocuk için boyama kitabı sayfası. Basit, kalın siyah çizgiler, beyaz arka plan. Konu: ${prompt}`
      : `5 yaşındaki bir çocuk için sevimli, 3D render, Pixar tarzı çizgi film karakteri. Yumuşak ışıklandırma, pastel renkler, beyaz arka plan. Konu: ${prompt}`;

    const model = "gemini-2.5-flash-image"; // Fast generation

    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [{ text: finalPrompt }],
      },
      config: {
        // Nano banana models do not support responseMimeType or schema
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Image Gen Error:", error);
    return null;
  }
};

// --- TTS (Speech) ---
// Helper to decode base64
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// Helper to decode audio data
export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// Returns raw audio buffer for custom playback control
export const getTTSAudio = async (text: string): Promise<AudioBuffer | null> => {
   try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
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
    if (!base64Audio) return null;

    const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
    return await decodeAudioData(
      decode(base64Audio),
      outputAudioContext,
      24000,
      1,
    );
  } catch (error) {
    console.error("TTS Error:", error);
    return null;
  }
}

// Fire-and-forget speech (legacy support for existing components)
export const speakText = async (text: string): Promise<void> => {
  try {
    const audioBuffer = await getTTSAudio(text);
    if (!audioBuffer) return;

    const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
    
    if (outputAudioContext.state === 'suspended') {
      await outputAudioContext.resume();
    }

    const source = outputAudioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(outputAudioContext.destination);
    source.start();

  } catch (error) {
    console.error("TTS Error:", error);
  }
};