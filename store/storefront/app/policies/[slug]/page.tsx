import { Suspense } from "react";
import { ContentPage, contentMetadata, contentParams } from "@/components/ContentPage";

export async function generateStaticParams() {
  return contentParams("policies");
}

export async function generateMetadata({ params }: PageProps<"/policies/[slug]">) {
  return contentMetadata("policies", (await params).slug);
}

async function Body({ params }: { params: PageProps<"/policies/[slug]">["params"] }) {
  return <ContentPage section="policies" slug={(await params).slug} />;
}

export default function Page({ params }: PageProps<"/policies/[slug]">) {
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
