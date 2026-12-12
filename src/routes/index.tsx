import { createFileRoute } from "@tanstack/react-router";
import { Studio } from "@/features/tayto/studio";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Tayto — Somali text to speech" },
    { name: "description", content: "Turn Somali text into speech with Tayto. Choose a synthetic voice and speaking style, listen, and download WAV audio." },
    { property: "og:title", content: "Tayto — Somali text to speech" },
    { property: "og:description", content: "Write in Somali. Choose a voice, listen, and download your speech as WAV with Tayto." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Studio,
});
