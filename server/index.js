// Local server: serves the API and, after `npm run build`, the React app.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createApp } from './app.js';

const app = createApp();
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../client/dist');
app.use(express.static(dist));
app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));

const port = Number(process.env.PORT) || 5000;
app.listen(port, () => console.log(`The Fit Journal API on http://localhost:${port}`));
