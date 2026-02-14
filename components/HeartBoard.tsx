"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  useDraggable,
  type DragEndEvent,
  TouchSensor,
  MouseSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { Contribution } from "@/types/contribution";
import { createContribution } from "@/app/actions";
import { createBrowserClient } from "@/utils/supabase/client";

interface NewPostData {
  type: "image" | "text";
  content_url: string | null;
  text_content: string | null;
  bg_color: string;
}

interface HeartBoardProps {
  contributions: Contribution[];
  newPost?: NewPostData;
}

function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={`inline-block w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spinner ${className ?? ""}`}
    />
  );
}

// --- Draggable new-post element ---
function DraggableNewPost({
  data,
  offset,
}: {
  data: NewPostData;
  offset: { x: number; y: number };
}) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: "new-post",
  });

  const style: React.CSSProperties = {
    position: "absolute",
    left: `calc(50% + ${offset.x}px)`,
    top: `calc(50% + ${offset.y}px)`,
    transform: `translate(-50%, -50%) translate(${transform?.x ?? 0}px, ${transform?.y ?? 0}px)`,
    zIndex: 50,
    touchAction: "none",
  };

  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes}>
      <div className="animate-pulse ring-4 ring-pink-400 ring-offset-2 rounded-xl">
        {data.type === "text" ? (
          <div
            className="w-[140px] h-[96px] rounded-xl shadow-lg text-sm p-3 overflow-hidden leading-snug cursor-grab active:cursor-grabbing"
            style={{ backgroundColor: data.bg_color }}
          >
            {data.text_content}
          </div>
        ) : (
          <img
            src={data.content_url ?? ""}
            alt="New contribution"
            className="w-[96px] h-[96px] rounded-xl object-cover shadow-lg border-2 border-white cursor-grab active:cursor-grabbing"
          />
        )}
      </div>
    </div>
  );
}

