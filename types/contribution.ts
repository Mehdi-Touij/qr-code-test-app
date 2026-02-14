export interface Contribution {
  id: string;
  created_at: string;
  type: "image" | "text";
  content_url: string | null;
  text_content: string | null;
  bg_color: string;
  pos_x: number;
  pos_y: number;
  is_approved: boolean;
}
