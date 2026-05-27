const DOMAIN = process.env.SHOPIFY_STORE_DOMAIN!;
const TOKEN = process.env.SHOPIFY_STOREFRONT_TOKEN!;
const API_URL = `https://${DOMAIN}/api/2024-04/graphql.json`;

async function shopifyFetch(query: string, variables: Record<string, unknown> = {}) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    throw new Error(`Shopify API error: ${res.status} ${res.statusText}`);
  }

  const json = (await res.json()) as { data?: unknown; errors?: unknown[] };
  if (json.errors) {
    throw new Error(`Shopify GraphQL errors: ${JSON.stringify(json.errors)}`);
  }
  return json.data;
}

export interface ShopifyProduct {
  id: string;
  handle: string;
  title: string;
  description: string;
  productType: string;
  tags: string[];
  images: { url: string; altText: string | null }[];
  variants: {
    id: string;
    title: string;
    price: { amount: string; currencyCode: string };
    compareAtPrice: { amount: string; currencyCode: string } | null;
    availableForSale: boolean;
    selectedOptions: { name: string; value: string }[];
  }[];
  collections: { handle: string; title: string }[];
}

export interface ShopifyCollection {
  id: string;
  handle: string;
  title: string;
  description: string;
  image: { url: string; altText: string | null } | null;
  productsCount: number;
}

const PRODUCT_FRAGMENT = `
  fragment ProductFields on Product {
    id
    handle
    title
    description
    productType
    tags
    images(first: 5) {
      edges { node { url altText } }
    }
    variants(first: 20) {
      edges {
        node {
          id
          title
          price { amount currencyCode }
          compareAtPrice { amount currencyCode }
          availableForSale
          selectedOptions { name value }
        }
      }
    }
    collections(first: 5) {
      edges { node { handle title } }
    }
  }
`;

function mapProduct(node: Record<string, unknown>): ShopifyProduct {
  const images = (
    (node.images as { edges: { node: { url: string; altText: string | null } }[] }).edges
  ).map((e) => e.node);

  const variants = (
    (
      node.variants as {
        edges: {
          node: {
            id: string;
            title: string;
            price: { amount: string; currencyCode: string };
            compareAtPrice: { amount: string; currencyCode: string } | null;
            availableForSale: boolean;
            selectedOptions: { name: string; value: string }[];
          };
        }[];
      }
    ).edges
  ).map((e) => e.node);

  const collections = (
    (node.collections as { edges: { node: { handle: string; title: string } }[] }).edges
  ).map((e) => e.node);

  return {
    id: node.id as string,
    handle: node.handle as string,
    title: node.title as string,
    description: node.description as string,
    productType: node.productType as string,
    tags: node.tags as string[],
    images,
    variants,
    collections,
  };
}

export async function getCollections(): Promise<ShopifyCollection[]> {
  const query = `
    query GetCollections {
      collections(first: 20) {
        edges {
          node {
            id handle title description
            image { url altText }
            products(first: 1) { edges { node { id } } }
          }
        }
      }
    }
  `;

  const data = (await shopifyFetch(query)) as {
    collections: {
      edges: {
        node: {
          id: string;
          handle: string;
          title: string;
          description: string;
          image: { url: string; altText: string | null } | null;
          products: { edges: unknown[] };
        };
      }[];
    };
  };

  return data.collections.edges
    .map((e) => ({
      id: e.node.id,
      handle: e.node.handle,
      title: e.node.title,
      description: e.node.description,
      image: e.node.image,
      productsCount: e.node.products.edges.length,
    }))
    .filter((c) => c.handle !== "all");
}

export async function getProducts(options: {
  first?: number;
  collection?: string;
  query?: string;
}): Promise<ShopifyProduct[]> {
  const { first = 50, collection, query: searchQuery } = options;

  if (collection) {
    const gql = `
      ${PRODUCT_FRAGMENT}
      query GetCollectionProducts($handle: String!, $first: Int!) {
        collectionByHandle(handle: $handle) {
          products(first: $first) {
            edges { node { ...ProductFields } }
          }
        }
      }
    `;
    const data = (await shopifyFetch(gql, { handle: collection, first })) as {
      collectionByHandle: {
        products: { edges: { node: Record<string, unknown> }[] };
      } | null;
    };

    if (!data.collectionByHandle) return [];
    return data.collectionByHandle.products.edges.map((e) => mapProduct(e.node));
  }

  const gql = `
    ${PRODUCT_FRAGMENT}
    query GetProducts($first: Int!, $query: String) {
      products(first: $first, query: $query) {
        edges { node { ...ProductFields } }
      }
    }
  `;

  const data = (await shopifyFetch(gql, { first, query: searchQuery || null })) as {
    products: { edges: { node: Record<string, unknown> }[] };
  };

  return data.products.edges.map((e) => mapProduct(e.node));
}

export async function getProductByHandle(handle: string): Promise<ShopifyProduct | null> {
  const gql = `
    ${PRODUCT_FRAGMENT}
    query GetProduct($handle: String!) {
      productByHandle(handle: $handle) { ...ProductFields }
    }
  `;

  const data = (await shopifyFetch(gql, { handle })) as {
    productByHandle: Record<string, unknown> | null;
  };

  if (!data.productByHandle) return null;
  return mapProduct(data.productByHandle);
}