export default function HeartBoard({ contributions, newPost }: HeartBoardProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  // Local state for contributions — initialized from server props, updated via realtime
  const [liveContributions, setLiveContributions] =
    useState<Contribution[]>(contributions);

  // Staging mode state
  const [staging, setStaging] = useState<NewPostData | null>(newPost ?? null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [placed, setPlaced] = useState(false);
  const [finalPos, setFinalPos] = useState({ x: 50, y: 50 });
  const [saving, setSaving] = useState(false);

  // Toast error state
  const [toast, setToast] = useState<string | null>(null);

  // Keep liveContributions in sync if server re-fetches
  useEffect(() => {
    setLiveContributions(contributions);
  }, [contributions]);

  // Auto-dismiss toast after 3 seconds
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  // --- Supabase Realtime subscription ---
  useEffect(() => {
    const supabase = createBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel("contributions-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "contributions" },
        (payload) => {
          const newRow = payload.new as Contribution;
          if (!newRow.is_approved) return;
          setLiveContributions((prev) => {
            if (prev.some((c) => c.id === newRow.id)) return prev;
            return [...prev, newRow];
          });
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "contributions" },
        (payload) => {
          const updated = payload.new as Contribution;
          if (updated.is_approved) {
            setLiveContributions((prev) => {
              if (prev.some((c) => c.id === updated.id)) {
                return prev.map((c) => (c.id === updated.id ? updated : c));
              }
              return [...prev, updated];
            });
          } else {
            setLiveContributions((prev) =>
              prev.filter((c) => c.id !== updated.id)
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const mouseSensor = useSensor(MouseSensor, {
    activationConstraint: { distance: 3 },
  });
  const touchSensor = useSensor(TouchSensor, {
    activationConstraint: { delay: 100, tolerance: 5 },
  });
  const sensors = useSensors(mouseSensor, touchSensor);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const container = containerRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();

      const centerX = rect.width / 2 + offset.x + (event.delta.x ?? 0);
      const centerY = rect.height / 2 + offset.y + (event.delta.y ?? 0);

      const clampedX = Math.max(
        0.05 * rect.width,
        Math.min(centerX, 0.95 * rect.width)
      );
      const clampedY = Math.max(
        0.05 * rect.height,
        Math.min(centerY, 0.95 * rect.height)
      );

      const pctX = Math.round((clampedX / rect.width) * 100);
      const pctY = Math.round((clampedY / rect.height) * 100);

      setOffset({
        x: clampedX - rect.width / 2,
        y: clampedY - rect.height / 2,
      });

      setFinalPos({ x: pctX, y: pctY });
      setPlaced(true);
    },
    [offset]
  );

  async function handlePin() {
    if (!staging) return;
    setSaving(true);
    try {
      const result = await createContribution({
        type: staging.type,
        content_url: staging.content_url,
        text_content: staging.text_content,
        bg_color: staging.bg_color,
        pos_x: finalPos.x,
        pos_y: finalPos.y,
      });
      if (!result.success) {
        setToast(result.error ?? "Failed to save contribution");
        setSaving(false);
        return;
      }
      if (result.data) {
        setLiveContributions((prev) => {
          if (prev.some((c) => c.id === result.data!.id)) return prev;
          return [...prev, result.data!];
        });
      }
      setStaging(null);
      setPlaced(false);
      setOffset({ x: 0, y: 0 });
      setSaving(false);
      window.history.replaceState(null, "", "/");
    } catch {
      setToast("Something went wrong. Please try again.");
      setSaving(false);
    }
  }

  function handleCancel() {
    setStaging(null);
    setPlaced(false);
    setOffset({ x: 0, y: 0 });
    router.replace("/");
  }

  return (
    <>
      {/* Toast error message */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] bg-red-500 text-white px-6 py-3 rounded-xl shadow-lg animate-toast">
          {toast}
        </div>
      )}

      <div className="max-w-2xl mx-auto w-full">
        <div
          ref={containerRef}
          className="relative aspect-square min-h-[300px] bg-gray-50 rounded-2xl overflow-hidden"
        >
          {/* Heart SVG background */}
          <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
            <svg
              viewBox="0 0 512 512"
              className="w-[80%] h-[80%]"
              fill="#E53E3E"
            >
              <path d="M462.3 62.6C407.5 15.9 326 24.3 275.7 76.2L256 96.5l-19.7-20.3C186.1 24.3 104.5 15.9 49.7 62.6c-62.8 53.6-66.1 149.8-9.9 207.9l193.5 199.8c12.5 12.9 32.8 12.9 45.3 0l193.5-199.8c56.3-58.1 53-154.3-9.8-207.9z" />
            </svg>
          </div>

          {/* Empty state */}
          {liveContributions.length === 0 && !staging && (
            <div className="absolute inset-0 flex items-center justify-center text-gray-300 text-lg">
              No contributions yet
            </div>
          )}

          {/* Contribution items (from local realtime state) */}
          {liveContributions.map((item) => (
            <div
              key={item.id}
              className="absolute transition-transform duration-200 hover:scale-110 hover:z-10 animate-fade-in"
              style={{
                left: `${item.pos_x}%`,
                top: `${item.pos_y}%`,
              }}
            >
              {item.type === "text" ? (
                <div
                  className="w-[120px] h-[80px] rounded-lg shadow-md text-sm p-2 overflow-hidden leading-snug"
                  style={{ backgroundColor: item.bg_color }}
                >
                  {item.text_content}
                </div>
              ) : (
                <img
                  src={item.content_url ?? ""}
                  alt="Contribution"
                  className="w-[80px] h-[80px] rounded-lg object-cover shadow-md border-2 border-white"
                />
              )}
            </div>
          ))}

          {/* Draggable new post (staging mode) */}
          {staging && (
            <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
              <DraggableNewPost data={staging} offset={offset} />
            </DndContext>
          )}
        </div>
      </div>

      {/* Staging mode instruction banner */}
      {staging && !placed && (
        <div className="text-center text-pink-500 font-semibold mt-4 animate-bounce">
          Drag your post to where you want it!
        </div>
      )}

      {/* Bottom action bar */}
      {staging && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 flex gap-3 justify-center z-50">
          <button
            onClick={handleCancel}
            className="min-h-[48px] py-3 px-6 text-lg rounded-xl border border-gray-300 text-gray-600 active:scale-95 transition-transform"
          >
            Cancel
          </button>
          {placed && (
            <button
              onClick={handlePin}
              disabled={saving}
              className="flex-1 max-w-xs min-h-[48px] py-3 px-6 text-lg font-bold rounded-xl bg-red-500 text-white disabled:opacity-50 active:scale-95 transition-transform flex items-center justify-center gap-2"
            >
              {saving ? (
                <>
                  <Spinner /> Saving...
                </>
              ) : (
                "Pin It ❤️"
              )}
            </button>
          )}
        </div>
      )}
    </>
  );
}
