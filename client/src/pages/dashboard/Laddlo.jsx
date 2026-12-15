/* eslint-disable react-hooks/set-state-in-effect -- loading the selected dataset drives the workspace state. */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  Bot,
  BrainCircuit,
  FileText,
  Gauge,
  GitMerge,
  ListChecks,
  Loader2,
  RefreshCw,
  UploadCloud,
  Wand2,
} from "lucide-react";

import Button from "../../components/ui/Button";
import PageHeader from "../../components/shared/PageHeader";
import Panel from "../../components/shared/Panel";
import ModuleShell from "../../components/shared/ModuleShell";
import DatasetUploader from "../../components/laddlo/DatasetUploader";
import DatasetOverview from "../../components/laddlo/DatasetOverview";
import CleaningStudio from "../../components/laddlo/CleaningStudio";
import WorkflowStudio from "../../components/laddlo/WorkflowStudio";
import AnalysisStudio from "../../components/laddlo/AnalysisStudio";
import VisualizationStudio from "../../components/laddlo/VisualizationStudio";
import MLStudio from "../../components/laddlo/MLStudio";
import MergeStudio from "../../components/laddlo/MergeStudio";
import ReportsStudio from "../../components/laddlo/ReportsStudio";
import AssistantStudio from "../../components/laddlo/AssistantStudio";
import LaddloTeddy from "../../components/assistant/LaddloTeddy";
import {
  getDataset,
  getStatus,
  listDatasets,
} from "../../services/laddloService";
import { Badge, ErrorNote } from "../../components/laddlo/ui";
import { formatNumber } from "../../components/laddlo/formatters";

const TABS = [
  { key: "upload", label: "Upload", icon: UploadCloud, needsDataset: false },
  { key: "overview", label: "Overview", icon: Gauge, needsDataset: true },
  { key: "clean", label: "Clean", icon: Wand2, needsDataset: true },
  { key: "workflow", label: "Workflow", icon: ListChecks, needsDataset: true },
  { key: "analyze", label: "Analyze", icon: Activity, needsDataset: true },
  { key: "visualize", label: "Visualize", icon: BarChart3, needsDataset: true },
  { key: "ml", label: "ML Prep", icon: BrainCircuit, needsDataset: true },
  { key: "merge", label: "Merge", icon: GitMerge, needsDataset: false },
  { key: "reports", label: "Reports", icon: FileText, needsDataset: true },
  { key: "assistant", label: "Ask the data", icon: Bot, needsDataset: true },
];

