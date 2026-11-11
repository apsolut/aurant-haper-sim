import { ARCHIVE, ARCHIVE_BANNER } from "@/lib/archive";

export function ArchiveBanner() {
  if (!ARCHIVE) return null;
  return (
    <div
      role="note"
      data-testid="archive-banner"
      className="relative z-[60] w-full bg-[#2a2410] px-4 py-1.5 text-center text-[12px] leading-4 text-[#f3d98b]"
    >
      {ARCHIVE_BANNER}
    </div>
  );
}
