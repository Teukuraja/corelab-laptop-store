import type { Metadata } from "next";

import { findPublishedProductBySlug } from "@/lib/cms-server";
import { generateSeoMeta } from "@/lib/format";
import { ProductDetailPage } from "@/views/ProductDetailPage";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const found = await findPublishedProductBySlug(slug);
  if (!found) {
    return {
      title: "Detail Laptop — CoreLab",
      description: "Spesifikasi, harga, dan ulasan laptop di CoreLab.",
    };
  }
  const seo = generateSeoMeta(found.product, found.brandName);
  const ogImage = found.product.images[0]?.url;
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: seo.canonicalPath },
    openGraph: {
      title: seo.ogTitle,
      description: seo.ogDescription,
      type: "website",
      ...(ogImage ? { images: [{ url: ogImage, alt: found.product.name }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: seo.ogTitle,
      description: seo.ogDescription,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <ProductDetailPage slug={slug} />;
}
