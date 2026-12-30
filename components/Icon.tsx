const PATHS = {
  dash: "M5 20V11M12 20V4M19 20v-6",
  pm: "M5 4h14v16H5zM8 12l3 3 5-6",
  lib: "M3 5h18v11H3zM8 20h8M12 16v4",
  fix: "M12 4l9 16H3zM12 10v4M12 17h.01",
  lap: "M6 5h12v10H6zM3 19h18",
  box: "M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8",
  ok: "M5 12l5 5 9-10"
};
export type IconName = keyof typeof PATHS;

export default function Icon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  );
}
