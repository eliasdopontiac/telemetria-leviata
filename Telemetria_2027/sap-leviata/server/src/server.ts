import path from 'node:path';
import dotenv from 'dotenv';
import app from './app.js';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const port = Number(process.env.API_PORT || 3001);
app.listen(port, () => {
  console.log(`Portal Leviatã API ouvindo em http://localhost:${port}`);
});
