import { buildApp } from "./app.js";

const app = buildApp();

const port = Number.parseInt(process.env.PORT ?? "3000", 10);

await app.listen({ port, host: "0.0.0.0" });
