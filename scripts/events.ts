// Writes events.json from deployment.json and abis/. Run: npm run events
import { writeFileSync } from "node:fs";
import { buildEvents } from "./build-events.ts";

writeFileSync(new URL("../events.json", import.meta.url), buildEvents());
