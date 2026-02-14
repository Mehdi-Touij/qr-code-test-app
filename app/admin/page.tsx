"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { QRCodeCanvas } from "qrcode.react";
import AdminGuard from "@/components/AdminGuard";
import { Contribution } from "@/types/contribution";
import { fetchAllContributions, toggleApproval } from "@/app/actions";

type Filter = "all" | "approved" | "hidden";

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function QRCodeSection() {
  const qrRef = useRef<HTMLDivElement>(null);
  const [url, setUrl] = useState("");

  useEffect(() => {
    setUrl(window.location.origin + "/contribute");
  }, []);

  const handleDownload = useCallback(() => {
    const canvas = qrRef.current?.querySelector("canvas");
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = "heartbeat-qr.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  }, []);

  if (!url) return null;

  return (
    <div className="border border-gray-200 rounded-xl shadow-sm bg-white p-8 text-center space-y-4 max-w-sm mx-auto">
      <h2 className="text-lg font-bold">Share QR Code</h2>
      <p className="text-gray-500 text-sm">
        Print this QR code and display it at your event
      </p>
      <div ref={qrRef} className="flex justify-center">
        <QRCodeCanvas value={url} size={200} level="H" />
      </div>
      <p className="text-xs text-gray-400 break-all">{url}</p>
      <button
        onClick={handleDownload}
        className="w-full py-3 text-sm font-semibold text-white bg-gray-900 rounded-xl active:scale-95 transition-transform"
      >
        Download QR
      </button>
    </div>
  );
}

function AdminDashboard() {
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [cardError, setCardError] = useState<string | null>(null);
  const [errorCardId, setErrorCardId] = useState<string | null>(null);

  useEffect(() => {
    fetchAllContributions().then((data) => {
      setContributions(data);
      setLoading(false);
    });
  }, []);

  const totalCount = contributions.length;
  const hiddenCount = contributions.filter((c) => !c.is_approved).length;

  const filtered = contributions.filter((c) => {
    if (filter === "approved") return c.is_approved;
    if (filter === "hidden") return !c.is_approved;
    return true;
  });

  async function handleToggle(id: string, newValue: boolean) {
    setTogglingId(id);
    setCardError(null);
    setErrorCardId(null);
    const result = await toggleApproval(id, newValue);
    if (result.success) {
      setContributions((prev) =>
        prev.map((c) => (c.id === id ? { ...c, is_approved: newValue } : c))
      );
    } else {
      setCardError(result.error ?? "Failed to update");
      setErrorCardId(id);
    }
    setTogglingId(null);
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-gray-200 rounded animate-pulse" />
        <div className="h-4 w-32 bg-gray-100 rounded animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="border border-gray-200 rounded-xl overflow-hidden bg-white"
            >
              <div className="p-4">
                <div className="w-full h-40 bg-gray-100 rounded-lg animate-pulse" />
              </div>
              <div className="px-4 pb-4 space-y-3">
                <div className="h-3 w-24 bg-gray-100 rounded animate-pulse" />
                <div className="h-8 w-20 bg-gray-100 rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">
          {totalCount} total &middot; {hiddenCount} hidden
        </p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {(["all", "approved", "hidden"] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 text-sm font-medium rounded-lg capitalize transition-colors ${
              filter === f
                ? "bg-gray-900 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {f}
            <span className="ml-1 text-xs opacity-70">
              (
              {f === "all"
                ? totalCount
                : f === "approved"
                  ? totalCount - hiddenCount
                  : hiddenCount}
              )
            </span>
          </button>
        ))}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <p className="text-center text-gray-400 py-10">
          No contributions in this view.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="border border-gray-200 rounded-xl shadow-sm overflow-hidden bg-white"
            >
              {/* Content preview */}
              <div className="p-4">
                {item.type === "image" ? (
                  <img
                    src={item.content_url ?? ""}
                    alt="Contribution"
                    className="w-full h-40 object-cover rounded-lg"
                  />
                ) : (
                  <div
                    className="w-full h-40 rounded-lg p-4 text-sm leading-relaxed overflow-hidden"
                    style={{ backgroundColor: item.bg_color }}
                  >
                    {item.text_content}
                  </div>
                )}
              </div>

              {/* Meta */}
              <div className="px-4 pb-4 space-y-3">
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span>{formatDate(item.created_at)}</span>
                  <span>
                    ({item.pos_x}, {item.pos_y})
                  </span>
                </div>

                {/* Error on this card */}
                {errorCardId === item.id && cardError && (
                  <p className="text-red-500 text-xs">{cardError}</p>
                )}

                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-medium px-2 py-1 rounded-full ${
                      item.is_approved
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {item.is_approved ? "Visible" : "Hidden"}
                  </span>

                  <button
                    onClick={() => handleToggle(item.id, !item.is_approved)}
                    disabled={togglingId === item.id}
                    className={`text-sm font-medium px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50 ${
                      item.is_approved
                        ? "bg-red-50 text-red-600 hover:bg-red-100"
                        : "bg-green-50 text-green-600 hover:bg-green-100"
                    }`}
                  >
                    {togglingId === item.id
                      ? "..."
                      : item.is_approved
                        ? "Hide"
                        : "Restore"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* QR Code Section */}
      <div className="pt-4">
        <QRCodeSection />
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <AdminGuard>
      <AdminDashboard />
    </AdminGuard>
  );
}
