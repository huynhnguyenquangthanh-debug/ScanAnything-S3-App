import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bluetooth,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Copy,
  CopyPlus,
  Cpu,
  Download,
  GitCompareArrows,
  History,
  MapPin,
  Nfc,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  TriangleAlert,
  Upload,
  Wifi,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { IrWaveformView } from '../components/IrWaveformView';
import {
  LiquidGlassActionButton,
  LiquidGlassCard,
  LiquidGlassChip,
  LiquidGlassErrorBanner,
  LiquidGlassTextField,
  LiquidGlassTopHeader,
} from '../components/LiquidGlassComponents';
import { computeSessionDiff, formatCoord, formatIsoDateTimeVi } from '../data/formatters';
import {
  ScanMode,
  TagProtocol,
  type DeviceAlias,
  type SavedTagRecord,
  type ScanSessionSnapshot,
} from '../data/models';
import { resolveVendor } from '../data/vendorLookup';
import type { MainUiState } from '../state/useScanAnythingStore';
import { STRINGS } from '../strings';

type LibraryTab = 'aliases' | 'tags' | 'history';

const TAG_FILTERS: Array<{ value: 'ALL' | TagProtocol; label: string }> = [
  { value: 'ALL', label: 'Tất cả' },
  { value: TagProtocol.NFC, label: 'NFC' },
  { value: TagProtocol.RFID125, label: '125 kHz' },
  { value: TagProtocol.IBUTTON, label: 'iButton' },
  { value: TagProtocol.IR, label: 'IR' },
];

const PROTOCOL_BADGE_CLASS: Record<TagProtocol, string> = {
  [TagProtocol.NFC]: 'border-[#FFC98A]/45 bg-[#FFC98A]/14 text-[#FFC98A]',
  [TagProtocol.RFID125]: 'border-[#FF9E2C]/45 bg-[#FF9E2C]/14 text-[#FF9E2C]',
  [TagProtocol.IBUTTON]: 'border-[#7BD88F]/45 bg-[#7BD88F]/14 text-[#7BD88F]',
  [TagProtocol.IR]: 'border-[#FF5A4E]/45 bg-[#FF5A4E]/14 text-[#FF5A4E]',
};

type PendingDelete =
  | { kind: 'alias'; item: DeviceAlias }
  | { kind: 'tag'; item: SavedTagRecord }
  | { kind: 'session'; item: ScanSessionSnapshot };

interface LibraryScreenProps {
  state: MainUiState;
  filteredAliases: DeviceAlias[];
  onSearchChange: (query: string) => void;
  onRefresh: () => void;
  onAddClick: () => void;
  onEditClick: (alias: DeviceAlias) => void;
  onDeleteConfirm: (alias: DeviceAlias) => void;
  onExportAliasesJson: () => void;
  onImportAliasesJson: (file: File | null) => void;
  onUpdateTag: (record: SavedTagRecord) => void;
  onDuplicateTag: (record: SavedTagRecord) => void;
  onExportTagsJson: () => void;
  onImportTagsJson: (file: File | null) => void;
  onSendIrTag: (record: SavedTagRecord) => void;
  onDeleteTag: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onExportSessionCsv: (session: ScanSessionSnapshot) => void;
  onExportSessionGpx: (session: ScanSessionSnapshot) => void;
  onNotify: (message: string) => void;
  onOpenProtocolsTab: () => void;
  onOpenSystemTab: () => void;
  onDismissError: () => void;
}

