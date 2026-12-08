import { getAllContent } from "@/lib/store";
import { ContentTableClient } from "@/components/admin/ContentTableClient";

export const dynamic = "force-dynamic";

export default function AdminContentPage() {
  const items = getAllContent();
  return <ContentTableClient initialItems={items} />;
}
