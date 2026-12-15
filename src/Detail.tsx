import { tr } from "./i18n";
import { buildReport, isSupportedType, type Obj } from "./util";
import { AcPanel } from "./AcPanel";
import { CopyReport } from "./CopyReport";
import { WasherPanel } from "./Washer";
import "./detail.css";

interface Props {
  name: string;
  isAirConditioner: boolean;
  isWasher: boolean;
  deviceType?: string;
  modelName?: string;
  state: Obj | null;
  profile: Obj | null;
  loading: boolean;
  live: boolean;
  onBack: () => void;
  onControl: (body: unknown, optimistic?: unknown) => void;
  onOpenTimer: () => void;
}

export function Detail({
  name,
  isAirConditioner,
  isWasher,
  deviceType,
  modelName,
  state,
  profile,
  loading,
  live,
  onBack,
  onControl,
  onOpenTimer,
}: Props) {
  return (
    <div className="detail">
      <header className="d-header">
        <button className="icon-btn" onClick={onBack} aria-label={tr("common.back")}>
          ←
        </button>
        <h1>{name}</h1>
        <span className={`live ${live ? "on" : ""}`} title={live ? tr("detail.liveOn") : tr("detail.liveOff")}>
          <i /> {live ? tr("detail.live") : tr("detail.offline")}
        </span>
      </header>

      {!state && <p className="muted center">{loading ? tr("common.loading") : tr("common.noState")}</p>}

      {state && isAirConditioner && (
        <AcPanel state={state} profile={profile} onControl={onControl} onOpenTimer={onOpenTimer} />
      )}
      {state && isWasher && <WasherPanel state={state} />}
      {state && !isSupportedType(deviceType) && <p className="muted center">{tr("detail.noControls")}</p>}
      {state && <CopyReport text={buildReport({ deviceType, modelName }, state, profile)} />}
    </div>
  );
}
