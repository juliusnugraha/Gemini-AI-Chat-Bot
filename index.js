// Import 'dotenv/config' to load environment variables from a .env file
// into `process.env` as soon as the module is imported.
import 'dotenv/config';
// Import the express library, a minimal and flexible Node.js web application framework.
import express from 'express';
// Import the cors middleware to enable Cross-Origin Resource Sharing.
import cors from 'cors';
// Import the path module, which provides utilities for working with file and directory paths.
import path from 'path';
// Import fileURLToPath to convert file URLs to path strings, necessary for ES modules.
import { fileURLToPath } from 'url';
// Import the GoogleGenAI class from the Google Generative AI SDK.
import { GoogleGenAI } from '@google/genai';

// In ES modules, __filename and __dirname are not available by default.
// This creates a __filename equivalent.
const __filename = fileURLToPath(import.meta.url);
// This creates a __dirname equivalent.
const __dirname = path.dirname(__filename);

// Initialize an Express application.
const app = express();
// Create a new instance of the GoogleGenAI client, configured with the API key
// from the environment variables.
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Define the specific Gemini model to be used for generation.
const GEMINI_MODEL = "gemini-2.5-flash";
// Define the port the server will listen on.
const PORT = 3000;

// Use the cors middleware to allow requests from other origins.
app.use(cors());
// Use the express.json() middleware to parse incoming requests with JSON payloads.
app.use(express.json());
// Serve static files (like HTML, CSS, and client-side JS) from the 'public' directory.
app.use(express.static(path.join(__dirname, 'public')));

// Start the Express server and have it listen for connections on the specified port.
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

// Define a POST route at '/api/chat' to handle chat requests.
app.post('/api/chat', async (req, res) => {
    try {
        // Extract the 'messages' array from the request body.
        const { messages } = req.body;
        // Basic validation to ensure 'messages' is an array.
        if(!Array.isArray(messages)) throw new Error("Messages must be an array");
        // Transform the incoming messages array into the format required by the Gemini API.
        // Each message is converted into an object with 'role' and 'parts'.
        const contents = messages.map(msg => ({
            role: msg.role,
            parts: [{text: msg.content}]
        }));

        // NOTE: The following line has an issue. `genAI.models.generateContent` is not a valid function
        // in the @google/genai SDK. It should be `genAI.getGenerativeModel({ model: GEMINI_MODEL })`
        // followed by a call to `.generateContent()` on the returned model object.
        // This code will likely throw an error.

        // This attempts to generate content using the Gemini model.
        const resp = await genAI.models.generateContent({
            model: GEMINI_MODEL,
            contents
        });
        // Send the extracted text from the response back to the client as JSON.
        res.json({ result: extractText(resp)});
    } catch (err) {
        // If any error occurs in the try block, send a 500 Internal Server Error
        // response with the error message.
        res.status(500).json({ error: err.message });
    }
});

// This is a helper function to safely extract the generated text from the Gemini API response object.
function extractText(resp) {
    try {
        // It attempts to access the text from various possible locations in the response object
        // using optional chaining (?.) to prevent errors if a property is null or undefined.
        // This makes the extraction robust against slight variations in the response structure.
        const text =
            resp?.response?.candidates?.[0]?.content?.parts?.[0]?.text ??
            resp?.candidates?.[0]?.content?.parts?.[0]?.text ??
            resp?.response?.candidates?.[0]?.content?.text;

        // If text is successfully extracted, return it.
        // Otherwise, stringify the entire response object for debugging purposes and return that.
        return text ?? JSON.stringify(resp, null, 2);
    } catch (err) {
        // If any other error occurs during the extraction process, log it to the console
        // and return the stringified response for debugging.
        console.log("Error extracting text:", err);
        return JSON.stringify(resp, null, 2);
    }
}