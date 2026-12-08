import { getAllContent } from "@/lib/store";
import { listPublicVideos } from "@/lib/video-upload";
import { ContentTableClient } from "@/components/admin/ContentTableClient";

export const dynamic = "force-dynamic";

export default function AdminContentPage() {
  const items = getAllContent();
  const videos = listPublicVideos();
  return <ContentTableClient initialItems={items} initialVideos={videos} />;
}
