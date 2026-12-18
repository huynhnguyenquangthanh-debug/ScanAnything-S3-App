import { useEffect, useId, useRef, useState } from 'react';
import {
  BatteryCharging,
  Clock,
  Copy,
  Download,
  Droplets,
  Gauge,
  Navigation,
  Radio,
  RefreshCw,
  Ruler,
  Satellite,
  Save,
  Send,
  ShieldCheck,
  Sun,
  Thermometer,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {
  formatCoord,
  formatDecimalVi,
  formatIsoDateTimeVi,
  formatTempVi,
} from '../data/formatters';
import {
  BusType,
  TagProtocol,
  type BusLogLine,
  type I2cDeviceEntry,
  type LoraStatus,
  type SavedTagRecord,
  type SensorSnapshot,
  type SpectrumData,
  type SpectrumHistoryEntry,
} from '../data/models';
import type { ModuleDefinition } from '../data/moduleCatalog';
import { STRINGS } from '../strings';
import { IrWaveformView } from './IrWaveformView';
import {
  LiquidGlassActionButton,
  LiquidGlassChip,
  LiquidGlassTextField,
  StatusPillBadge,
  ToggleSwitch,
} from './LiquidGlassComponents';
import { SpectrumChart } from './SpectrumChart';

const SUBGHZ_BANDS: Array<315 | 433 | 868> = [315, 433, 868];
const LORA_FREQS = [433.92, 868.1, 915.0];

const TAG_WORKBENCH_META: Record<
  TagProtocol,
  { buttonLabel: string; hint: string; badge: string }
> = {
  [TagProtocol.NFC]: {
    buttonLabel: 'Đọc thẻ NFC (13,56 MHz)',
    hint: 'Đưa thẻ NFC/MIFARE/NTAG lại gần ăng-ten RC522 hoặc PN532 rồi nhấn đọc.',
    badge: 'Chỉ đọc · Kiểm kê UID/NDEF',
  },
  [TagProtocol.RFID125]: {
    buttonLabel: 'Đọc thẻ RFID 125 kHz',
    hint: 'Đưa thẻ EM4100/TK4100 lại gần cuộn dây RDM6300 để lấy mã định danh.',
    badge: 'Chỉ đọc · LF 125 kHz',
  },
  [TagProtocol.IBUTTON]: {
    buttonLabel: 'Đọc khóa iButton (1-Wire)',
    hint: 'Chạm nhẹ đầu khóa DS1990A vào tiếp điểm 1-Wire để đọc mã ROM 64-bit.',
    badge: 'Chỉ đọc · ROM 64-bit',
  },
  [TagProtocol.IR]: {
    buttonLabel: 'Thu & giải mã tín hiệu IR',
    hint: 'Hướng điều khiển hồng ngoại vào mắt thu 38 kHz và bấm nút muốn giải mã.',
    badge: 'Thu & phát IR 38 kHz (điều khiển gia dụng)',
  },
};

const BUZZER_PRESETS = [
  { label: 'Bíp nhẹ', freq: 880, ms: 90, desc: '880 Hz · 90 ms' },
  { label: 'Xác nhận', freq: 1400, ms: 120, desc: '1400 Hz · 120 ms' },
  { label: 'Cảnh báo', freq: 2400, ms: 240, desc: '2400 Hz · 240 ms' },
];

interface ModuleWorkbenchModalProps {
  module: ModuleDefinition;
  available: boolean;
  loaded: boolean;
  demoMode: boolean;
  sensorSnapshot: SensorSnapshot;
  envTempHistory: number[];
  isLoadingSensors: boolean;
  i2cDevices: I2cDeviceEntry[];
  hasScannedI2c: boolean;
  isScanningI2c: boolean;
  nrfSpectrum: SpectrumData | null;
  nrfHistory?: SpectrumHistoryEntry[];
  nrfMaxHold?: number[];
  isScanningNrf: boolean;
  subGhzBand: 315 | 433 | 868;
  subGhzSpectrum: SpectrumData | null;
  subGhzHistory?: SpectrumHistoryEntry[];
  subGhzMaxHold?: number[];
  isScanningSubGhz: boolean;
  loraStatus: LoraStatus;
  isPingingLora: boolean;
  lastReadTag: SavedTagRecord | null;
  isScanningTag: boolean;
  isSendingIr?: boolean;
  busLogs: Record<BusType, BusLogLine[]>;
  isLoadingBusLogs: boolean;
  isBuzzing: boolean;
  canExportGpx: boolean;
  onRefreshSensors: () => void;
  onExportGpx: () => void;
  onScanI2c: () => void;
  onScanNrf24: () => void;
  onResetNrfMaxHold?: () => void;
  onScanSubGhz: (band?: 315 | 433 | 868) => void;
  onResetSubGhzMaxHold?: () => void;
  onPingLora: (freqMhz: number) => void;
  onScanTag: (protocol: TagProtocol) => void;
  onSaveTag: (record: SavedTagRecord) => void;
  onSendIr?: (record: SavedTagRecord) => void;
  onRefreshBusLogs: (bus: BusType) => void;
  onClearBusLogs: (bus: BusType) => void;
  onTestBuzzer: (freqHz: number, durationMs: number) => void;
  onNotify?: (message: string) => void;
  onClose: () => void;
}

export function ModuleWorkbenchModal({
  module,
  available,
  loaded,
  demoMode,
  sensorSnapshot,
  envTempHistory,
  isLoadingSensors,
  i2cDevices,
  hasScannedI2c,
  isScanningI2c,
  nrfSpectrum,
  nrfHistory = [],
  nrfMaxHold = [],
  isScanningNrf,
  subGhzBand,
  subGhzSpectrum,
  subGhzHistory = [],
  subGhzMaxHold = [],
  isScanningSubGhz,
  loraStatus,
  isPingingLora,
  lastReadTag,
  isScanningTag,
  isSendingIr = false,
  busLogs,
  isLoadingBusLogs,
  isBuzzing,
  canExportGpx,
  onRefreshSensors,
  onExportGpx,
  onScanI2c,
  onScanNrf24,
  onResetNrfMaxHold,
  onScanSubGhz,
  onResetSubGhzMaxHold,
  onPingLora,
  onScanTag,
  onSaveTag,
  onSendIr,
  onRefreshBusLogs,
  onClearBusLogs,
  onTestBuzzer,
  onNotify,
  onClose,
}: ModuleWorkbenchModalProps) {
  const Icon = module.icon;
  const [selectedLoraFreq, setSelectedLoraFreq] = useState<number>(
    loraStatus.frequencyMhz || 433.92
  );
  const [autoSweep, setAutoSweep] = useState(false);
  const [tagLabelDraft, setTagLabelDraft] = useState('');

  const activeTagProtocol: TagProtocol | null =
    module.workbench === 'tag_nfc'
      ? TagProtocol.NFC
      : module.workbench === 'tag_rfid125'
        ? TagProtocol.RFID125
        : module.workbench === 'tag_ibutton'
          ? TagProtocol.IBUTTON
          : module.workbench === 'tag_ir'
            ? TagProtocol.IR
            : null;

  const matchingTag =
    activeTagProtocol && lastReadTag && lastReadTag.protocol === activeTagProtocol
      ? lastReadTag
      : null;

  useEffect(() => {
    setTagLabelDraft(matchingTag ? matchingTag.label : '');
  }, [matchingTag]);

  useEffect(() => {
    setAutoSweep(false);
  }, [module.key]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const sweepStateRef = useRef({
    workbench: module.workbench,
    isScanningNrf,
    isScanningSubGhz,
    subGhzBand,
    onScanNrf24,
    onScanSubGhz,
  });
  sweepStateRef.current = {
    workbench: module.workbench,
    isScanningNrf,
    isScanningSubGhz,
    subGhzBand,
    onScanNrf24,
    onScanSubGhz,
  };

  useEffect(() => {
    if (!autoSweep) return;
    const timer = window.setInterval(() => {
      const s = sweepStateRef.current;
      if (s.workbench === 'nrf24' && !s.isScanningNrf) {
        s.onScanNrf24();
      } else if (s.workbench === 'cc1101' && !s.isScanningSubGhz) {
        s.onScanSubGhz(s.subGhzBand);
      }
    }, 1800);
    return () => window.clearInterval(timer);
  }, [autoSweep]);

  const statusBadge = !loaded
    ? { text: STRINGS.protocolsUnknown, tone: 'muted' as const }
    : available
      ? { text: STRINGS.protocolsReady, tone: 'strong' as const }
      : { text: STRINGS.protocolsWaiting, tone: 'medium' as const };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="workbench-modal-title"
      data-testid="module_workbench_modal"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-[520px] flex-col overflow-hidden rounded-[24px] border border-[#FF8200]/45 bg-gradient-to-b from-glass-dialog-top to-glass-dialog-bottom shadow-2xl shadow-black/75"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#FFF6E9]/10 px-5 pt-4 pb-3.5">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] border border-[#FF8200]/45 bg-[#FF8200]/16">
              <Icon className="h-5 w-5 text-sky-accent" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="workbench-modal-title"
                  className="truncate font-mono text-[16px] leading-[22px] font-bold text-ink-primary"
                >
                  {module.title}
                </h2>
                <StatusPillBadge text={statusBadge.text} tone={statusBadge.tone} />
              </div>
              <p className="mt-0.5 font-mono text-[11px] text-cyan-accent">{module.spec}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng công cụ mô-đun"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-white/10 hover:text-ink-primary"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex flex-1 flex-col gap-3.5 overflow-y-auto px-5 py-4">
          {loaded && !available && (
            <div className="rounded-[12px] border border-[#FFB020]/40 bg-[#FFB020]/10 px-3 py-2 font-sans text-[12px] leading-4 text-ink-primary">
              {demoMode
                ? 'Mô-đun đang ở trạng thái giả lập "Chờ gắn", bạn vẫn có thể nhấn thử các nút bên dưới để xem trước dữ liệu mẫu.'
                : 'Mạch chưa báo nhận mô-đun này qua /api/status. Hãy kiểm tra dây nối theo sơ đồ chân bên dưới rồi thử lại.'}
            </div>
          )}

          {module.workbench === 'gps' && (
            <GpsWorkbench
              snapshot={sensorSnapshot}
              isLoading={isLoadingSensors}
              canExportGpx={canExportGpx}
              onRefresh={onRefreshSensors}
              onExportGpx={onExportGpx}
            />
          )}

          {module.workbench === 'nrf24' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <LiquidGlassActionButton
                  text={isScanningNrf ? 'Đang quét phổ…' : 'Quét phổ 2.4 GHz'}
                  onClick={onScanNrf24}
                  icon={RefreshCw}
                  isLoading={isScanningNrf}
                  filled
                  tone="cyan"
                  className="flex-1"
                />
                <div className="flex items-center gap-2 rounded-[12px] border border-[#FFF6E9]/14 bg-glass-input px-3 py-2">
                  <span className="font-mono text-[11px] text-ink-secondary whitespace-nowrap">
                    Quét lặp
                  </span>
                  <ToggleSwitch
                    checked={autoSweep}
                    onChange={setAutoSweep}
                    ariaLabel="Bật hoặc tắt quét lặp phổ 2.4 GHz"
                  />
                </div>
              </div>
              <SpectrumChart
                data={nrfSpectrum}
                maxHold={nrfMaxHold}
                history={nrfHistory}
                onResetMaxHold={onResetNrfMaxHold}
                emptyHint="Nhấn Quét phổ 2.4 GHz để đo mức nhiễu 126 kênh (2400–2525 MHz)."
              />
            </div>
          )}

          {module.workbench === 'cc1101' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-1.5 text-signal-strong">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="font-mono text-[11px] font-semibold">
                  Chế độ chỉ thu · Phân tích phổ
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {SUBGHZ_BANDS.map((band) => (
                    <LiquidGlassChip
                      key={band}
                      label={`${band} MHz`}
                      selected={subGhzBand === band}
                      onClick={() => onScanSubGhz(band)}
                    />
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <LiquidGlassActionButton
                  text={isScanningSubGhz ? 'Đang đo RSSI…' : `Quét RSSI ${subGhzBand} MHz`}
                  onClick={() => onScanSubGhz(subGhzBand)}
                  icon={Radio}
                  isLoading={isScanningSubGhz}
                  filled
                  tone="cyan"
                  className="flex-1"
                />
                <div className="flex items-center gap-2 rounded-[12px] border border-[#FFF6E9]/14 bg-glass-input px-3 py-2">
                  <span className="font-mono text-[11px] text-ink-secondary whitespace-nowrap">
                    Quét lặp
                  </span>
                  <ToggleSwitch
                    checked={autoSweep}
                    onChange={setAutoSweep}
                    ariaLabel="Bật hoặc tắt quét lặp Sub-GHz"
                  />
                </div>
              </div>
              <SpectrumChart
                data={subGhzSpectrum}
                maxHold={subGhzMaxHold}
                history={subGhzHistory}
                onResetMaxHold={onResetSubGhzMaxHold}
                emptyHint="Chọn băng tần 315 / 433 / 868 MHz và nhấn Quét RSSI để quan sát nhiễu nền (chỉ thu)."
              />
            </div>
          )}

          {module.workbench === 'lora' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {LORA_FREQS.map((freq) => (
                  <LiquidGlassChip
                    key={freq}
                    label={`${freq} MHz`}
                    selected={Math.abs(selectedLoraFreq - freq) < 0.01}
                    onClick={() => setSelectedLoraFreq(freq)}
                  />
                ))}
              </div>
              <LiquidGlassActionButton
                text={isPingingLora ? 'Đang gửi Ping…' : `Gửi Ping kiểm tra (${selectedLoraFreq} MHz)`}
                onClick={() => onPingLora(selectedLoraFreq)}
                icon={Radio}
                isLoading={isPingingLora}
                filled
                tone="cyan"
                className="w-full"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <MiniMetric
                  label="RSSI nhận"
                  value={loraStatus.rssiDbm !== null ? `${formatDecimalVi(loraStatus.rssiDbm, 1)} dBm` : '—'}
                />
                <MiniMetric
                  label="SNR"
                  value={loraStatus.snrDb !== null ? `${formatDecimalVi(loraStatus.snrDb, 1)} dB` : '—'}
                />
                <MiniMetric
                  label="Nhiễu nền"
                  value={
                    loraStatus.noiseFloorDbm !== null
                      ? `${formatDecimalVi(loraStatus.noiseFloorDbm, 1)} dBm`
                      : '—'
                  }
                />
                <MiniMetric
                  label="Độ trễ (RTT)"
                  value={loraStatus.lastPingMs !== null ? `${Math.round(loraStatus.lastPingMs)} ms` : '—'}
                />
              </div>
              <div className="rounded-[12px] border border-[#FFF6E9]/12 bg-glass-input px-3 py-2.5">
                <p className="font-mono text-[10.5px] text-ink-muted">Phản hồi gần nhất</p>
                <p className="mt-0.5 font-mono text-[12px] text-ink-primary break-words">
                  {loraStatus.lastMessage ?? 'Chưa gửi gói ping nào.'}
                </p>
                {loraStatus.updatedAt && (
                  <p className="mt-1 font-mono text-[10px] text-ink-muted tabular-nums">
                    {formatIsoDateTimeVi(loraStatus.updatedAt)}
                  </p>
                )}
              </div>
            </div>
          )}

          {module.workbench === 'i2c' && (
            <div className="flex flex-col gap-3">
              <LiquidGlassActionButton
                text={isScanningI2c ? 'Đang quét bus I2C…' : 'Quét bus I2C (0x03–0x77)'}
                onClick={onScanI2c}
                icon={RefreshCw}
                isLoading={isScanningI2c}
                filled
                tone="cyan"
                className="w-full"
              />
              {!hasScannedI2c ? (
                <div className="rounded-[12px] border border-dashed border-[#FFF6E9]/18 bg-glass-input px-4 py-6 text-center font-mono text-[12px] text-ink-secondary">
                  Nhấn nút trên để dò các địa chỉ I2C đang nối trên chân SDA/SCL.
                </div>
              ) : i2cDevices.length === 0 ? (
                <div className="rounded-[12px] border border-[#FFF6E9]/14 bg-glass-input px-4 py-5 text-center font-sans text-[12.5px] text-ink-secondary">
                  Không tìm thấy thiết bị I2C nào. Hãy kiểm tra nguồn 3V3 và điện trở kéo lên (pull-up).
                </div>
              ) : (
                <div className="overflow-hidden rounded-[12px] border border-[#FFF6E9]/14 bg-glass-input">
                  <div className="border-b border-[#FFF6E9]/10 px-3 py-2 font-mono text-[11px] font-semibold text-ink-secondary">
                    {`Tìm thấy ${i2cDevices.length} địa chỉ I2C`}
                  </div>
                  <ul className="divide-y divide-[#FFF6E9]/8">
                    {i2cDevices.map((dev) => (
                      <li
                        key={dev.addressHex}
                        className="flex items-center justify-between gap-3 px-3 py-2"
                      >
                        <span className="rounded-[6px] border border-[#FF8200]/40 bg-[#FF8200]/14 px-2 py-0.5 font-mono text-[12px] font-bold text-sky-accent tabular-nums">
                          {dev.addressHex}
                        </span>
                        <span className="min-w-0 flex-1 text-right font-sans text-[12.5px] text-ink-primary">
                          {dev.likelyDevice}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {activeTagProtocol && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-1.5 text-signal-strong">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="font-mono text-[11px] font-semibold">
                  {TAG_WORKBENCH_META[activeTagProtocol].badge}
                </span>
              </div>
              <p className="font-sans text-[12.5px] leading-4 text-ink-secondary">
                {TAG_WORKBENCH_META[activeTagProtocol].hint}
              </p>
              <LiquidGlassActionButton
                text={isScanningTag ? 'Đang đọc…' : TAG_WORKBENCH_META[activeTagProtocol].buttonLabel}
                onClick={() => onScanTag(activeTagProtocol)}
                icon={RefreshCw}
                isLoading={isScanningTag}
                filled
                tone="cyan"
                className="w-full"
                testId="workbench_scan_tag_button"
              />
              {matchingTag ? (
                <div className="rounded-[14px] border border-[#FF8200]/35 bg-glass-input p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-[10.5px] text-ink-muted uppercase">
                      Mã vừa đọc ({matchingTag.protocol})
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard
                          .writeText(matchingTag.uid)
                          .then(() => onNotify?.(`Đã sao chép mã: ${matchingTag.uid}`))
                          .catch(() => onNotify?.('Không thể truy cập bộ nhớ tạm.'));
                      }}
                      className="inline-flex min-h-[26px] items-center gap-1 rounded-[7px] border border-[#FFF6E9]/18 bg-white/[0.04] px-2 font-mono text-[10px] font-medium text-cyan-accent transition-colors hover:border-[#FF8200]/50"
                    >
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      <span>Chép mã</span>
                    </button>
                  </div>
                  <p className="mt-1 font-mono text-[15px] font-bold text-sky-accent break-all tabular-nums">
                    {matchingTag.uid}
                  </p>
                  <p className="mt-1 font-sans text-[12px] leading-4 text-ink-secondary">
                    {matchingTag.details}
                  </p>

                  {matchingTag.ndefUri && (
                    <div className="mt-2.5 flex items-center justify-between gap-2 rounded-[9px] border border-[#FFC98A]/30 bg-black/30 px-2.5 py-1.5">
                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-[9.5px] text-ink-muted">Liên kết NDEF</p>
                        <p className="truncate font-mono text-[11px] text-violet-accent select-all">
                          {matchingTag.ndefUri}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!matchingTag.ndefUri) return;
                          void navigator.clipboard
                            .writeText(matchingTag.ndefUri)
                            .then(() => onNotify?.('Đã sao chép liên kết NDEF.'))
                            .catch(() => onNotify?.('Không thể truy cập bộ nhớ tạm.'));
                        }}
                        aria-label="Sao chép liên kết NDEF"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-cyan-accent hover:bg-white/10"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}

                  {activeTagProtocol === TagProtocol.IR &&
                    matchingTag.rawTimingsUs &&
                    matchingTag.rawTimingsUs.length > 0 && (
                      <div className="mt-2.5">
                        <IrWaveformView tag={matchingTag} onNotify={onNotify} />
                      </div>
                    )}

                  <div className="mt-3">
                    <label
                      htmlFor="tag-label-input"
                      className="block font-mono text-[11px] font-medium text-ink-secondary"
                    >
                      Tên gợi nhớ khi lưu
                    </label>
                    <LiquidGlassTextField
                      id="tag-label-input"
                      value={tagLabelDraft}
                      onChange={(v) => setTagLabelDraft(v.slice(0, 48))}
                      placeholder="Ví dụ: Thẻ thang máy tầng 5"
                      maxLength={48}
                      className="mt-1 w-full"
                    />
                  </div>
                  <div className="mt-2.5 flex flex-col gap-2">
                    <LiquidGlassActionButton
                      text="Lưu vào Thư viện"
                      onClick={() =>
                        onSaveTag({
                          ...matchingTag,
                          label: tagLabelDraft.trim() || matchingTag.label,
                          savedAt: new Date().toISOString(),
                        })
                      }
                      icon={Save}
                      filled
                      tone="violet"
                      className="w-full"
                      testId="workbench_save_tag_button"
                    />
                    {activeTagProtocol === TagProtocol.IR && onSendIr && (
                      <>
                        <LiquidGlassActionButton
                          text={isSendingIr ? 'Đang phát IR…' : 'Phát thử lệnh IR (38 kHz)'}
                          onClick={() =>
                            onSendIr({
                              ...matchingTag,
                              label: tagLabelDraft.trim() || matchingTag.label,
                            })
                          }
                          icon={Send}
                          isLoading={isSendingIr}
                          filled={false}
                          tone="cyan"
                          className="w-full"
                          testId="workbench_send_ir_button"
                        />
                        <p className="font-sans text-[10.5px] leading-[14px] text-ink-muted">
                          Chỉ dùng cho thiết bị hồng ngoại tầm nhìn thẳng (TV, quạt, điều hòa).
                        </p>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-[12px] border border-dashed border-[#FFF6E9]/18 bg-glass-input px-4 py-5 text-center font-mono text-[11.5px] text-ink-muted">
                  Chưa có bản ghi nào được đọc trong phiên này.
                </div>
              )}
            </div>
          )}

          {(module.workbench === 'bus_uart' || module.workbench === 'bus_can') && (
            <BusMonitorWorkbench
              bus={module.workbench === 'bus_can' ? BusType.CAN : BusType.UART}
              lines={busLogs[module.workbench === 'bus_can' ? BusType.CAN : BusType.UART]}
              isLoading={isLoadingBusLogs}
              onRefresh={() =>
                onRefreshBusLogs(module.workbench === 'bus_can' ? BusType.CAN : BusType.UART)
              }
              onClear={() =>
                onClearBusLogs(module.workbench === 'bus_can' ? BusType.CAN : BusType.UART)
              }
            />
          )}

          {module.workbench === 'sensors_env' && (
            <EnvSensorWorkbench
              snapshot={sensorSnapshot}
              tempHistory={envTempHistory}
              isLoading={isLoadingSensors}
              onRefresh={onRefreshSensors}
            />
          )}

          {module.workbench === 'sensors_power' && (
            <PowerSensorWorkbench
              snapshot={sensorSnapshot}
              isLoading={isLoadingSensors}
              onRefresh={onRefreshSensors}
            />
          )}

          {module.workbench === 'sensors_aux' && (
            <AuxSensorWorkbench
              snapshot={sensorSnapshot}
              isLoading={isLoadingSensors}
              onRefresh={onRefreshSensors}
            />
          )}

          {module.workbench === 'buzzer' && (
            <div className="flex flex-col gap-3">
              <p className="font-sans text-[12.5px] leading-4 text-ink-secondary">
                {demoMode
                  ? 'Đang ở chế độ mẫu: âm thử nghiệm sẽ phát trực tiếp qua loa trình duyệt.'
                  : 'Gửi lệnh PWM ngắn tới còi buzzer hoặc mô-tơ rung trên mạch ESP32-S3 qua /api/buzzer.'}
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {BUZZER_PRESETS.map((preset) => (
                  <button
                    key={preset.freq}
                    type="button"
                    disabled={isBuzzing}
                    onClick={() => onTestBuzzer(preset.freq, preset.ms)}
                    className="flex flex-col items-center justify-center gap-1 rounded-[14px] border border-[#FF8200]/35 bg-[#FF8200]/12 px-3 py-3 text-center transition-colors hover:bg-[#FF8200]/22 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Volume2 className="h-5 w-5 text-sky-accent" aria-hidden="true" />
                    <span className="font-mono text-[12.5px] font-bold text-ink-primary">
                      {preset.label}
                    </span>
                    <span className="font-mono text-[10px] text-ink-muted tabular-nums">
                      {preset.desc}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {module.workbench === 'info' && (
            <div className="rounded-[14px] border border-[#FFF6E9]/14 bg-glass-input p-3.5">
              <p className="font-sans text-[13px] leading-5 text-ink-primary">{module.description}</p>
              <p className="mt-2 font-sans text-[12px] leading-4 text-ink-secondary">
                Mô-đun này được điều khiển và báo trạng thái trực tiếp bởi firmware trên ESP32-S3.
                Nhấn "Kiểm tra lại" ở màn hình Giao thức sau khi gắn hoặc rút phần cứng.
              </p>
            </div>
          )}

          {/* Wiring & Endpoint footer */}
          <div className="rounded-[12px] border border-[#FFF6E9]/12 bg-[#0E0E0E]/85 px-3.5 py-2.5 font-mono text-[11px] leading-[17px] text-ink-secondary">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong className="text-ink-primary">Bus:</strong> {module.bus}
              </span>
              <span className="text-cyan-accent">{module.endpoint}</span>
            </div>
            <p className="mt-1 break-words text-ink-muted">
              <strong className="text-ink-secondary">Chân gợi ý:</strong> {module.pinout}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[12px] border border-[#FFF6E9]/12 bg-glass-input px-3 py-2.5">
      <p className="font-mono text-[10.5px] text-ink-muted">{label}</p>
      <p className="mt-0.5 truncate font-mono text-[14px] font-bold text-ink-primary tabular-nums">
        {value}
      </p>
    </div>
  );
}

function GpsWorkbench({
  snapshot,
  isLoading,
  canExportGpx,
  onRefresh,
  onExportGpx,
}: {
  snapshot: SensorSnapshot;
  isLoading: boolean;
  canExportGpx: boolean;
  onRefresh: () => void;
  onExportGpx: () => void;
}) {
  const { gps } = snapshot;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[#FFF6E9]/12 bg-glass-input px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Satellite className="h-5 w-5 text-cyan-accent" aria-hidden="true" />
          <span className="font-mono text-[12.5px] font-semibold text-ink-primary">
            {gps.hasFix ? `Đã khóa vị trí · ${gps.satellites} vệ tinh` : 'Đang tìm vệ tinh…'}
          </span>
        </div>
        <StatusPillBadge
          text={gps.hasFix ? 'FIX OK' : 'NO FIX'}
          tone={gps.hasFix ? 'strong' : 'medium'}
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <MiniMetric label="Vĩ độ (Lat)" value={formatCoord(gps.lat)} />
        <MiniMetric label="Kinh độ (Lon)" value={formatCoord(gps.lon)} />
        <MiniMetric
          label="Độ cao"
          value={gps.altitudeM !== null ? `${formatDecimalVi(gps.altitudeM, 1)} m` : '—'}
        />
        <MiniMetric
          label="Tốc độ"
          value={gps.speedKmh !== null ? `${formatDecimalVi(gps.speedKmh, 1)} km/h` : '—'}
        />
        <MiniMetric label="Số vệ tinh" value={String(gps.satellites)} />
        <MiniMetric label="HDOP" value={formatDecimalVi(gps.hdop, 2)} />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <LiquidGlassActionButton
          text="Làm mới GPS"
          onClick={onRefresh}
          icon={Navigation}
          isLoading={isLoading}
          filled
          tone="cyan"
          className="w-full"
        />
        <LiquidGlassActionButton
          text="Xuất GPX"
          onClick={onExportGpx}
          icon={Download}
          enabled={canExportGpx && gps.hasFix}
          filled={false}
          tone="violet"
          className="w-full"
        />
      </div>
    </div>
  );
}

function BusMonitorWorkbench({
  bus,
  lines,
  isLoading,
  onRefresh,
  onClear,
}: {
  bus: BusType;
  lines: BusLogLine[];
  isLoading: boolean;
  onRefresh: () => void;
  onClear: () => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-1.5 text-signal-strong">
        <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="font-mono text-[11px] font-semibold">
          {bus === BusType.CAN
            ? 'Giám sát khung CAN chỉ đọc (không phát khung)'
            : 'Giám sát UART / RS485 chỉ đọc'}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <LiquidGlassActionButton
          text={isLoading ? 'Đang đọc…' : 'Đọc log mới'}
          onClick={onRefresh}
          icon={RefreshCw}
          isLoading={isLoading}
          filled
          tone="cyan"
          className="w-full"
        />
        <LiquidGlassActionButton
          text="Xóa màn hình"
          onClick={onClear}
          icon={Trash2}
          enabled={lines.length > 0}
          filled={false}
          tone="muted"
          className="w-full"
        />
      </div>
      <div className="max-h-[240px] min-h-[140px] overflow-y-auto rounded-[12px] border border-[#FFF6E9]/14 bg-[#090A0C] p-3 font-mono text-[11px] leading-[17px] tabular-nums">
        {lines.length === 0 ? (
          <p className="text-ink-muted">Chưa có khung dữ liệu. Nhấn Đọc log mới để lấy mẫu.</p>
        ) : (
          lines.map((line) => (
            <div key={line.id} className="flex gap-2 py-0.5 break-all">
              <span className="shrink-0 text-ink-muted">[{line.timestamp}]</span>
              <span className="shrink-0 font-semibold text-cyan-accent">{line.channel}</span>
              <span className="text-ink-primary">{line.payload}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function EnvSensorWorkbench({
  snapshot,
  tempHistory,
  isLoading,
  onRefresh,
}: {
  snapshot: SensorSnapshot;
  tempHistory: number[];
  isLoading: boolean;
  onRefresh: () => void;
}) {
  const sparkId = useId();
  const { env } = snapshot;

  const sparkPoints = (() => {
    if (tempHistory.length < 2) return '';
    const min = Math.min(...tempHistory) - 0.5;
    const max = Math.max(...tempHistory) + 0.5;
    const span = Math.max(0.5, max - min);
    return tempHistory
      .map((t, i) => {
        const x = (i / (tempHistory.length - 1)) * 280;
        const y = 48 - ((t - min) / span) * 40;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  })();

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-[12px] border border-[#FFF6E9]/12 bg-glass-input p-3">
          <Thermometer className="h-4 w-4 text-signal-medium" aria-hidden="true" />
          <p className="mt-1 font-mono text-[10px] text-ink-muted">Nhiệt độ</p>
          <p className="font-mono text-[14px] font-bold text-ink-primary tabular-nums">
            {formatTempVi(env.temperatureC)}
          </p>
        </div>
        <div className="rounded-[12px] border border-[#FFF6E9]/12 bg-glass-input p-3">
          <Droplets className="h-4 w-4 text-cyan-accent" aria-hidden="true" />
          <p className="mt-1 font-mono text-[10px] text-ink-muted">Độ ẩm</p>
          <p className="font-mono text-[14px] font-bold text-ink-primary tabular-nums">
            {env.humidityPct !== null ? `${formatDecimalVi(env.humidityPct, 1)} %` : '—'}
          </p>
        </div>
        <div className="rounded-[12px] border border-[#FFF6E9]/12 bg-glass-input p-3">
          <Gauge className="h-4 w-4 text-violet-accent" aria-hidden="true" />
          <p className="mt-1 font-mono text-[10px] text-ink-muted">Áp suất</p>
          <p className="font-mono text-[14px] font-bold text-ink-primary tabular-nums">
            {env.pressureHpa !== null ? `${formatDecimalVi(env.pressureHpa, 1)} hPa` : '—'}
          </p>
        </div>
      </div>

      {sparkPoints && (
        <div className="rounded-[12px] border border-[#FFF6E9]/12 bg-glass-input px-3 py-2">
          <div className="flex items-center justify-between font-mono text-[10px] text-ink-muted">
            <span>Xu hướng nhiệt độ gần đây</span>
            <span className="tabular-nums">{`${tempHistory.length} mẫu`}</span>
          </div>
          <svg viewBox="0 0 280 56" className="mt-1 h-[56px] w-full" aria-hidden="true">
            <defs>
              <linearGradient id={sparkId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FFB020" />
                <stop offset="100%" stopColor="#FF8200" />
              </linearGradient>
            </defs>
            <polyline
              fill="none"
              stroke={`url(#${sparkId})`}
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              points={sparkPoints}
            />
          </svg>
        </div>
      )}

      <LiquidGlassActionButton
        text="Làm mới cảm biến"
        onClick={onRefresh}
        icon={RefreshCw}
        isLoading={isLoading}
        filled
        tone="cyan"
        className="w-full"
      />
    </div>
  );
}

function PowerSensorWorkbench({
  snapshot,
  isLoading,
  onRefresh,
}: {
  snapshot: SensorSnapshot;
  isLoading: boolean;
  onRefresh: () => void;
}) {
  const { power } = snapshot;
  const pct =
    power.batteryPct !== null ? Math.max(0, Math.min(100, Math.round(power.batteryPct))) : null;
  const barColor =
    pct === null ? '#9A8A72' : pct <= 20 ? '#FF5A4E' : pct <= 45 ? '#FFB020' : '#7BD88F';

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-[12px] border border-[#FFF6E9]/12 bg-glass-input p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[12px] font-semibold text-ink-primary">
            <BatteryCharging className="h-4 w-4 text-signal-strong" aria-hidden="true" />
            <span>Mức pin LiPo ước tính</span>
          </span>
          <span className="font-mono text-[15px] font-bold text-ink-primary tabular-nums">
            {pct !== null ? `${pct}%` : '—'}
          </span>
        </div>
        <svg
          viewBox="0 0 100 10"
          preserveAspectRatio="none"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct ?? 0}
          className="mt-2 h-2.5 w-full overflow-hidden rounded-full"
        >
          <rect x="0" y="0" width="100" height="10" rx="5" fill="#1F2227" />
          <rect x="0" y="0" width={pct ?? 0} height="10" rx="5" fill={barColor} />
        </svg>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <MiniMetric
          label="Điện áp"
          value={power.voltageV !== null ? `${formatDecimalVi(power.voltageV, 2)} V` : '—'}
        />
        <MiniMetric
          label="Dòng điện"
          value={power.currentMa !== null ? `${formatDecimalVi(power.currentMa, 1)} mA` : '—'}
        />
        <MiniMetric
          label="Công suất"
          value={power.powerMw !== null ? `${formatDecimalVi(power.powerMw, 0)} mW` : '—'}
        />
      </div>

      <LiquidGlassActionButton
        text="Đo lại nguồn"
        onClick={onRefresh}
        icon={RefreshCw}
        isLoading={isLoading}
        filled
        tone="cyan"
        className="w-full"
      />
    </div>
  );
}

function AuxSensorWorkbench({
  snapshot,
  isLoading,
  onRefresh,
}: {
  snapshot: SensorSnapshot;
  isLoading: boolean;
  onRefresh: () => void;
}) {
  const { aux } = snapshot;
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-[12px] border border-[#FFF6E9]/12 bg-glass-input p-3">
          <Sun className="h-4 w-4 text-cyan-accent" aria-hidden="true" />
          <p className="mt-1 font-mono text-[10.5px] text-ink-muted">Độ rọi (BH1750)</p>
          <p className="font-mono text-[15px] font-bold text-ink-primary tabular-nums">
            {aux.lux !== null ? `${formatDecimalVi(aux.lux, 0)} lx` : '—'}
          </p>
        </div>
        <div className="rounded-[12px] border border-[#FFF6E9]/12 bg-glass-input p-3">
          <Ruler className="h-4 w-4 text-violet-accent" aria-hidden="true" />
          <p className="mt-1 font-mono text-[10.5px] text-ink-muted">Khoảng cách (VL53L0X)</p>
          <p className="font-mono text-[15px] font-bold text-ink-primary tabular-nums">
            {aux.distanceMm !== null ? `${formatDecimalVi(aux.distanceMm, 0)} mm` : '—'}
          </p>
        </div>
      </div>

      <div className="rounded-[12px] border border-[#FFF6E9]/12 bg-glass-input p-3">
        <div className="flex items-center gap-1.5">
          <Clock className="h-4 w-4 text-sky-accent" aria-hidden="true" />
          <p className="font-mono text-[10.5px] text-ink-muted">Đồng hồ thực RTC (DS3231)</p>
        </div>
        <p className="mt-1 font-mono text-[14px] font-bold text-ink-primary tabular-nums">
          {formatIsoDateTimeVi(aux.rtcIso)}
        </p>
      </div>

      <LiquidGlassActionButton
        text="Làm mới cảm biến"
        onClick={onRefresh}
        icon={RefreshCw}
        isLoading={isLoading}
        filled
        tone="cyan"
        className="w-full"
      />
    </div>
  );
}
