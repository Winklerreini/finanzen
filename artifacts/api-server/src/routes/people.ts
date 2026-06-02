import { Router } from "express";
import { db, peopleTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  ListPeopleResponse,
  CreatePersonBody,
  GetPersonParams,
  GetPersonResponse,
  DeletePersonParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/people", async (req, res): Promise<void> => {
  try {
    const rows = await db.select().from(peopleTable).orderBy(peopleTable.name);
    res.json(ListPeopleResponse.parse(rows.map((r) => ({ ...r, createdAt: (r.createdAt as Date).toISOString() }))));
  } catch (err) {
    req.log.error({ err }, "Failed to list people");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/people", async (req, res): Promise<void> => {
  const parsed = CreatePersonBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  try {
    const [person] = await db.insert(peopleTable).values({ name: parsed.data.name }).returning();
    res.status(201).json(GetPersonResponse.parse({ ...person, createdAt: (person.createdAt as Date).toISOString() }));
  } catch (err) {
    req.log.error({ err }, "Failed to create person");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/people/:id", async (req, res): Promise<void> => {
  const parsed = GetPersonParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  try {
    const rows = await db.select().from(peopleTable).where(eq(peopleTable.id, parsed.data.id));
    if (rows.length === 0) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    const person = rows[0];
    res.json(GetPersonResponse.parse({ ...person, createdAt: (person.createdAt as Date).toISOString() }));
  } catch (err) {
    req.log.error({ err }, "Failed to get person");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/people/:id", async (req, res): Promise<void> => {
  const parsed = DeletePersonParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  try {
    await db.delete(peopleTable).where(eq(peopleTable.id, parsed.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete person");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
