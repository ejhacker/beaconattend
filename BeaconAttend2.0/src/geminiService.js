/**
 * geminiService.js
 * 
 * Production Gemini API integration.
 * Set VITE_GEMINI_API_KEY (or GEMINI_API_KEY) in your .env file.
 * 
 * Usage: import { parseTimetableImage } from './geminiService';
 *        const classes = await parseTimetableImage(base64DataURL);
 */

const API_KEY = process.env.GEMINI_API_KEY || import.meta.env.VITE_GEMINI_API_KEY;
const MODEL  = 'gemini-1.5-flash';
const URL    = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

export async function parseTimetableImage(base64DataURL) {
  if (!API_KEY) {
    console.warn('No Gemini API key found. Using mock data.');
    return mockData();
  }

  // Strip the data-URL prefix to get raw base64
  const base64 = base64DataURL.includes(',') ? base64DataURL.split(',')[1] : base64DataURL;
  const mimeType = base64DataURL.includes('png') ? 'image/png' : 'image/jpeg';

  const body = {
    contents: [{
      parts: [
        {
          inlineData: { mimeType, data: base64 }
        },
        {
          text: `You are a timetable parser. Extract ALL class sessions from this timetable image.
Return ONLY valid JSON — an array of objects, no markdown, no extra text.
Each object must have exactly these keys:
  "subject"   : string  (class / course name)
  "timeStart" : string  (HH:MM in 24-hour format)
  "timeEnd"   : string  (HH:MM in 24-hour format)
  "room"      : string  (room / hall code)

Example output:
[{"subject":"Machine Learning","timeStart":"09:00","timeEnd":"10:30","room":"LH-204"}]`
        }
      ]
    }]
  };

  const res = await fetch(URL, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`Gemini API ${res.status}`);

  const json = await res.json();
  const raw  = json.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
  // Strip possible ```json … ``` wrapper
  const cleaned = raw.replace(/```json\s*/gi,'').replace(/```\s*/g,'').trim();
  return JSON.parse(cleaned);
}

// Fallback mock when no API key is configured
function mockData() {
  return [
    { subject:'Machine Learning',  timeStart:'09:00', timeEnd:'10:30', room:'LH-204' },
    { subject:'Data Structures',   timeStart:'11:00', timeEnd:'12:30', room:'LH-101' },
    { subject:'AI Fundamentals',   timeStart:'14:00', timeEnd:'15:30', room:'LH-204' },
    { subject:'Database Systems',  timeStart:'16:00', timeEnd:'17:00', room:'LH-302' },
  ];
}
