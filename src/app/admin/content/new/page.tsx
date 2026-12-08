import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getAllContent } from "@/lib/store";
import { ContentForm } from "@/components/admin/ContentForm";

export const dynamic = "force-dynamic";

export default function AdminNewContentPage() {
  const catalog = getAllContent();
  const castSuggestions = Array.from(
    new Set(catalog.flatMap((item) => item.cast))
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
          Add New Content
        </h1>
        <p className="text-sm text-zinc-400">
          Fill out the catalog metadata, media URLs, and merchandising toggles below.
        </p>
      </div>

      <ContentForm mode="create" castSuggestions={castSuggestions} />
    </div>
  );
}
