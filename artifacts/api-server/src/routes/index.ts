import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import devicesRouter from "./devices";
import transactionsRouter from "./transactions";
import alertsRouter from "./alerts";
import loginLogsRouter from "./loginLogs";
import auditLogsRouter from "./auditLogs";
import dashboardRouter from "./dashboard";
import geoRouter from "./geo";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(devicesRouter);
router.use(transactionsRouter);
router.use(alertsRouter);
router.use(loginLogsRouter);
router.use(auditLogsRouter);
router.use(dashboardRouter);
router.use(geoRouter);

export default router;
