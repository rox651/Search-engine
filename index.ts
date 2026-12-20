import express, { type Request, type Response } from "express";
import searchRoutes from "./src/routes/searchRoutes.ts";

const app = express();
const port = 3000;

app.use(express.json());

app.get("/", (_req: Request, res: Response) => {
  res.json({ message: "Hello world from bun" });
});

app.use("/search", searchRoutes);

app.listen(port, () => {
  console.log(`Server running on localhost://:${port}`);
});
