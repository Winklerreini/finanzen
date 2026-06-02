import { Router } from "express";
import { db, notesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  ListNotesResponse,
  CreateNoteBody,
  GetNoteParams,
  GetNoteResponse,
  UpdateNoteParams,
  UpdateNoteBody,
  UpdateNoteResponse,
  DeleteNoteParams,
} from "@workspace/api-zod";

const router = Router();

function serializeNote(n: { createdAt: Date; updatedAt: Date; [key: string]: unknown }) {
  return {
    ...n,
    createdAt: (n.createdAt as Date).toISOString(),
    updatedAt: (n.updatedAt as Date).toISOString(),
  };
}

router.get("/notes", async (req, res): Promise<void> => {
  try {
    const rows = await db.select().from(notesTable).orderBy(desc(notesTable.updatedAt));
    res.json(ListNotesResponse.parse(rows.map(serializeNote)));
  } catch (err) {
    req.log.error({ err }, "Failed to list notes");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/notes", async (req, res): Promise<void> => {
  const parsed = CreateNoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  try {
    const [note] = await db
      .insert(notesTable)
      .values({ title: parsed.data.title, content: parsed.data.content ?? "" })
      .returning();
    res.status(201).json(GetNoteResponse.parse(serializeNote(note)));
  } catch (err) {
    req.log.error({ err }, "Failed to create note");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/notes/:id", async (req, res): Promise<void> => {
  const parsed = GetNoteParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  try {
    const rows = await db.select().from(notesTable).where(eq(notesTable.id, parsed.data.id));
    if (rows.length === 0) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(GetNoteResponse.parse(serializeNote(rows[0])));
  } catch (err) {
    req.log.error({ err }, "Failed to get note");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/notes/:id", async (req, res): Promise<void> => {
  const paramsParsed = UpdateNoteParams.safeParse({ id: Number(req.params.id) });
  const bodyParsed = UpdateNoteBody.safeParse(req.body);
  if (!paramsParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const id = paramsParsed.data.id;
  try {
    const updates: Partial<{ title: string; content: string }> = {};
    if (bodyParsed.data.title != null) updates.title = bodyParsed.data.title;
    if (bodyParsed.data.content != null) updates.content = bodyParsed.data.content;
    await db.update(notesTable).set(updates).where(eq(notesTable.id, id));
    const rows = await db.select().from(notesTable).where(eq(notesTable.id, id));
    if (rows.length === 0) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(UpdateNoteResponse.parse(serializeNote(rows[0])));
  } catch (err) {
    req.log.error({ err }, "Failed to update note");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/notes/:id", async (req, res): Promise<void> => {
  const parsed = DeleteNoteParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  try {
    await db.delete(notesTable).where(eq(notesTable.id, parsed.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete note");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
