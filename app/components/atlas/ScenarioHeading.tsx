import type { Region } from "@/lib/history/regions";
import type { ScenarioLoadState } from "@/hooks/useScenarioPlayer";
import type { SeedData } from "@/lib/seed/schema";

interface ScenarioHeadingProps {
  region: Region;
  scenario: SeedData | null;
  loadState: ScenarioLoadState;
}

export default function ScenarioHeading({ region, scenario, loadState }: ScenarioHeadingProps) {
  if (scenario) {
    return (
      <div className="scenario-heading">
        <p className="scenario-kicker">シナリオ</p>
        <h2>{scenario.scenario.title}</h2>
        <p>{scenario.scenario.summary}</p>
      </div>
    );
  }

  if (loadState === "loading") {
    return <p className="loading">シナリオを読み込んでいます…</p>;
  }
  if (loadState === "error") {
    return <p className="loading">シナリオを読み込めませんでした。</p>;
  }

  return (
    <div className="scenario-heading">
      <p className="scenario-kicker">地域</p>
      <h2>{region.name.ja}</h2>
      <p>{region.description.ja}</p>
      <p className="scenario-pending">この地域のシナリオは準備中です。</p>
    </div>
  );
}