export function LibraryScreen({
  state,
  filteredAliases,
  onSearchChange,
  onRefresh,
  onAddClick,
  onEditClick,
  onDeleteConfirm,
  onExportAliasesJson,
  onImportAliasesJson,
  onUpdateTag,
  onDuplicateTag,
  onExportTagsJson,
  onImportTagsJson,
  onSendIrTag,
  onDeleteTag,
  onDeleteSession,
  onExportSessionCsv,
  onExportSessionGpx,
  onNotify,
  onOpenProtocolsTab,
  onOpenSystemTab,
  onDismissError,
}: LibraryScreenProps) {
  const [activeTab, setActiveTab] = useState<LibraryTab>('aliases');
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [pendingIrSend, setPendingIrSend] = useState<SavedTagRecord | null>(null);
  const [editingTag, setEditingTag] = useState<SavedTagRecord | null>(null);
  const [tagFilter, setTagFilter] = useState<'ALL' | TagProtocol>('ALL');
  const [tagQuery, setTagQuery] = useState('');
  const [expandedWaveforms, setExpandedWaveforms] = useState<Record<string, boolean>>({});
  const [expandedSessions, setExpandedSessions] = useState<Record<string, boolean>>({});
  const [showDiff, setShowDiff] = useState(false);
  const [diffBaseId, setDiffBaseId] = useState('');
  const [diffCompareId, setDiffCompareId] = useState('');
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const tagImportInputRef = useRef<HTMLInputElement | null>(null);

  const filteredTags = useMemo(() => {
    const q = tagQuery.trim().toLowerCase();
    return state.savedTags.filter((tag) => {
      if (tagFilter !== 'ALL' && tag.protocol !== tagFilter) return false;
      if (q.length === 0) return true;
      return (
        tag.label.toLowerCase().includes(q) ||
        tag.uid.toLowerCase().includes(q) ||
        tag.details.toLowerCase().includes(q)
      );
    });
  }, [state.savedTags, tagFilter, tagQuery]);

  const handleCopyUid = async (uid: string) => {
    try {
      await navigator.clipboard.writeText(uid);
      onNotify(`Đã sao chép mã: ${uid}`);
    } catch {
      onNotify('Trình duyệt không cho phép sao chép tự động.');
    }
  };

  const confirmDialogProps = (() => {
    if (!pendingDelete) return null;
    if (pendingDelete.kind === 'alias') {
      return {
        title: STRINGS.libraryDeleteTitle,
        body: STRINGS.libraryDeleteBody(pendingDelete.item.name, pendingDelete.item.mac),
        confirmLabel: STRINGS.libraryDeleteConfirm,
        onConfirm: () => onDeleteConfirm(pendingDelete.item),
      };
    }
    if (pendingDelete.kind === 'tag') {
      return {
        title: 'Xóa bản ghi thẻ/mã?',
        body: `Bạn muốn xóa "${pendingDelete.item.label}" (${pendingDelete.item.uid}) khỏi Thư viện?`,
        confirmLabel: 'Xóa bỏ',
        onConfirm: () => onDeleteTag(pendingDelete.item.id),
      };
    }
    return {
      title: 'Xóa phiên quét đã lưu?',
      body: `Bạn muốn xóa phiên "${pendingDelete.item.note}" khỏi lịch sử trình duyệt?`,
      confirmLabel: 'Xóa bỏ',
      onConfirm: () => onDeleteSession(pendingDelete.item.id),
    };
  })();

  return (
    <div className="flex w-full flex-col gap-3">
      {confirmDialogProps && (
        <ConfirmDialog
          title={confirmDialogProps.title}
          body={confirmDialogProps.body}
          confirmLabel={confirmDialogProps.confirmLabel}
          onDismiss={() => setPendingDelete(null)}
          onConfirm={() => {
            const action = confirmDialogProps.onConfirm;
            setPendingDelete(null);
            action();
          }}
        />
      )}

      {pendingIrSend && (
        <ConfirmDialog
          title="Phát lệnh hồng ngoại (IR)?"
          body={`Gửi mã "${pendingIrSend.label}" (${pendingIrSend.uid}) ở tần số 38 kHz tới thiết bị gia dụng tầm nhìn thẳng (TV, quạt, điều hòa).`}
          confirmLabel="Phát IR"
          onDismiss={() => setPendingIrSend(null)}
          onConfirm={() => {
            const record = pendingIrSend;
            setPendingIrSend(null);
            onSendIrTag(record);
          }}
        />
      )}

      {editingTag && (
        <EditTagDialog
          tag={editingTag}
          onDismiss={() => setEditingTag(null)}
          onSave={(updated) => {
            setEditingTag(null);
            onUpdateTag(updated);
          }}
        />
      )}

      <input
        ref={importInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => {
          const picked = e.target.files?.[0] ?? null;
          onImportAliasesJson(picked);
          e.target.value = '';
        }}
      />

      <input
        ref={tagImportInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => {
          const picked = e.target.files?.[0] ?? null;
          onImportTagsJson(picked);
          e.target.value = '';
        }}
      />

      <LiquidGlassTopHeader
        title={STRINGS.libraryTitle}
        subtitle={STRINGS.librarySubtitle}
        connectionState={state.connectionState}
        batteryPct={state.sensorSnapshot.loaded ? state.sensorSnapshot.power.batteryPct : null}
        gpsHasFix={state.sensorSnapshot.gps.hasFix}
        gpsSatellites={state.sensorSnapshot.gps.satellites}
        onStatusClick={onOpenSystemTab}
      />

      <LiquidGlassErrorBanner error={state.activeError} onDismiss={onDismissError} />

      {/* Segmented sub-tabs */}
      <div
        role="tablist"
        aria-label="Phân mục thư viện"
        className="grid grid-cols-3 gap-1 rounded-[14px] border border-[#FFF6E9]/16 bg-glass-input p-1"
      >
        <SubTabButton
          selected={activeTab === 'aliases'}
          label={`Thiết bị (${state.aliases.length})`}
          icon={Bookmark}
          onClick={() => setActiveTab('aliases')}
          testId="library_tab_aliases"
        />
        <SubTabButton
          selected={activeTab === 'tags'}
          label={`Thẻ & Mã (${state.savedTags.length})`}
          icon={Nfc}
          onClick={() => setActiveTab('tags')}
          testId="library_tab_tags"
        />
        <SubTabButton
          selected={activeTab === 'history'}
          label={`Lịch sử (${state.scanHistory.length})`}
          icon={History}
          onClick={() => setActiveTab('history')}
          testId="library_tab_history"
        />
      </div>

      {/* Sub-tab 1: MAC Aliases */}
      {activeTab === 'aliases' && (
        <>
          <div className="flex items-center gap-2.5">
            <LiquidGlassActionButton
              text={STRINGS.libraryAdd}
              onClick={onAddClick}
              icon={Plus}
              filled
              tone="cyan"
              className="flex-1"
              testId="library_add_button"
            />
            <LiquidGlassActionButton
              text={STRINGS.libraryRefresh}
              onClick={onRefresh}
              icon={RefreshCw}
              isLoading={state.isLoadingAliases}
              filled={false}
              tone="violet"
              testId="library_refresh_button"
            />
          </div>

          <LiquidGlassTextField
            value={state.librarySearchQuery}
            onChange={onSearchChange}
            placeholder={STRINGS.librarySearchPlaceholder}
            ariaLabel={STRINGS.librarySearchPlaceholder}
            icon={Search}
            onClear={() => onSearchChange('')}
            className="w-full"
            testId="library_search_input"
          />

          <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[13px] leading-[18px] font-medium text-ink-secondary tabular-nums">
              {STRINGS.libraryCount(filteredAliases.length)}
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="export_aliases_json_button"
                disabled={state.aliases.length === 0}
                onClick={onExportAliasesJson}
                className="inline-flex h-[32px] items-center gap-1.5 rounded-full border border-[#FFF6E9]/20 bg-glass-subtle-top px-3 font-mono text-[11px] font-medium text-ink-primary transition-opacity hover:border-sky-accent/50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5 text-sky-accent" aria-hidden="true" />
                <span>Xuất JSON</span>
              </button>
              <button
                type="button"
                data-testid="import_aliases_json_button"
                disabled={state.isImportingAliases}
                onClick={() => importInputRef.current?.click()}
                className="inline-flex h-[32px] items-center gap-1.5 rounded-full border border-[#FFF6E9]/20 bg-glass-subtle-top px-3 font-mono text-[11px] font-medium text-ink-primary transition-opacity hover:border-sky-accent/50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Upload className="h-3.5 w-3.5 text-violet-accent" aria-hidden="true" />
                <span>{state.isImportingAliases ? 'Đang nhập…' : 'Nhập JSON'}</span>
              </button>
            </div>
          </div>

          {filteredAliases.length === 0 ? (
            <LiquidGlassCard className="w-full p-[26px]">
              <div className="flex flex-col items-center text-center">
                <div className="flex h-[54px] w-[54px] items-center justify-center rounded-[18px] border border-[#FF8200]/35 bg-[#FF8200]/14">
                  <Bookmark
                    className="h-[26px] w-[26px] fill-sky-accent text-sky-accent"
                    aria-hidden="true"
                  />
                </div>
                <h2 className="mt-3 font-mono text-[15px] leading-[21px] font-semibold text-ink-primary">
                  {STRINGS.libraryEmptyTitle}
                </h2>
                <p className="mt-1.5 max-w-[42ch] font-sans text-[12px] leading-4 text-ink-secondary">
                  {STRINGS.libraryEmptyBody}
                </p>
              </div>
            </LiquidGlassCard>
          ) : (
            <ul className="flex flex-col gap-3">
              {filteredAliases.map((alias) => (
                <li key={alias.mac}>
                  <AliasItemCard
                    alias={alias}
                    onEdit={() => onEditClick(alias)}
                    onDelete={() => setPendingDelete({ kind: 'alias', item: alias })}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {/* Sub-tab 2: Saved Tags & IR Codes */}
      {activeTab === 'tags' && (
        <>
          <LiquidGlassTextField
            value={tagQuery}
            onChange={setTagQuery}
            placeholder="Tìm tên thẻ, UID hoặc mã IR…"
            ariaLabel="Tìm kiếm thẻ và mã đã lưu"
            icon={Search}
            onClear={() => setTagQuery('')}
            className="w-full"
          />

          <div className="no-scrollbar flex w-full items-center gap-2 overflow-x-auto">
            {TAG_FILTERS.map((f) => (
              <LiquidGlassChip
                key={f.value}
                label={f.label}
                selected={tagFilter === f.value}
                onClick={() => setTagFilter(f.value)}
              />
            ))}
          </div>

          <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[13px] leading-[18px] font-medium text-ink-secondary tabular-nums">
              {`${filteredTags.length} bản ghi thẻ/mã`}
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="export_tags_json_button"
                disabled={state.savedTags.length === 0}
                onClick={onExportTagsJson}
                className="inline-flex h-[32px] items-center gap-1.5 rounded-full border border-[#FFF6E9]/20 bg-glass-subtle-top px-3 font-mono text-[11px] font-medium text-ink-primary transition-opacity hover:border-sky-accent/50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5 text-sky-accent" aria-hidden="true" />
                <span>Xuất JSON</span>
              </button>
              <button
                type="button"
                data-testid="import_tags_json_button"
                disabled={state.isImportingTags}
                onClick={() => tagImportInputRef.current?.click()}
                className="inline-flex h-[32px] items-center gap-1.5 rounded-full border border-[#FFF6E9]/20 bg-glass-subtle-top px-3 font-mono text-[11px] font-medium text-ink-primary transition-opacity hover:border-sky-accent/50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Upload className="h-3.5 w-3.5 text-violet-accent" aria-hidden="true" />
                <span>{state.isImportingTags ? 'Đang nhập…' : 'Nhập JSON'}</span>
              </button>
            </div>
          </div>

          {filteredTags.length === 0 ? (
            <LiquidGlassCard className="w-full p-[26px]">
              <div className="flex flex-col items-center text-center">
                <div className="flex h-[54px] w-[54px] items-center justify-center rounded-[18px] border border-[#FF8200]/35 bg-[#FF8200]/14">
                  <Nfc className="h-[26px] w-[26px] text-sky-accent" aria-hidden="true" />
                </div>
                <h2 className="mt-3 font-mono text-[15px] leading-[21px] font-semibold text-ink-primary">
                  Chưa có thẻ hoặc mã IR nào
                </h2>
                <p className="mt-1.5 max-w-[42ch] font-sans text-[12px] leading-4 text-ink-secondary">
                  Mở mục Giao thức và chọn công cụ NFC, RFID 125 kHz, iButton hoặc Hồng ngoại (IR) để đọc và lưu mã vào đây.
                </p>
                <LiquidGlassActionButton
                  text="Mở tab Giao thức"
                  icon={Cpu}
                  onClick={onOpenProtocolsTab}
                  filled={false}
                  tone="sky"
                  className="mt-3.5"
                />
              </div>
            </LiquidGlassCard>
          ) : (
            <ul className="flex flex-col gap-3">
              {filteredTags.map((tag) => (
                <li key={tag.id}>
                  <SavedTagCard
                    tag={tag}
                    showWaveform={Boolean(expandedWaveforms[tag.id])}
                    isSendingIr={state.isSendingIr}
                    onToggleWaveform={() =>
                      setExpandedWaveforms((prev) => ({ ...prev, [tag.id]: !prev[tag.id] }))
                    }
                    onCopy={() => void handleCopyUid(tag.uid)}
                    onEdit={() => setEditingTag(tag)}
                    onDuplicate={() => onDuplicateTag(tag)}
                    onRequestSendIr={() => setPendingIrSend(tag)}
                    onNotify={onNotify}
                    onDelete={() => setPendingDelete({ kind: 'tag', item: tag })}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {/* Sub-tab 3: Scan History */}
      {activeTab === 'history' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[12px] text-ink-secondary">
              Lưu tối đa 25 phiên quét gần nhất trong bộ nhớ cục bộ trình duyệt.
            </p>
            {state.scanHistory.length >= 2 && (
              <button
                type="button"
                data-testid="toggle_session_diff_button"
                aria-pressed={showDiff}
                onClick={() => {
                  if (!showDiff) {
                    setDiffBaseId((prev) => prev || state.scanHistory[1]?.id || '');
                    setDiffCompareId((prev) => prev || state.scanHistory[0]?.id || '');
                  }
                  setShowDiff((v) => !v);
                }}
                className={`inline-flex h-[32px] items-center gap-1.5 rounded-full border px-3 font-mono text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  showDiff
                    ? 'border-[#FF8200]/65 bg-[#FF8200]/20 text-white'
                    : 'border-[#FFF6E9]/20 bg-glass-subtle-top text-ink-primary hover:border-sky-accent/50'
                }`}
              >
                <GitCompareArrows className="h-3.5 w-3.5 text-sky-accent" aria-hidden="true" />
                <span>{showDiff ? 'Ẩn so sánh' : 'So sánh 2 phiên'}</span>
              </button>
            )}
          </div>

          {showDiff && state.scanHistory.length >= 2 && (
            <SessionDiffPanel
              sessions={state.scanHistory}
              baseId={diffBaseId}
              compareId={diffCompareId}
              onChangeBase={setDiffBaseId}
              onChangeCompare={setDiffCompareId}
            />
          )}

          {state.scanHistory.length === 0 ? (
            <LiquidGlassCard className="w-full p-[26px]">
              <div className="flex flex-col items-center text-center">
                <div className="flex h-[54px] w-[54px] items-center justify-center rounded-[18px] border border-[#FF8200]/35 bg-[#FF8200]/14">
                  <History className="h-[26px] w-[26px] text-sky-accent" aria-hidden="true" />
                </div>
                <h2 className="mt-3 font-mono text-[15px] leading-[21px] font-semibold text-ink-primary">
                  Chưa có phiên quét nào được lưu
                </h2>
                <p className="mt-1.5 max-w-[42ch] font-sans text-[12px] leading-4 text-ink-secondary">
                  Nhấn nút "Lưu phiên" tại màn hình Sóng sau khi quét Wi-Fi/BLE để chụp lại danh sách thiết bị và xuất CSV/GPX về sau.
                </p>
              </div>
            </LiquidGlassCard>
          ) : (
            <ul className="flex flex-col gap-3">
              {state.scanHistory.map((session) => (
                <li key={session.id}>
                  <ScanSessionCard
                    session={session}
                    expanded={Boolean(expandedSessions[session.id])}
                    onToggleExpand={() =>
                      setExpandedSessions((prev) => ({ ...prev, [session.id]: !prev[session.id] }))
                    }
                    onExportCsv={() => onExportSessionCsv(session)}
                    onExportGpx={() => onExportSessionGpx(session)}
                    onDelete={() => setPendingDelete({ kind: 'session', item: session })}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function SubTabButton({
  selected,
  label,
  icon: Icon,
  onClick,
  testId,
}: {
  selected: boolean;
  label: string;
  icon: typeof Bookmark;
  onClick: () => void;
  testId: string;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      data-testid={testId}
      onClick={onClick}
      className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-[10px] px-2 font-mono text-[11.5px] font-semibold whitespace-nowrap transition-colors tabular-nums ${
        selected
          ? 'bg-sky-accent text-black'
          : 'text-ink-secondary hover:bg-white/[0.05] hover:text-ink-primary'
      }`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </button>
  );
}

function AliasItemCard({
  alias,
  onEdit,
  onDelete,
}: {
  alias: DeviceAlias;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const vendor = useMemo(() => resolveVendor(alias.mac), [alias.mac]);
  return (
    <LiquidGlassCard subtle accent="skySoft" className="w-full py-3 pl-3.5 pr-1.5">
      <div className="flex items-center gap-3">
        <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[14px] border border-[#FF8200]/40 bg-gradient-to-br from-[#FF8200]/25 to-[#FFC98A]/18">
          <Bookmark className="h-5 w-5 fill-sky-accent text-sky-accent" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-[15px] leading-[21px] font-semibold text-ink-primary">
            {alias.name}
          </p>
          <p className="mt-0.5 truncate font-mono text-[12px] leading-4 text-ink-muted tabular-nums">
            {vendor ? `${alias.mac} • ${vendor}` : alias.mac}
          </p>
        </div>
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={onEdit}
            aria-label={STRINGS.cdEditAlias(alias.name)}
            className="flex h-10 w-10 items-center justify-center rounded-full text-sky-accent transition-colors hover:bg-white/10"
          >
            <Pencil className="h-[19px] w-[19px]" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={STRINGS.cdDeleteAlias(alias.name)}
            className="flex h-10 w-10 items-center justify-center rounded-full text-rose-error transition-colors hover:bg-white/10"
          >
            <Trash2 className="h-[19px] w-[19px]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </LiquidGlassCard>
  );
}

function SavedTagCard({
  tag,
  showWaveform,
  isSendingIr,
  onToggleWaveform,
  onCopy,
  onEdit,
  onDuplicate,
  onRequestSendIr,
  onNotify,
  onDelete,
}: {
  tag: SavedTagRecord;
  showWaveform: boolean;
  isSendingIr: boolean;
  onToggleWaveform: () => void;
  onCopy: () => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onRequestSendIr: () => void;
  onNotify: (message: string) => void;
  onDelete: () => void;
}) {
  const isIr = tag.protocol === TagProtocol.IR;
  const hasTimings = isIr && Array.isArray(tag.rawTimingsUs) && tag.rawTimingsUs.length > 0;

  return (
    <LiquidGlassCard subtle accent="none" className="w-full p-3.5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-[7px] border px-2 py-[2px] font-mono text-[10px] font-bold ${PROTOCOL_BADGE_CLASS[tag.protocol]}`}
          >
            {tag.protocol}
          </span>
          <p className="truncate font-mono text-[14px] font-bold text-ink-primary">{tag.label}</p>
        </div>
        <p className="mt-1.5 font-mono text-[13px] font-semibold text-sky-accent break-all tabular-nums">
          {tag.uid}
        </p>
        {tag.details && (
          <p className="mt-1 font-sans text-[11.5px] leading-4 text-ink-secondary">{tag.details}</p>
        )}
        {tag.ndefUri && (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-[8px] border border-[#FFC98A]/25 bg-black/25 px-2.5 py-1">
            <span className="truncate font-mono text-[10.5px] text-violet-accent select-all">
              {`NDEF: ${tag.ndefUri}`}
            </span>
            <button
              type="button"
              aria-label="Sao chép liên kết NDEF"
              onClick={() => {
                if (!tag.ndefUri) return;
                void navigator.clipboard
                  .writeText(tag.ndefUri)
                  .then(() => onNotify('Đã sao chép liên kết NDEF.'))
                  .catch(() => onNotify('Không thể truy cập bộ nhớ tạm.'));
              }}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-cyan-accent hover:bg-white/10"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
        <p className="mt-1.5 font-mono text-[10px] text-ink-muted tabular-nums">
          {`Lưu lúc: ${formatIsoDateTimeVi(tag.savedAt)}`}
        </p>
      </div>

      {hasTimings && showWaveform && (
        <div className="mt-2.5">
          <IrWaveformView tag={tag} onNotify={onNotify} compact />
        </div>
      )}

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-[#FFF6E9]/10 pt-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {isIr && (
            <button
              type="button"
              disabled={isSendingIr}
              onClick={onRequestSendIr}
              className="inline-flex h-[30px] items-center gap-1 rounded-full border border-[#FF5A4E]/45 bg-[#FF5A4E]/15 px-2.5 font-mono text-[11px] font-semibold text-rose-error transition-colors hover:bg-[#FF5A4E]/25 disabled:opacity-45"
            >
              <Send className="h-3 w-3" aria-hidden="true" />
              <span>Phát IR</span>
            </button>
          )}
          {hasTimings && (
            <button
              type="button"
              aria-expanded={showWaveform}
              onClick={onToggleWaveform}
              className={`inline-flex h-[30px] items-center gap-1 rounded-full border px-2.5 font-mono text-[11px] font-medium transition-colors ${
                showWaveform
                  ? 'border-[#FF8200]/55 bg-[#FF8200]/16 text-sky-accent'
                  : 'border-[#FFF6E9]/18 bg-glass-input text-ink-secondary hover:text-ink-primary'
              }`}
            >
              <Activity className="h-3 w-3" aria-hidden="true" />
              <span>{showWaveform ? 'Ẩn sóng' : 'Xem sóng'}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={onCopy}
            aria-label={`Sao chép mã ${tag.uid}`}
            className="flex h-8 w-8 items-center justify-center rounded-full text-cyan-accent transition-colors hover:bg-white/10"
          >
            <Copy className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Sửa ghi chú ${tag.label}`}
            className="flex h-8 w-8 items-center justify-center rounded-full text-sky-accent transition-colors hover:bg-white/10"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            aria-label={`Nhân bản ghi chú ${tag.label}`}
            className="flex h-8 w-8 items-center justify-center rounded-full text-violet-accent transition-colors hover:bg-white/10"
          >
            <CopyPlus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Xóa thẻ ${tag.label}`}
            className="flex h-8 w-8 items-center justify-center rounded-full text-rose-error transition-colors hover:bg-white/10"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </LiquidGlassCard>
  );
}

function EditTagDialog({
  tag,
  onDismiss,
  onSave,
}: {
  tag: SavedTagRecord;
  onDismiss: () => void;
  onSave: (updated: SavedTagRecord) => void;
}) {
  const [label, setLabel] = useState(tag.label);
  const [details, setDetails] = useState(tag.details);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onDismiss]);

  const handleSubmit = () => {
    onSave({
      ...tag,
      label: label.trim().slice(0, 48) || tag.label,
      details: details.trim().slice(0, 240),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-tag-dialog-title"
      onClick={onDismiss}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] rounded-[22px] border border-[#FF8200]/45 bg-gradient-to-b from-glass-dialog-top to-glass-dialog-bottom p-5 shadow-2xl shadow-black/75"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="edit-tag-dialog-title" className="font-mono text-[16px] font-bold text-ink-primary">
            Sửa ghi chú thẻ/mã
          </h2>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Đóng"
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-secondary hover:bg-white/10"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-1 font-mono text-[11px] text-sky-accent break-all tabular-nums">
          {`${tag.protocol} · ${tag.uid}`}
        </p>

        <div className="mt-3.5 flex flex-col gap-3">
          <div>
            <label htmlFor="edit-tag-label" className="block font-mono text-[11px] text-ink-secondary">
              Tên gợi nhớ
            </label>
            <LiquidGlassTextField
              id="edit-tag-label"
              value={label}
              onChange={(v) => setLabel(v.slice(0, 48))}
              maxLength={48}
              onSubmit={handleSubmit}
              className="mt-1 w-full"
            />
          </div>
          <div>
            <label htmlFor="edit-tag-details" className="block font-mono text-[11px] text-ink-secondary">
              Mô tả / ghi chú
            </label>
            <textarea
              id="edit-tag-details"
              rows={3}
              maxLength={240}
              value={details}
              onChange={(e) => setDetails(e.target.value.slice(0, 240))}
              className="mt-1 w-full rounded-[12px] border border-[#FFF6E9]/18 bg-glass-input px-3 py-2 font-sans text-[13px] text-ink-primary placeholder:text-ink-muted focus:border-sky-accent focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onDismiss}
            className="h-[40px] rounded-[12px] border border-[#FFF6E9]/18 px-4 font-mono text-[12px] text-ink-secondary hover:bg-white/5"
          >
            {STRINGS.actionCancel}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="h-[40px] rounded-[12px] bg-sky-accent px-4 font-mono text-[12px] font-bold text-black hover:opacity-90"
          >
            {STRINGS.actionSave}
          </button>
        </div>
      </div>
    </div>
  );
}

function SessionDiffPanel({
  sessions,
  baseId,
  compareId,
  onChangeBase,
  onChangeCompare,
}: {
  sessions: ScanSessionSnapshot[];
  baseId: string;
  compareId: string;
  onChangeBase: (id: string) => void;
  onChangeCompare: (id: string) => void;
}) {
  const older = sessions.find((s) => s.id === baseId) ?? sessions[1] ?? sessions[0];
  const newer = sessions.find((s) => s.id === compareId) ?? sessions[0];
  const sameSession = older.id === newer.id;

  const diff = useMemo(
    () => (sameSession ? null : computeSessionDiff(older, newer)),
    [older, newer, sameSession]
  );

  const formatOpt = (s: ScanSessionSnapshot) =>
    `${s.note} (${formatIsoDateTimeVi(s.createdAt)})`;

  return (
    <LiquidGlassCard accent="skySoft" className="w-full p-3.5" testId="session_diff_panel">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div>
          <label htmlFor="diff-base-select" className="block font-mono text-[10px] text-ink-muted">
            Phiên gốc A (trước)
          </label>
          <select
            id="diff-base-select"
            value={older.id}
            onChange={(e) => onChangeBase(e.target.value)}
            className="mt-1 w-full rounded-[10px] border border-[#FFF6E9]/16 bg-glass-input px-2.5 py-2 font-mono text-[11px] text-ink-primary focus:border-sky-accent focus:outline-none"
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id} className="bg-[#141311]">
                {formatOpt(s)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="diff-compare-select" className="block font-mono text-[10px] text-ink-muted">
            Phiên so sánh B (sau)
          </label>
          <select
            id="diff-compare-select"
            value={newer.id}
            onChange={(e) => onChangeCompare(e.target.value)}
            className="mt-1 w-full rounded-[10px] border border-[#FFF6E9]/16 bg-glass-input px-2.5 py-2 font-mono text-[11px] text-ink-primary focus:border-sky-accent focus:outline-none"
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id} className="bg-[#141311]">
                {formatOpt(s)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {sameSession || !diff ? (
        <p className="mt-3 font-sans text-[12px] text-ink-muted">
          Hãy chọn 2 phiên khác nhau để xem sự thay đổi thiết bị.
        </p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-1.5 font-mono text-[10.5px] font-semibold tabular-nums">
            <span className="rounded-[7px] border border-[#7BD88F]/40 bg-[#7BD88F]/14 px-2 py-0.5 text-signal-strong">
              {`+${diff.added.length} mới`}
            </span>
            <span className="rounded-[7px] border border-[#FF5A4E]/40 bg-[#FF5A4E]/14 px-2 py-0.5 text-rose-error">
              {`−${diff.removed.length} rời đi`}
            </span>
            <span className="rounded-[7px] border border-[#FFB020]/40 bg-[#FFB020]/14 px-2 py-0.5 text-signal-medium">
              {`⇄ ${diff.changed.length} thay đổi`}
            </span>
            <span className="rounded-[7px] border border-[#FFF6E9]/16 bg-glass-input px-2 py-0.5 text-ink-muted">
              {`= ${diff.unchangedCount} giữ nguyên`}
            </span>
          </div>

          <div className="mt-2.5 max-h-[220px] space-y-2 overflow-y-auto rounded-[10px] border border-[#FFF6E9]/10 bg-[#0D0E10]/80 p-2.5 font-mono text-[11px] tabular-nums">
            {diff.added.length === 0 && diff.removed.length === 0 && diff.changed.length === 0 ? (
              <p className="text-ink-muted">Hai phiên không có chênh lệch đáng kể (|ΔRSSI| ≥ 5 dBm hoặc đổi kênh).</p>
            ) : (
              <>
                {diff.added.map((e) => (
                  <div key={`add-${e.mode}-${e.mac}`} className="flex items-center justify-between gap-2 text-signal-strong">
                    <span className="truncate">{`+ [${e.mode === ScanMode.WIFI ? 'Wi-Fi' : 'BLE'}] ${e.name}`}</span>
                    <span className="shrink-0">{`${e.rssi} dBm${e.channel ? ` · K${e.channel}` : ''}`}</span>
                  </div>
                ))}
                {diff.removed.map((e) => (
                  <div key={`rem-${e.mode}-${e.mac}`} className="flex items-center justify-between gap-2 text-rose-error">
                    <span className="truncate">{`− [${e.mode === ScanMode.WIFI ? 'Wi-Fi' : 'BLE'}] ${e.name}`}</span>
                    <span className="shrink-0">{`${e.rssi} dBm`}</span>
                  </div>
                ))}
                {diff.changed.map((c) => {
                  const delta = c.newRssi - c.oldRssi;
                  const chChanged = c.oldChannel !== c.newChannel;
                  return (
                    <div key={`chg-${c.mode}-${c.mac}`} className="flex items-center justify-between gap-2 text-signal-medium">
                      <span className="truncate">{`⇄ [${c.mode === ScanMode.WIFI ? 'Wi-Fi' : 'BLE'}] ${c.name}`}</span>
                      <span className="shrink-0">
                        {`${c.oldRssi}→${c.newRssi} (${delta >= 0 ? `+${delta}` : delta})${chChanged ? ` · K${c.oldChannel ?? '?'}→K${c.newChannel ?? '?'}` : ''}`}
                      </span>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </>
      )}
    </LiquidGlassCard>
  );
}

function ScanSessionCard({
  session,
  expanded,
  onToggleExpand,
  onExportCsv,
  onExportGpx,
  onDelete,
}: {
  session: ScanSessionSnapshot;
  expanded: boolean;
  onToggleExpand: () => void;
  onExportCsv: () => void;
  onExportGpx: () => void;
  onDelete: () => void;
}) {
  return (
    <LiquidGlassCard subtle accent={session.rogueCount > 0 ? 'rose' : 'none'} className="w-full p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-[14px] font-bold text-ink-primary">
            {session.note}
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-ink-muted tabular-nums">
            {formatIsoDateTimeVi(session.createdAt)}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-[10.5px] tabular-nums">
            <span className="inline-flex items-center gap-1 rounded-[7px] border border-[#FF8200]/35 bg-[#FF8200]/12 px-2 py-0.5 text-sky-accent">
              <Wifi className="h-3 w-3" aria-hidden="true" />
              {`${session.wifiCount} Wi-Fi`}
            </span>
            <span className="inline-flex items-center gap-1 rounded-[7px] border border-[#FFC98A]/35 bg-[#FFC98A]/12 px-2 py-0.5 text-violet-accent">
              <Bluetooth className="h-3 w-3" aria-hidden="true" />
              {`${session.bleCount} BLE`}
            </span>
            {session.rogueCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-[7px] border border-[#FF5A4E]/40 bg-[#FF5A4E]/14 px-2 py-0.5 text-rose-error">
                <TriangleAlert className="h-3 w-3" aria-hidden="true" />
                {`${session.rogueCount} nghi ngờ`}
              </span>
            )}
            {session.newCount > 0 && (
              <span className="inline-flex items-center rounded-[7px] border border-[#7BD88F]/40 bg-[#7BD88F]/14 px-2 py-0.5 text-signal-strong">
                {`+${session.newCount} mới`}
              </span>
            )}
          </div>
          {session.gps && (
            <p className="mt-1.5 inline-flex items-center gap-1 font-mono text-[10.5px] text-cyan-accent tabular-nums">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{`${formatCoord(session.gps.lat)}, ${formatCoord(session.gps.lon)}`}</span>
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onDelete}
          aria-label={`Xóa phiên ${session.note}`}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-rose-error transition-colors hover:bg-white/10"
        >
          <Trash2 className="h-[17px] w-[17px]" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#FFF6E9]/10 pt-2.5">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={onToggleExpand}
          className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-ink-secondary hover:text-ink-primary"
        >
          {expanded ? (
            <>
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
              <span>Thu gọn</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
              <span>Xem nhanh thiết bị</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex h-[30px] items-center gap-1 rounded-full border border-[#FFF6E9]/20 bg-glass-input px-2.5 font-mono text-[11px] font-medium text-ink-primary hover:border-sky-accent/50"
          >
            <Download className="h-3 w-3 text-sky-accent" aria-hidden="true" />
            <span>CSV</span>
          </button>
          {session.gps && (
            <button
              type="button"
              onClick={onExportGpx}
              className="inline-flex h-[30px] items-center gap-1 rounded-full border border-[#FFF6E9]/20 bg-glass-input px-2.5 font-mono text-[11px] font-medium text-ink-primary hover:border-sky-accent/50"
            >
              <MapPin className="h-3 w-3 text-violet-accent" aria-hidden="true" />
              <span>GPX</span>
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="mt-2.5 rounded-[10px] border border-[#FFF6E9]/10 bg-[#0D0E10]/80 p-2.5 font-mono text-[11px] tabular-nums">
          {session.wifiNetworks.slice(0, 6).map((net) => (
            <div key={`w-${net.mac}`} className="flex items-center justify-between gap-2 py-0.5">
              <span className="truncate text-ink-primary">
                {`[Wi-Fi] ${net.ssid.trim() || STRINGS.wavesHiddenSsid}`}
              </span>
              <span className="shrink-0 text-ink-muted">{`${net.rssi} dBm · K${net.channel}`}</span>
            </div>
          ))}
          {session.bleDevices.slice(0, 4).map((dev) => (
            <div key={`b-${dev.mac}`} className="flex items-center justify-between gap-2 py-0.5">
              <span className="truncate text-ink-secondary">
                {`[BLE] ${dev.name.trim() || STRINGS.wavesUnnamedBle}`}
              </span>
              <span className="shrink-0 text-ink-muted">{`${dev.rssi} dBm`}</span>
            </div>
          ))}
          {session.wifiNetworks.length + session.bleDevices.length > 10 && (
            <p className="mt-1 text-[10px] text-ink-muted">
              … Xuất CSV/GPX để xem đầy đủ toàn bộ danh sách.
            </p>
          )}
        </div>
      )}
    </LiquidGlassCard>
  );
}
