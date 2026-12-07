import { Suspense } from "react";
import { ContentPage, contentMetadata, contentParams } from "@/components/ContentPage";

export async function generateStaticParams() {
  return contentParams("pages");
}

export async function generateMetadata({ params }: PageProps<"/pages/[slug]">) {
  return contentMetadata("pages", (await params).slug);
}

async function Body({ params }: { params: PageProps<"/pages/[slug]">["params"] }) {
  return <ContentPage section="pages" slug={(await params).slug} />;
}

export default function Page({ params }: PageProps<"/pages/[slug]">) {
  return (
    <section className="page">
      <div className="wrap">
        <Suspense fallback={<div className="prose" aria-busy="true" />}>
          <Body params={params} />
        </Suspense>
      </div>
    </section>
  );
}
