import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  beforeLoad: () => { throw redirect({ to: "/dashboard" }); },
  head: () => ({ meta: [{ title: "GapFinder AI" }, { name: "description", content: "Find what you don't know before the exam." }, { property: "og:title", content: "GapFinder AI" }, { property: "og:description", content: "Find what you don't know before the exam." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
});
