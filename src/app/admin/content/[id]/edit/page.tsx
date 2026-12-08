import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAllContent, getContentById } from "@/lib/store";
import { listPublicVideos } from "@/lib/video-upload";
import { ContentForm } from "@/components/admin/ContentForm";

export const dynamic = "force-dynamic";

interface EditContentPageProps {
  params: { id: string };
}

export default function AdminEditContentPage({ params }: EditContentPageProps) {
  const item = getContentById(params.id);
  if (!item) {
    notFound();
  }

  const catalog = getAllContent();
  const availableVideos = listPublicVideos();
  const castSuggestions = Array.from(
    new Set(catalog.flatMap((entry) => entry.cast))
  );

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/admin/content"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Content Management
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Edit: {item.title}
        </h1>
        <p className="text-sm text-zinc-400">
          Update catalog metadata, ratings, cast, and featured placements.
        </p>
      </div>

      <ContentForm
        mode="edit"
        initialData={item}
        availableVideos={availableVideos}
        castSuggestions={castSuggestions}
      />
    </div>
  );
}
