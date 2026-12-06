import type { Metadata } from "next";
import { siteUrl } from "./site";

const socialImage = { url: "/opengraph-image", width: 1200, height: 630, alt: "Holiday Atlas — public holidays around the world" };

export function pageMetadata(title: string, description: string, pathname: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: pathname },
    openGraph: {
      type: "website", siteName: "Holiday Atlas", locale: "en_US",
      url: pathname, title, description, images: [socialImage],
    },
    twitter: {
      card: "summary_large_image", title, description, images: [socialImage],
    },
  };
}

export function breadcrumbList(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map(({ name, path }, index) => ({
      "@type": "ListItem", position: index + 1, name, item: new URL(path, siteUrl).href,
    })),
  };
}
