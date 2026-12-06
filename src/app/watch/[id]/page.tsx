import { notFound } from "next/navigation";
import { SEED_CONTENT } from "@/data/seed";
import { VideoPlayer } from "@/components/player/VideoPlayer";

interface WatchPageProps {
  params: { id: string };
  searchParams: { episode?: string };
}

export default function WatchPage({ params, searchParams }: WatchPageProps) {
  const content = SEED_CONTENT.find(
    (item) => item.id === params.id || item.slug === params.id
  );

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
