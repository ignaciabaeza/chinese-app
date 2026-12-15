// The listening drills' audio card: a light panel with the headphones
// illustration and a lime strip holding the big play button.

import { ListenIllustration } from "@/components/Illustrations";

export default function ListenStage({ onPlay, label = "Play again" }: { onPlay: () => void; label?: string }) {
  return (
    <div className="overflow-hidden rounded-card bg-ink text-on-color">
      <div className="mx-auto w-[200px] pt-5"><ListenIllustration label="" /></div>
      <div className="flex justify-center bg-lime py-5">
        <button
          type="button"
          onClick={onPlay}
          aria-label={label}
          title={label}
          className="flex h-[88px] w-[88px] items-center justify-center rounded-full bg-paper text-lime"
        >
          <svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4.03v8.05A4.5 4.5 0 0 0 16.5 12zM14 3.23v2.06A7 7 0 0 1 14 18.7v2.07a9 9 0 0 0 0-17.54z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
