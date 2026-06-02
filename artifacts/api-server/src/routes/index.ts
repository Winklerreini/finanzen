import { Router, type IRouter } from "express";
import healthRouter from "./health";
import ledgerRouter from "./ledger";
import accountsRouter from "./accounts";
import transactionsRouter from "./transactions";
import peopleRouter from "./people";
import debtsRouter from "./debts";
import claimsRouter from "./claims";
import notesRouter from "./notes";
import attachmentsRouter from "./attachments";
import storageRouter from "./storage";
import downloadRouter from "./download";
import dataRouter from "./data";

const router: IRouter = Router();

router.use(healthRouter);
router.use(ledgerRouter);
router.use(accountsRouter);
router.use(transactionsRouter);
router.use(peopleRouter);
router.use(debtsRouter);
router.use(claimsRouter);
router.use(notesRouter);
router.use(attachmentsRouter);
router.use(storageRouter);
router.use(downloadRouter);
router.use(dataRouter);

export default router;
