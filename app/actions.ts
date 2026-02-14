"use server";

import { createServerClient } from "@/utils/supabase/server";
import { Contribution } from "@/types/contribution";

export async function uploadImage(
  formData: FormData
): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    const file = formData.get("file") as File | null;
    if (!file) {
      return { success: false, error: "No file provided" };
    }

    const ext = file.name.split(".").pop() ?? "jpg";
    const filename = `${crypto.randomUUID()}.${ext}`;

    const supabase = createServerClient();
    if (!supabase) {
      return { success: false, error: "Supabase not configured" };
    }

    const { error: uploadError } = await supabase.storage
      .from("contributions")
      .upload(filename, file);

    if (uploadError) {
      return { success: false, error: uploadError.message };
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("contributions").getPublicUrl(filename);

    return { success: true, url: publicUrl };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Upload failed",
    };
  }
}

export async function createContribution(input: {
  type: "image" | "text";
  content_url: string | null;
  text_content: string | null;
  bg_color: string;
  pos_x: number;
  pos_y: number;
}): Promise<{ success: boolean; data?: Contribution; error?: string }> {
  try {
    const supabase = createServerClient();
    if (!supabase) {
      return { success: false, error: "Supabase not configured" };
    }

    const { data, error } = await supabase
      .from("contributions")
      .insert({
        type: input.type,
        content_url: input.content_url,
        text_content: input.text_content,
        bg_color: input.bg_color,
        pos_x: input.pos_x,
        pos_y: input.pos_y,
        is_approved: true,
      })
      .select()
      .single();

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, data: data as Contribution };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Insert failed",
    };
  }
}

export async function fetchAllContributions(): Promise<Contribution[]> {
  try {
    const supabase = createServerClient();
    if (!supabase) return [];

    const { data, error } = await supabase
      .from("contributions")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Fetch all contributions error:", error.message);
      return [];
    }

    return (data ?? []) as Contribution[];
  } catch (err) {
    console.error("Fetch all contributions error:", err);
    return [];
  }
}

export async function toggleApproval(
  id: string,
  isApproved: boolean
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createServerClient();
    if (!supabase) {
      return { success: false, error: "Supabase not configured" };
    }

    const { error } = await supabase
      .from("contributions")
      .update({ is_approved: isApproved })
      .eq("id", id);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Update failed",
    };
  }
}

export async function fetchApprovedContributions(): Promise<
  Contribution[] | null
> {
  try {
    const supabase = createServerClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("contributions")
      .select("*")
      .eq("is_approved", true)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Fetch contributions error:", error.message);
      return null;
    }

    return (data ?? []) as Contribution[];
  } catch (err) {
    console.error("Fetch contributions error:", err);
    return null;
  }
}
