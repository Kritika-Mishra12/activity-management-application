import "dotenv/config";
import { connectDb } from "./src/config/db.js";
import app from "./app.js";
import { attachSocket } from "./src/socket/io.js";
import { parseClientOrigins } from "./src/config/clientOrigins.js";

await connectDb();

const origins = parseClientOrigins();
const port = Number(process.env.PORT) || 5000;

const server = app.listen(port, () => {
  console.log(`API + WebSocket listening on http://localhost:${port}`);
});

attachSocket(server, origins.length === 1 ? origins[0] : origins);
