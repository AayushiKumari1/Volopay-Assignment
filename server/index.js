import mongoose from "mongoose";
import { createApp } from "./app.js";

const { MONGO_URI, ADMIN_KEY, MCP_KEY, PORT = 5000 } = process.env;
if (!MONGO_URI || !ADMIN_KEY || !MCP_KEY) {
  console.error("Set MONGO_URI, ADMIN_KEY and MCP_KEY (see .env.example)");
  process.exit(1);
}
const baseUrl = process.env.BASE_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${PORT}`;

await mongoose.connect(MONGO_URI);
createApp({ adminKey: ADMIN_KEY, mcpKey: MCP_KEY, baseUrl })
  .listen(PORT, () => console.log(`ChangeLog running at ${baseUrl}`));
