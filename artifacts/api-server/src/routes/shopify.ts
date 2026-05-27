import { Router, type IRouter } from "express";
import { getCollections, getProducts, getProductByHandle } from "../lib/shopify";

const router: IRouter = Router();

router.get("/shopify/collections", async (req, res): Promise<void> => {
  try {
    const collections = await getCollections();
    res.json(collections);
  } catch (err) {
    req.log.error(err, "Failed to fetch Shopify collections");
    res.status(500).json({ error: "Failed to fetch collections" });
  }
});

router.get("/shopify/products", async (req, res): Promise<void> => {
  try {
    const { collection, q, first } = req.query as {
      collection?: string;
      q?: string;
      first?: string;
    };
    const products = await getProducts({
      first: first ? parseInt(first, 10) : 50,
      collection,
      query: q,
    });
    res.json(products);
  } catch (err) {
    req.log.error(err, "Failed to fetch Shopify products");
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

router.get("/shopify/products/:handle", async (req, res): Promise<void> => {
  try {
    const product = await getProductByHandle(req.params.handle);
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }
    res.json(product);
  } catch (err) {
    req.log.error(err, "Failed to fetch Shopify product");
    res.status(500).json({ error: "Failed to fetch product" });
  }
});

export default router;
