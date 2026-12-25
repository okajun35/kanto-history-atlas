import type { SceneBeat } from "@/lib/seed/schema";

interface SceneFocusBackdropProps {
  focus: SceneBeat["focus"] | undefined;
}

export default function SceneFocusBackdrop({ focus }: SceneFocusBackdropProps) {
  if (focus !== "profile") return null;
  return <div className="scene-focus-backdrop" aria-hidden="true" />;
}
