import { GoogleGenAI } from '@google/genai'

const apiKey = process.env.GEMINI_API_KEY
if (!apiKey) throw new Error('GEMINI_API_KEY is not set')

const genai = new GoogleGenAI({ apiKey })

export async function generateJson(systemPrompt: string, userMessage: string): Promise<string> {
  const response = await genai.models.generateContent({
    model: 'gemini-2.5-flash-lite',
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: 'application/json',
      temperature: 0.2, // low temperature for consistent structured output
    },
    contents: userMessage,
  })

  const text = response.text
  if (!text) throw new Error('Empty response from Gemini')
  return text
}
