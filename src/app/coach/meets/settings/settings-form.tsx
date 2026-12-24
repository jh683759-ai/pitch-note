"use client";

import { useActionState, useState } from "react";
import { saveMeetSettings } from "@/lib/meet-actions";
import { MEET_SLOTS, type MeetSeries, type MeetSettings, type MeetSlot } from "@/lib/meet-labels";
import { ErrorBox, TapChip } from "../../matches/ui";

export function MeetSettingsForm({ settings, series }: { settings: MeetSettings; series: MeetSeries[] }) {
  const [state, action, pending] = useActionState(saveMeetSettings, { error: null });
  const [match, setMatch] = useState(settings.min_match);
  const [train, setTrain] = useState(settings.min_train);
  const [low, setLow] = useState(settings.low_action);
  const [openDays, setOpenDays] = useState(settings.open_days);

  return (
    <form action={action} className="space-y-4">
      {(["weekday", "weekend"] as const).map((slot) => (
        <SeriesFields key={slot} slot={slot} value={series.find((s) => s.slot === slot)} />
      ))}

      <section className="card space-y-3 p-4">
        <h2 className="font-semibold">몇 명이면 무엇을 할까요?</h2>
        <NumberRow label="자체전" name="min_match" value={match} onChange={setMatch} min={2} max={40} suffix="명 이상" />
        <NumberRow
          label="훈련"
          name="min_train"
          value={train}
          onChange={setTrain}
          min={1}
          max={39}
          suffix={`~ ${Math.max(train, match - 1)}명`}
        />
        <div>
          <p className="text-sm">{Math.max(0, train - 1)}명 이하면</p>
          <input type="hidden" name="low_action" value={low} />
          <div className="mt-1 grid grid-cols-2 gap-2">
            <TapChip selected={low === "find"} onClick={() => setLow("find")}>
              상대 팀 찾기
            </TapChip>
            <TapChip selected={low === "cancel"} onClick={() => setLow("cancel")}>
              취소
            </TapChip>
          </div>
        </div>
      </section>

      <section className="card p-4">
        <NumberRow label="투표 열기" name="open_days" value={openDays} onChange={setOpenDays} min={3} max={13} suffix="일 전" />
        <p className="mt-2 text-xs text-muted">모임 전날 오후 6시에 마감하고 바로 결과가 정해져요. 용병 수도 인원에 들어가요.</p>
      </section>

      <ErrorBox error={state.error} />
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? "저장 중…" : "저장"}
      </button>
      <p className="text-xs text-muted">이미 답이 달린 투표는 일정을 바꿔도 남아 있어요. 필요 없으면 그 모임에서 취소를 눌러 주세요.</p>
    </form>
  );
}

function SeriesFields({ slot, value }: { slot: MeetSlot; value?: MeetSeries }) {
  const [on, setOn] = useState(value?.is_active ?? false);
  const [first, setFirst] = useState(value?.first_on ?? "");
  const [time, setTime] = useState(value?.start_time ?? "");
  const [venue, setVenue] = useState(value?.venue ?? "");
  return (
    <section className="card p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{MEET_SLOTS[slot]}</h2>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={`${MEET_SLOTS[slot]} 켜기`}
          onClick={() => setOn(!on)}
          className={`h-8 w-14 rounded-full p-1 transition-colors ${on ? "bg-pitch" : "bg-line"}`}
        >
          <span className={`block h-6 w-6 rounded-full bg-white transition-transform ${on ? "translate-x-6" : ""}`} />
        </button>
      </div>
      <input type="hidden" name={`${slot}_on`} value={on ? "1" : "0"} />
      <div className={on ? "mt-3 space-y-3" : "hidden"}>
        <div className="grid grid-cols-[3fr_2fr] gap-2">
          <label className="block min-w-0">
            <span className="text-sm text-muted">첫 모임 날짜</span>
            <input
              type="date"
              name={`${slot}_first`}
              value={first}
              onChange={(e) => setFirst(e.target.value)}
              max="2100-12-31"
              className="input mt-1"
            />
          </label>
          <label className="block min-w-0">
            <span className="text-sm text-muted">시작</span>
            <input type="time" name={`${slot}_time`} value={time} onChange={(e) => setTime(e.target.value)} className="input mt-1" />
          </label>
        </div>
        <label className="block">
          <span className="text-sm text-muted">장소 (선택)</span>
          <input name={`${slot}_venue`} value={venue} onChange={(e) => setVenue(e.target.value)} maxLength={60} className="input mt-1" />
        </label>
        <p className="text-xs text-muted">이 날짜부터 2주마다 같은 요일에 모여요.</p>
      </div>
    </section>
  );
}

function NumberRow(props: {
  label: string;
  name: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
  suffix: string;
}) {
  const { label, name, value, onChange, min, max, suffix } = props;
  return (
    <div className="flex items-center gap-2">
      <span className="flex-1">{label}</span>
      <input type="hidden" name={name} value={value} />
      <button
        type="button"
        aria-label={`${label} 줄이기`}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        className="btn-ghost min-h-10 w-10 px-0 disabled:opacity-35"
      >
        −
      </button>
      <b className="w-7 text-center tabular-nums">{value}</b>
      <button
        type="button"
        aria-label={`${label} 늘리기`}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        className="btn-ghost min-h-10 w-10 px-0 disabled:opacity-35"
      >
        +
      </button>
      <span className="w-16 text-sm text-muted">{suffix}</span>
    </div>
  );
}
