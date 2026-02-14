import HeartBoard from "@/components/HeartBoard";
import { Contribution } from "@/types/contribution";
import { fetchApprovedContributions } from "@/app/actions";

export const dynamic = "force-dynamic";

const dummyContributions: Contribution[] = [
  {
    id: "1",
    created_at: "2025-01-01T00:00:00Z",
    type: "text",
    content_url: null,
    text_content: "You make the world brighter!",
    bg_color: "#FFF9C4",
    pos_x: 35,
    pos_y: 30,
    is_approved: true,
  },
  {
    id: "2",
    created_at: "2025-01-01T00:00:00Z",
    type: "image",
    content_url: "https://picsum.photos/seed/heart1/200",
    text_content: null,
    bg_color: "#FFFFFF",
    pos_x: 65,
    pos_y: 28,
    is_approved: true,
  },
  {
    id: "3",
    created_at: "2025-01-01T00:00:00Z",
    type: "text",
    content_url: null,
    text_content: "Keep smiling, always!",
    bg_color: "#FFCDD2",
    pos_x: 50,
    pos_y: 45,
    is_approved: true,
  },
  {
    id: "4",
    created_at: "2025-01-01T00:00:00Z",
    type: "image",
    content_url: "https://picsum.photos/seed/heart2/200",
    text_content: null,
    bg_color: "#FFFFFF",
    pos_x: 30,
    pos_y: 55,
    is_approved: true,
  },
  {
    id: "5",
    created_at: "2025-01-01T00:00:00Z",
    type: "text",
    content_url: null,
    text_content: "Sending love your way",
    bg_color: "#C8E6C9",
    pos_x: 70,
    pos_y: 52,
    is_approved: true,
  },
  {
    id: "6",
    created_at: "2025-01-01T00:00:00Z",
    type: "image",
    content_url: "https://picsum.photos/seed/heart3/200",
    text_content: null,
    bg_color: "#FFFFFF",
    pos_x: 45,
    pos_y: 65,
    is_approved: true,
  },
  {
    id: "7",
    created_at: "2025-01-01T00:00:00Z",
    type: "text",
    content_url: null,
    text_content: "You are enough.",
    bg_color: "#BBDEFB",
    pos_x: 25,
    pos_y: 42,
    is_approved: true,
  },
  {
    id: "8",
    created_at: "2025-01-01T00:00:00Z",
    type: "text",
    content_url: null,
    text_content: "Dream big, love bigger",
    bg_color: "#E1BEE7",
    pos_x: 58,
    pos_y: 75,
    is_approved: true,
  },
  {
    id: "9",
    created_at: "2025-01-01T00:00:00Z",
    type: "image",
    content_url: "https://picsum.photos/seed/heart4/200",
    text_content: null,
    bg_color: "#FFFFFF",
    pos_x: 75,
    pos_y: 40,
    is_approved: true,
  },
  {
    id: "10",
    created_at: "2025-01-01T00:00:00Z",
    type: "text",
    content_url: null,
    text_content: "Together we shine",
    bg_color: "#FFF9C4",
    pos_x: 40,
    pos_y: 22,
    is_approved: true,
  },
];

interface NewPostData {
  type: "image" | "text";
  content_url: string | null;
  text_content: string | null;
  bg_color: string;
}

export default async function Home({
  searchParams,
}: {
  searchParams: { newPost?: string };
}) {
  const contributions = await fetchApprovedContributions();
  // null = Supabase not configured, use dummy data. Empty array = no approved items.
  const displayData = contributions === null ? dummyContributions : contributions;

  let newPost: NewPostData | undefined;
  if (searchParams.newPost) {
    try {
      newPost = JSON.parse(searchParams.newPost) as NewPostData;
    } catch {
      // ignore invalid JSON
    }
  }

  return (
    <div className="space-y-8">
      <HeartBoard contributions={displayData} newPost={newPost} />
    </div>
  );
}
