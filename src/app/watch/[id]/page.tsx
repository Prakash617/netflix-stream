import { notFound } from "next/navigation";
import { getContentById } from "@/lib/store";
import { VideoPlayer } from "@/components/player/VideoPlayer";

export const dynamic = "force-dynamic";

interface WatchPageProps {
  params: { id: string };
  searchParams: { episode?: string };
}

export default function WatchPage({ params, searchParams }: WatchPageProps) {
  const content = getContentById(params.id);

  if (!content) {
    notFound();
  }

  return (
    <VideoPlayer
      content={content}
      initialEpisodeId={searchParams.episode}
    />
  );
}