export default function DataCleaning() {
  const [tab, setTab] = useState("upload");
  const [status, setStatus] = useState(null);
  const [checking, setChecking] = useState(true);
  const [datasets, setDatasets] = useState([]);
  const [activeId, setActiveId] = useState("");
  const [dataset, setDataset] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDataset, setLoadingDataset] = useState(false);
  const [error, setError] = useState("");

  const refreshStatus = useCallback(async (restart = false) => {
    setChecking(true);

    try {
      const service = await getStatus({ restart });
      setStatus(service);
    } catch (statusError) {
      setStatus({ available: false, message: statusError.message });
    } finally {
      setChecking(false);
    }
  }, []);

  const refreshList = useCallback(async (preferredId) => {
    setLoadingList(true);

    try {
      const list = await listDatasets();
      setDatasets(list);
      setActiveId((current) => {
        const target = preferredId || current;
        if (target && list.some((item) => item.id === target)) return target;
        return list[0]?.id || "";
      });
      return list;
    } catch (listError) {
      setError(listError.message || "Could not load your datasets.");
      return [];
    } finally {
      setLoadingList(false);
    }
  }, []);

  const loadDataset = useCallback(async (id) => {
    if (!id) {
      setDataset(null);
      return null;
    }

    setLoadingDataset(true);
    setError("");

    try {
      const loaded = await getDataset(id);
      setDataset(loaded);
      return loaded;
    } catch (loadError) {
      setError(loadError.message || "Could not open this dataset.");
      setDataset(null);
      return null;
    } finally {
      setLoadingDataset(false);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
    refreshList();
  }, [refreshStatus, refreshList]);

  // The Express gateway warms up the Python service on first use. Keep the
  // badge honest while that background start finishes.
  useEffect(() => {
    if (!status?.starting || status?.available) return undefined;

    const timer = window.setInterval(() => refreshStatus(), 2500);
    return () => window.clearInterval(timer);
  }, [status?.starting, status?.available, refreshStatus]);

  useEffect(() => {
    if (activeId) {
      loadDataset(activeId);
    } else {
      setDataset(null);
      setTab((current) => (current === "upload" || current === "merge" ? current : "upload"));
    }
  }, [activeId, loadDataset]);

  const selectDataset = (id) => {
    setActiveId(id);
    setTab((current) => (current === "upload" ? "overview" : current));
  };

  const handleUploaded = async (uploaded) => {
    if (!uploaded?.id) {
      refreshList();
      return;
    }

    setDatasets((current) => [
      {
        id: uploaded.id,
        originalName: uploaded.originalName,
        extension: uploaded.extension,
        kind: uploaded.kind,
        rows: uploaded.rows,
        columns: uploaded.columns,
        qualityScore: uploaded.profile?.qualityScore,
        verdict: uploaded.profile?.verdict,
        issues: uploaded.profile?.issuesTotal,
        createdAt: uploaded.createdAt,
        updatedAt: uploaded.updatedAt,
        steps: uploaded.history?.length || 0,
      },
      ...current.filter((item) => item.id !== uploaded.id),
    ]);
    setActiveId(uploaded.id);
    setDataset(uploaded);
    setTab("overview");
    await refreshList(uploaded.id);
  };

  const handleChanged = (updated) => {
    if (updated?.id) {
      setDataset((current) => ({ ...(current || {}), ...updated }));
      setActiveId(updated.id);
    }
    refreshList(updated?.id);
  };

  const handleMerged = async (merged) => {
    if (!merged?.id) return;
    const list = await refreshList(merged.id);
    setActiveId(merged.id);

    if (list.some((item) => item.id === merged.id)) {
      await loadDataset(merged.id);
    } else {
      setDataset(merged);
    }

    setTab("overview");
  };

  const availableTabs = useMemo(
    () => TABS.filter((item) => !item.needsDataset || dataset),
    [dataset]
  );

  const currentTab = availableTabs.some((item) => item.key === tab)
    ? tab
    : dataset
      ? "overview"
      : "upload";

  const activeSummary = datasets.find((item) => item.id === activeId);

  const serviceBadge = checking ? (
    <Badge tone="neutral">
      <Loader2 size={11} className="animate-spin" /> Connecting
    </Badge>
  ) : status?.available ? (
    <Badge tone="good">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Data engine online
    </Badge>
  ) : status?.starting ? (
    <Badge tone="neutral">
      <Loader2 size={11} className="animate-spin" /> Starting data engine
    </Badge>
  ) : (
    <Badge tone="danger">
      <span className="h-1.5 w-1.5 rounded-full bg-rose-300" /> Data engine offline
    </Badge>
  );

  const renderTab = () => {
    if (currentTab === "upload") {
      return (
        <DatasetUploader
          datasets={datasets}
          activeId={activeId}
          status={status}
          loadingList={loadingList}
          onSelect={selectDataset}
          onUploaded={handleUploaded}
          onRefresh={() => { refreshStatus(); refreshList(activeId); }}
        />
      );
    }

    if (currentTab === "merge") {
      return <MergeStudio datasets={datasets} activeId={activeId} onMerged={handleMerged} />;
    }

    if (loadingDataset) {
      return (
        <Panel icon={Loader2} title="Opening dataset">
          <p className="flex items-center gap-2 text-sm text-muted">
            <Loader2 size={16} className="animate-spin" /> Loading rows, profile and history…
          </p>
        </Panel>
      );
    }

    if (!dataset) {
      return (
        <Panel icon={UploadCloud} title="Choose a dataset">
          <p className="text-sm text-muted">Select a dataset from the Upload tab to continue.</p>
          <div className="mt-3">
            <Button plain variant="secondary" onClick={() => setTab("upload")}>
              <UploadCloud size={15} /> Go to uploads
            </Button>
          </div>
        </Panel>
      );
    }

    switch (currentTab) {
      case "overview":
        return <DatasetOverview dataset={dataset} onChanged={() => loadDataset(dataset.id)} />;
      case "clean":
        return <CleaningStudio dataset={dataset} onChanged={handleChanged} />;
      case "workflow":
        return <WorkflowStudio dataset={dataset} onChanged={handleChanged} />;
      case "analyze":
        return <AnalysisStudio dataset={dataset} />;
      case "visualize":
        return <VisualizationStudio dataset={dataset} />;
      case "ml":
        return <MLStudio dataset={dataset} />;
      case "reports":
        return <ReportsStudio dataset={dataset} />;
      case "assistant":
        return <AssistantStudio dataset={dataset} onChanged={handleChanged} />;
      default:
        return null;
    }
  };

  return (
    <ModuleShell module="laddlo" className="space-y-6 text-ink">
      <PageHeader
        icon={LaddloTeddy}
        eyebrow="Module 9 · Data workspace"
        title="Data Cleaning"
        description="Upload a dataset, profile it, clean it with validated operations, explore it visually, prepare it for machine learning, and ask the dataset analyst to explain what the data actually says."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {serviceBadge}
            <Button
              plain
              size="sm"
              variant="secondary"
              onClick={() => { refreshStatus(); refreshList(activeId); if (activeId) loadDataset(activeId); }}
              loading={checking}
            >
              <RefreshCw size={14} /> Refresh
            </Button>
          </div>
        }
      />

      {activeSummary && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface-1 px-4 py-3 text-xs">
          <span className="font-semibold text-ink">{activeSummary.originalName}</span>
          <Badge tone="accent">{activeSummary.verdict || "Unrated"}</Badge>
          <span className="text-faint">
            {formatNumber(activeSummary.rows)} rows · {activeSummary.columns} columns · quality{" "}
            {activeSummary.qualityScore ?? "—"}/100
          </span>
          {activeSummary.steps > 0 && <Badge>{activeSummary.steps} clean step(s)</Badge>}
          <Button plain size="sm" variant="ghost" className="ml-auto" onClick={() => setTab("upload")}>
            Change dataset
          </Button>
        </div>
      )}

      {status && !status.available && (
        <div className="rounded-2xl border border-amber-400/25 bg-amber-400/10 p-4 text-xs leading-5 text-amber-100">
          {status.starting ? (
            <>
              <p className="flex items-center gap-2 font-semibold">
                <Loader2 size={14} className="animate-spin" />
                Starting the local data engine…
              </p>
              <p className="mt-1 text-amber-100/80">
                This usually takes a few seconds on first launch. The workspace will
                connect automatically — you do not need to run anything manually.
              </p>
            </>
          ) : (
            <>
              <p className="font-semibold">The data engine could not start automatically.</p>
              <p className="mt-1">{status.message}</p>
              <p className="mt-1 text-amber-100/80">
                If you are running this project locally, install the Python packages in{" "}
                <code className="rounded bg-black/30 px-1.5 py-0.5">data-analyzer/requirements.txt</code>{" "}
                and retry. Advanced option: run{" "}
                <code className="rounded bg-black/30 px-1.5 py-0.5">
                  uvicorn app:app --port 8000
                </code>{" "}
                inside <code className="rounded bg-black/30 px-1.5 py-0.5">data-analyzer/</code>.
              </p>
              <Button
                plain
                size="sm"
                variant="secondary"
                className="mt-3"
                onClick={() => refreshStatus(true)}
                loading={checking}
              >
                <RefreshCw size={14} /> Retry startup
              </Button>
            </>
          )}
        </div>
      )}

      {error && <ErrorNote>{error}</ErrorNote>}

      <div
        role="tablist"
        aria-label="Data Cleaning workspace"
        className="flex gap-1 overflow-x-auto rounded-2xl border border-line bg-surface-1 p-1.5"
      >
        {availableTabs.map((item) => {
          const Icon = item.icon;
          const active = item.key === currentTab;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.key)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                active
                  ? "bg-[var(--module-soft)] text-[var(--module-text)]"
                  : "text-muted hover:bg-surface-2 hover:text-ink"
              }`}
            >
              <Icon size={15} /> {item.label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" aria-label={TABS.find((item) => item.key === currentTab)?.label || "Data Cleaning"}>
        {renderTab()}
      </div>
    </ModuleShell>
  );
}
