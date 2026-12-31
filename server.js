import express from 'express';
import { fileURLToPath } from 'url';

const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.use(express.static(fileURLToPath(new URL('./src', import.meta.url))));
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Calendrier perpétuel: http://localhost:${PORT}`);
});
