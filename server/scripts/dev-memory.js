// Lokální vývoj bez Atlasu: spustí dočasnou MongoDB v paměti (replica set kvůli transakcím),
// založí demo provozovnu se dvěma uživateli, spustí server a přes API založí demo místnosti
// se simulovanou gateway (scripts/dev-seed.js). Po ukončení data zmizí.
//   npm run dev:memory
import { MongoMemoryReplSet } from "mongodb-memory-server";
import bcrypt from "bcryptjs";
import { config } from "../src/config.js";
import { connectDb } from "../src/db.js";
import { createApp } from "../src/app.js";
import { venueDao, userDao } from "../src/dao/index.js";
import { seedDemo } from "./dev-seed.js";

// Jen pro lokální vývoj – stejné hodnoty jsou v server/README.md
const DEMO_PASSWORD = "demo-heslo-123";
const DEMO_USERS = [
  { email: "operator@demo.local", name: "Demo provozovatel", role: "operator" },
  { email: "gamemaster@demo.local", name: "Demo game master", role: "gameMaster" },
];

const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
await connectDb(replSet.getUri("escape-room-iot"));

const venue = await venueDao.create("Demo provozovna");
const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
for (const u of DEMO_USERS) await userDao.create({ ...u, venueId: venue._id, passwordHash });

createApp().listen(config.port, async () => {
  console.log(`Server (databáze v paměti) běží na http://localhost:${config.port}`);
  console.log(`Demo účty: ${DEMO_USERS.map((u) => u.email).join(", ")} – heslo v server/README.md`);
  try {
    await seedDemo(`http://localhost:${config.port}`, { email: DEMO_USERS[0].email, password: DEMO_PASSWORD });
    console.log("Demo data: „Demo místnost“ (simulovaná gateway online, 7 zařízení, 3 hádanky) a „Prázdná místnost“");
  } catch (e) {
    console.error("Demo data se nepodařilo založit:", e.message);
  }
});

const stop = async () => { await replSet.stop(); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
