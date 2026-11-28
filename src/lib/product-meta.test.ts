import { describe, expect, test } from "vitest";
import { parseProductMeta } from "./product-meta";

const pageUrl = "https://shop.example.kr/goods/1";

describe("parseProductMeta", () => {
  test("reads Open Graph title, image and price", () => {
    const html = `<html><head>
      <meta property="og:title" content="Torriden Dive-In Serum 50ml" />
      <meta property="og:image" content="/img/serum.jpg">
      <meta property="product:price:amount" content="21,500">
      <title>ignored</title></head></html>`;

    expect(parseProductMeta(html, pageUrl)).toEqual({
      title: "Torriden Dive-In Serum 50ml",
      imageUrl: "https://shop.example.kr/img/serum.jpg",
      priceKrw: 21500,
    });
  });

  test("falls back to <title> and JSON-LD offer price", () => {
    const html = `<head><title>  Sneakers &amp; Co  </title>
      <script type="application/ld+json">{"@type":"Product","offers":{"price":"139000","priceCurrency":"KRW"}}</script>
      </head>`;

    expect(parseProductMeta(html, pageUrl)).toEqual({
      title: "Sneakers & Co",
      imageUrl: null,
      priceKrw: 139000,
    });
  });

  test("ignores prices in other currencies", () => {
    const html = `<meta property="og:title" content="Jacket">
      <meta property="product:price:amount" content="99.99">
      <meta property="product:price:currency" content="USD">`;

    expect(parseProductMeta(html, pageUrl).priceKrw).toBeNull();
  });

  test("survives malformed JSON-LD and missing tags", () => {
    const html = `<script type="application/ld+json">{oops</script>`;

    expect(parseProductMeta(html, pageUrl)).toEqual({ title: null, imageUrl: null, priceKrw: null });
  });

  test("drops non-http image urls", () => {
    const html = `<meta property="og:image" content="javascript:alert(1)">`;

    expect(parseProductMeta(html, pageUrl).imageUrl).toBeNull();
  });
});
