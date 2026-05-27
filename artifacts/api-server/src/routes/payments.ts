import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, ordersTable } from "@workspace/db";
import {
  CreatePaymentPreferenceBody,
} from "@workspace/api-zod";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const MP_ACCESS_TOKEN = process.env.MP_ACCESS_TOKEN;

router.post("/payments/create-preference", async (req, res): Promise<void> => {
  const parsed = CreatePaymentPreferenceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  if (!MP_ACCESS_TOKEN) {
    req.log.error("MP_ACCESS_TOKEN not configured");
    res.status(500).json({ error: "Payment gateway not configured" });
    return;
  }

  try {
    const preferenceBody = {
      items: parsed.data.items.map((item) => ({
        title: item.title,
        quantity: item.quantity,
        unit_price: item.unit_price,
        currency_id: item.currency_id || "ARS",
      })),
      back_urls: parsed.data.backUrls
        ? {
            success: parsed.data.backUrls.success || "",
            failure: parsed.data.backUrls.failure || "",
            pending: parsed.data.backUrls.pending || "",
          }
        : undefined,
      auto_return: "approved",
      payer: parsed.data.payerEmail
        ? { email: parsed.data.payerEmail }
        : undefined,
      external_reference: String(parsed.data.orderId),
    };

    const mpResponse = await fetch(
      "https://api.mercadopago.com/checkout/preferences",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${MP_ACCESS_TOKEN}`,
        },
        body: JSON.stringify(preferenceBody),
      },
    );

    if (!mpResponse.ok) {
      const err = await mpResponse.text();
      req.log.error({ status: mpResponse.status, err }, "MercadoPago error");
      res.status(400).json({ error: "Failed to create payment preference" });
      return;
    }

    const mpData = (await mpResponse.json()) as {
      id: string;
      init_point: string;
      sandbox_init_point: string;
    };

    await db
      .update(ordersTable)
      .set({ preferenceId: mpData.id })
      .where(eq(ordersTable.id, parsed.data.orderId));

    res.status(201).json({
      id: mpData.id,
      initPoint: mpData.init_point,
      sandboxInitPoint: mpData.sandbox_init_point,
    });
  } catch (err) {
    req.log.error({ err }, "Error creating MP preference");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/payments/webhook", async (req, res): Promise<void> => {
  const { type, data } = req.body as { type?: string; data?: { id?: string } };

  req.log.info({ type, data }, "MP webhook received");

  if (type === "payment" && data?.id) {
    try {
      const paymentRes = await fetch(
        `https://api.mercadopago.com/v1/payments/${data.id}`,
        {
          headers: {
            Authorization: `Bearer ${MP_ACCESS_TOKEN}`,
          },
        },
      );

      if (paymentRes.ok) {
        const payment = (await paymentRes.json()) as {
          status: string;
          external_reference?: string;
        };

        if (payment.external_reference) {
          const orderId = parseInt(payment.external_reference, 10);
          let status = "pending";
          if (payment.status === "approved") status = "paid";
          else if (payment.status === "rejected") status = "failed";

          await db
            .update(ordersTable)
            .set({ status, paymentId: data.id })
            .where(eq(ordersTable.id, orderId));

          req.log.info(
            { orderId, status },
            "Order status updated from webhook",
          );
        }
      }
    } catch (err) {
      logger.error({ err }, "Webhook processing error");
    }
  }

  res.sendStatus(200);
});

export default router;
