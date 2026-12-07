import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getContent, listContent, type ContentSection } from "@/lib/content";
import { siteUrl } from "@/lib/site";
import { ukDate } from "@/lib/promotion";

export async function contentParams(section: ContentSection) {
  const docs = await listContent(section);
  return docs.length ? docs.map((d) => ({ slug: d.slug })) : [{ slug: "about" }];
}

export async function contentMetadata(section: ContentSection, slug: string): Promise<Metadata> {
  const doc = await getContent(section, slug);
  if (!doc) notFound();
  return {
    title: doc.title,
    description: doc.description,
    alternates: { canonical: siteUrl(`/${section}/${doc.slug}`) },
  };
}

/** A7's markdown, rendered on the server. Draft status is shown, not hidden, until legal review (content/README). */
export async function ContentPage({ section, slug }: { section: ContentSection; slug: string }) {
  const doc = await getContent(section, slug);
  if (!doc) notFound();
  return (
    <article className="prose">
      <h1>{doc.title}</h1>
      {doc.lastReviewed && <p className="fine">Last updated {ukDate(doc.lastReviewed)}</p>}
      <div dangerouslySetInnerHTML={{ __html: doc.html }} />
    </article>
  );
}
