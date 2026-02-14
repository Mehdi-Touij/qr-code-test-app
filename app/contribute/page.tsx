"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { uploadImage } from "@/app/actions";

type Step = "choose" | "photo" | "text" | "done";

interface PendingContribution {
  type: "image" | "text";
  content_url: string | null;
  text_content: string | null;
  bg_color: string;
}

const COLOR_PRESETS = [
  "#FFF9C4",
  "#FFCDD2",
  "#C8E6C9",
  "#BBDEFB",
  "#E1BEE7",
] as const;

function Spinner() {
  return (
    <span className="inline-block w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spinner" />
  );
}

export default function ContributePage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("choose");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [selectedColor, setSelectedColor] = useState<string>(COLOR_PRESETS[0]);
  const [pending, setPending] = useState<PendingContribution | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function reset() {
    setStep("choose");
    setFile(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setText("");
    setSelectedColor(COLOR_PRESETS[0]);
    setPending(null);
    setError(null);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    setError(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(selected));
  }

  async function handleConfirm() {
    setError(null);

    if (step === "photo" && file) {
      setUploading(true);
      try {
        const formData = new FormData();
        formData.append("file", file);
        const result = await uploadImage(formData);

        if (!result.success) {
          setError(result.error ?? "Upload failed, please try again");
          setUploading(false);
          return;
        }

        setPending({
          type: "image",
          content_url: result.url!,
          text_content: null,
          bg_color: "#FFFFFF",
        });
      } catch {
        setError("Upload failed, please try again");
        setUploading(false);
        return;
      }
      setUploading(false);
    } else if (step === "text") {
      setPending({
        type: "text",
        content_url: null,
        text_content: text,
        bg_color: selectedColor,
      });
    }

    setStep("done");
  }

  function goToHeartBoard() {
    if (!pending) return;
    const params = new URLSearchParams({
      newPost: JSON.stringify(pending),
    });
    router.push(`/?${params.toString()}`);
  }

  // --- Initial two-button view ---
  if (step === "choose") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] max-w-md mx-auto px-4 gap-5">
        <button
          onClick={() => setStep("photo")}
          className="w-full min-h-[48px] py-6 px-8 text-xl font-semibold text-white bg-blue-500 rounded-2xl active:scale-95 transition-transform"
        >
          📷 Upload Photo
        </button>
        <button
          onClick={() => setStep("text")}
          className="w-full min-h-[48px] py-6 px-8 text-xl font-semibold text-white bg-green-500 rounded-2xl active:scale-95 transition-transform"
        >
          ✍️ Write a Note
        </button>
      </div>
    );
  }

  // --- Success view ---
  if (step === "done") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] max-w-md mx-auto px-4 gap-6 text-center">
        <p className="text-2xl font-bold">
          Now let&apos;s place it on the heart board! 💕
        </p>
        <button
          onClick={goToHeartBoard}
          className="min-h-[48px] py-4 px-8 text-lg font-semibold text-white bg-pink-500 rounded-2xl active:scale-95 transition-transform"
        >
          Go to Heart Board
        </button>
        <button
          onClick={reset}
          className="text-gray-400 underline text-sm"
        >
          Start over
        </button>
      </div>
    );
  }

  // --- Photo flow ---
  if (step === "photo") {
    return (
      <div className="flex flex-col items-center min-h-[70vh] max-w-md mx-auto px-4 py-8 gap-6">
        <h2 className="text-xl font-bold">Upload a Photo</h2>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
        />

        {preview && (
          <img
            src={preview}
            alt="Preview"
            className="w-full max-h-64 object-contain rounded-xl border border-gray-200"
          />
        )}

        {error && (
          <div className="w-full bg-red-50 border border-red-200 rounded-xl p-3 text-red-600 text-sm text-center">
            {error}
          </div>
        )}

        <div className="flex gap-4 w-full mt-auto pt-4">
          <button
            onClick={reset}
            disabled={uploading}
            className="flex-1 min-h-[48px] py-3 px-4 text-lg rounded-xl border border-gray-300 text-gray-600 disabled:opacity-40 active:scale-95 transition-transform"
          >
            Back
          </button>
          <button
            onClick={handleConfirm}
            disabled={!file || uploading}
            className="flex-1 min-h-[48px] py-3 px-4 text-lg rounded-xl bg-blue-500 text-white font-semibold disabled:opacity-40 active:scale-95 transition-transform flex items-center justify-center gap-2"
          >
            {uploading ? (
              <>
                <Spinner /> Uploading...
              </>
            ) : (
              "Confirm"
            )}
          </button>
        </div>
      </div>
    );
  }

  // --- Text flow ---
  return (
    <div className="flex flex-col items-center min-h-[70vh] max-w-md mx-auto px-4 py-8 gap-6">
      <h2 className="text-xl font-bold">Write a Note</h2>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Write your message here..."
        rows={5}
        className="w-full p-4 text-lg border border-gray-300 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-green-400"
        style={{ backgroundColor: selectedColor }}
      />

      <div className="flex gap-3 justify-center">
        {COLOR_PRESETS.map((color) => (
          <button
            key={color}
            onClick={() => setSelectedColor(color)}
            className={`w-10 h-10 rounded-full border-2 transition-all ${
              selectedColor === color
                ? "ring-2 ring-offset-2 ring-gray-800 border-gray-800"
                : "border-gray-300"
            }`}
            style={{ backgroundColor: color }}
            aria-label={`Select color ${color}`}
          />
        ))}
      </div>

      {error && (
        <div className="w-full bg-red-50 border border-red-200 rounded-xl p-3 text-red-600 text-sm text-center">
          {error}
        </div>
      )}

      <div className="flex gap-4 w-full mt-auto pt-4">
        <button
          onClick={reset}
          className="flex-1 min-h-[48px] py-3 px-4 text-lg rounded-xl border border-gray-300 text-gray-600 active:scale-95 transition-transform"
        >
          Back
        </button>
        <button
          onClick={handleConfirm}
          disabled={!text.trim()}
          className="flex-1 min-h-[48px] py-3 px-4 text-lg rounded-xl bg-green-500 text-white font-semibold disabled:opacity-40 active:scale-95 transition-transform"
        >
          Confirm
        </button>
      </div>
    </div>
  );
}
