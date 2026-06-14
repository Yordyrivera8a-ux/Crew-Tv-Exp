import { Router, type IRouter } from "express";
import healthRouter from "./health";
import productsRouter from "./products";
import cartsRouter from "./carts";
import ordersRouter from "./orders";
import paymentsRouter from "./payments";
import shopifyRouter from "./shopify";
import adminRouter from "./admin";
import uploadRouter from "./upload";
import eventsRouter from "./events";
import storageRouter from "./storage";

const router: IRouter = Router();

router.use(healthRouter);
router.use(shopifyRouter);
router.use(productsRouter);
router.use(cartsRouter);
router.use(ordersRouter);
router.use(paymentsRouter);
router.use(adminRouter);
router.use(uploadRouter);
router.use(eventsRouter);
router.use(storageRouter);

export default router;
