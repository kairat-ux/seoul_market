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
      priceUsd: null,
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
      priceUsd: null,
    });
  });

  test("keeps a dollar price apart, never as won", () => {
    const html = `<meta property="og:title" content="Jacket">
      <meta property="product:price:amount" content="99.99">
      <meta property="product:price:currency" content="USD">`;

    expect(parseProductMeta(html, pageUrl)).toMatchObject({ priceKrw: null, priceUsd: 99.99 });
  });

  test("reads a dollar price from JSON-LD, as Musinsa Global serves it", () => {
    const html = `<script type="application/ld+json">{"@type":"Product","offers":{"priceCurrency":"USD","price":27.29}}</script>`;

    expect(parseProductMeta(html, pageUrl)).toMatchObject({ priceKrw: null, priceUsd: 27.29 });
  });

  test("prefers a won price when the page has both", () => {
    const html = `<meta property="product:price:amount" content="35000">
      <script type="application/ld+json">{"offers":{"priceCurrency":"USD","price":27.29}}</script>`;

    expect(parseProductMeta(html, pageUrl)).toMatchObject({ priceKrw: 35000, priceUsd: null });
  });

  test("ignores currencies other than won and dollars", () => {
    const html = `<meta property="product:price:amount" content="25.50">
      <meta property="product:price:currency" content="EUR">`;

    expect(parseProductMeta(html, pageUrl)).toMatchObject({ priceKrw: null, priceUsd: null });
  });

  test("survives malformed JSON-LD and missing tags", () => {
    const html = `<script type="application/ld+json">{oops</script>`;

    expect(parseProductMeta(html, pageUrl)).toEqual({ title: null, imageUrl: null, priceKrw: null, priceUsd: null });
  });

  test("drops non-http image urls", () => {
    const html = `<meta property="og:image" content="javascript:alert(1)">`;

    expect(parseProductMeta(html, pageUrl).imageUrl).toBeNull();
  });
});
