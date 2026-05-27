import { Router, type IRouter } from "express";
import healthRouter from "./health";
import productsRouter from "./products";
import cartsRouter from "./carts";
import ordersRouter from "./orders";
import paymentsRouter from "./payments";
import shopifyRouter from "./shopify";

const router: IRouter = Router();

router.use(healthRouter);
router.use(shopifyRouter);
router.use(productsRouter);
router.use(cartsRouter);
router.use(ordersRouter);
router.use(paymentsRouter);

export default router;
