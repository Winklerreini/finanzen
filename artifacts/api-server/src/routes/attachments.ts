import { Router } from "express";
import { db, attachmentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  ListAttachmentsParams,
  ListAttachmentsResponse,
  CreateAttachmentParams,
  CreateAttachmentBody,
  DeleteAttachmentParams,
} from "@workspace/api-zod";

const router = Router();

function serializeAttachment(a: { createdAt: Date; [key: string]: unknown }) {
  return { ...a, createdAt: (a.createdAt as Date).toISOString() };
}

router.get("/transactions/:transactionId/attachments", async (req, res): Promise<void> => {
  const parsed = ListAttachmentsParams.safeParse({ transactionId: Number(req.params.transactionId) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  try {
    const rows = await db.select().from(attachmentsTable).where(eq(attachmentsTable.transactionId, parsed.data.transactionId));
    res.json(ListAttachmentsResponse.parse(rows.map(serializeAttachment)));
  } catch (err) {
    req.log.error({ err }, "Failed to list attachments");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/transactions/:transactionId/attachments", async (req, res): Promise<void> => {
  const paramsParsed = CreateAttachmentParams.safeParse({ transactionId: Number(req.params.transactionId) });
  const bodyParsed = CreateAttachmentBody.safeParse(req.body);
  if (!paramsParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  try {
    const [attachment] = await db
      .insert(attachmentsTable)
      .values({
        transactionId: paramsParsed.data.transactionId,
        objectPath: bodyParsed.data.objectPath,
        fileName: bodyParsed.data.fileName,
        contentType: bodyParsed.data.contentType,
      })
      .returning();
    res.status(201).json(serializeAttachment(attachment));
  } catch (err) {
    req.log.error({ err }, "Failed to create attachment");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/attachments/:id", async (req, res): Promise<void> => {
  const parsed = DeleteAttachmentParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  try {
    await db.delete(attachmentsTable).where(eq(attachmentsTable.id, parsed.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete attachment");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
