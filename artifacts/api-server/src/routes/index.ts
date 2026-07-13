import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import distributorsRouter from "./distributors";
import invoicesRouter from "./invoices";
import paymentsRouter from "./payments";
import productsRouter from "./products";
import branchesRouter from "./branches";
import notificationsRouter from "./notifications";
import dashboardRouter from "./dashboard";
import reportsRouter from "./reports";
import settingsRouter from "./settings";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(distributorsRouter);
router.use(invoicesRouter);
router.use(paymentsRouter);
router.use(productsRouter);
router.use(branchesRouter);
router.use(notificationsRouter);
router.use(dashboardRouter);
router.use(reportsRouter);
router.use(settingsRouter);

export default router;
