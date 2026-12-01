import React, { useRef, useState } from 'react';
import {
  FileVideo,
  FolderUp,
  Image as ImageIcon,
  Layers,
  Satellite,
  Search,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import type {
  BackendConnectionState,
  MediaAsset,
  MediaSourceType,
} from '../../types/disaster';
import {
  buildDemoAssetFromUpload,
  extractClientMetadata,
  formatBytes,
  uploadAssetToFastApi,
} from '../../services/fastapiClient';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';

interface DataCollectionModuleProps {
  backend: BackendConnectionState;
  assets: MediaAsset[];
  onAddAsset: (asset: MediaAsset) => void;
  onRemoveAsset: (id: string) => void;
  onInspectInDetection: (assetId: string) => void;
  onOpenSettings: () => void;
}

const ACCEPTED_EXTENSIONS = /\.(jpe?g|png|webp|tiff?|mp4|webm)$/i;

export const DataCollectionModule: React.FC<DataCollectionModuleProps> = ({
  backend,
  assets,
  onAddAsset,
  onRemoveAsset,
  onInspectInDetection,
  onOpenSettings,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [sourceType, setSourceType] = useState<MediaSourceType>('uav-image');
  const [sectorName, setSectorName] = useState('Kotturpuram Low-Lying Residential Belt');
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgressPct, setUploadProgressPct] = useState<number>(0);
  const [uploadFeedback, setUploadFeedback] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [historyFilter, setHistoryFilter] = useState<'all' | MediaSourceType>('all');
  const [historySearch, setHistorySearch] = useState('');

  const processFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setValidationError(null);
    setUploadFeedback(null);

    const fileArr = Array.from(files);
    const invalid = fileArr.filter((f) => !ACCEPTED_EXTENSIONS.test(f.name));
    if (invalid.length > 0) {
      setValidationError(
        `Unsupported format: ${invalid.map((f) => f.name).join(', ')}. Supported formats: JPG, JPEG, PNG, WEBP, GeoTIFF (.tif/.tiff), MP4, WEBM.`
      );
      return;
    }

    setUploading(true);
    setUploadProgressPct(15);

    let addedCount = 0;
    for (let i = 0; i < fileArr.length; i++) {
      const file = fileArr[i];
      const isVideo =
        file.type.startsWith('video/') || /\.(mp4|webm)$/i.test(file.name);
      const isGeoTiff = /\.tiff?$/i.test(file.name);

      const detectedType: MediaSourceType = isVideo
        ? 'uav-video'
        : isGeoTiff
        ? 'satellite-image'
        : sourceType;

      setUploadProgressPct(Math.round(((i + 0.35) / fileArr.length) * 100));
      const georef = await extractClientMetadata(file);

      let ingestionStatus: MediaAsset['ingestionStatus'] = 'queued-local';
      if (backend.status === 'connected') {
        const res = await uploadAssetToFastApi(
          backend.baseUrl,
          file,
          detectedType,
          sectorName
        );
        ingestionStatus = res.ok ? 'uploaded-fastapi' : 'backend-unavailable';
      }

      setUploadProgressPct(Math.round(((i + 1) / fileArr.length) * 100));

      const newAsset = buildDemoAssetFromUpload(
        file,
        detectedType,
        sectorName,
        georef,
        ingestionStatus
      );
      onAddAsset(newAsset);
      addedCount += 1;
    }

    setTimeout(() => {
      setUploading(false);
      setUploadProgressPct(0);
    }, 300);

    setUploadFeedback(
      backend.status === 'connected'
        ? `Uploaded ${addedCount} file(s) to FastAPI POST /api/v1/ingest and extracted client metadata.`
        : `Staged ${addedCount} file(s) locally in browser session. EXIF GPS & timestamps scanned; Demo Mode does not run real AI inference.`
    );
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    void processFiles(e.dataTransfer.files);
  };

  const filteredAssets = assets.filter((a) => {
    const matchesType = historyFilter === 'all' || a.sourceType === historyFilter;
    const q = historySearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      a.title.toLowerCase().includes(q) ||
      a.filename.toLowerCase().includes(q) ||
      a.sectorName.toLowerCase().includes(q);
    return matchesType && matchesSearch;
  });

  const sourceTypeLabel = (type: MediaSourceType) => {
    switch (type) {
      case 'satellite-image':
        return 'Satellite / GeoTIFF';
      case 'uav-image':
        return 'UAV Aerial Image';
      case 'uav-video':
        return 'UAV Video Stream';
    }
  };

  const isGeoTiffAsset = (asset: MediaAsset) =>
    /\.tiff?$/i.test(asset.filename) && asset.isDemoData === false;

  return (
    <div className="space-y-6">
      <DemoNoticeBanner
        backend={backend}
        contextNote="Supports JPG, JPEG, PNG, WEBP, GeoTIFF, MP4, and WEBM uploads. Extracts real EXIF GPS & file timestamps locally. Demo mode does not perform real AI inference."
        onOpenSettings={onOpenSettings}
      />

      {/* Upload Workspace */}
      <section className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Multi-Source Imagery & UAV Video Upload
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Accepted formats: JPG, JPEG, PNG, WEBP, GeoTIFF (.tif/.tiff), MP4, WEBM
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-300">
              Source Classification
            </label>
            <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-md border border-white/10 bg-[#061022] p-1">
              {(
                [
                  { id: 'satellite-image', label: 'Satellite / TIFF' },
                  { id: 'uav-image', label: 'UAV Image' },
                  { id: 'uav-video', label: 'UAV Video' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSourceType(opt.id)}
                  className={`rounded-sm px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    sourceType === opt.id
                      ? 'bg-white text-[#061022]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="sector-select"
              className="block text-xs font-medium text-slate-300"
            >
              Target Adyar Sector
            </label>
            <select
              id="sector-select"
              value={sectorName}
              onChange={(e) => setSectorName(e.target.value)}
              className="mt-2 w-full rounded-md border border-white/15 bg-[#061022] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
            >
              <option value="Kotturpuram Low-Lying Residential Belt">
                Kotturpuram Low-Lying Residential Belt
              </option>
              <option value="Gandhi Nagar & Canal Bank Road">
                Gandhi Nagar & Canal Bank Road
              </option>
              <option value="Govindarajapuram & Sardar Patel Corridor">
                Govindarajapuram & Sardar Patel Corridor
              </option>
              <option value="Indira Nagar & LB Road Junction">
                Indira Nagar & LB Road Junction
              </option>
              <option value="Besant Nagar Coastal Terrace (Staging)">
                Besant Nagar Coastal Terrace (Staging)
              </option>
            </select>
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`mt-5 flex flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center transition-colors ${
            dragActive
              ? 'border-cyan-400 bg-cyan-500/10'
              : 'border-white/20 bg-[#061022] hover:border-cyan-400/40'
          }`}
        >
          <UploadCloud className="h-9 w-9 text-cyan-400" />
          <p className="mt-3 text-sm font-medium text-white">
            Drag and drop JPG, PNG, WEBP, GeoTIFF, MP4, or WEBM files
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Client-side EXIF GPS & timestamps extracted automatically when present
          </p>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.webp,.tif,.tiff,.mp4,.webm,image/*,video/*"
            onChange={(e) => void processFiles(e.target.files)}
            className="hidden"
          />

          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 inline-flex items-center gap-2 rounded-md bg-white px-4 py-2 text-xs font-semibold text-[#061022] transition-colors hover:bg-cyan-100 disabled:opacity-60 whitespace-nowrap"
          >
            <FolderUp className="h-4 w-4" />
            <span>{uploading ? 'Processing Media...' : 'Browse Local Files'}</span>
          </button>

          {uploading && (
            <div className="mt-4 w-full max-w-sm">
              <div className="mb-1 flex justify-between text-[11px] font-mono text-cyan-300 tabular-nums">
                <span>Processing & Extracting Metadata</span>
                <span>{uploadProgressPct}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-sm bg-white/10">
                <div
                  className="h-full bg-cyan-400 transition-all duration-150"
                  style={{ width: `${uploadProgressPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {validationError && (
          <div className="mt-4 rounded-md border border-rose-400/35 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-200">
            {validationError}
          </div>
        )}

        {uploadFeedback && (
          <div className="mt-4 rounded-md border border-cyan-400/30 bg-cyan-950/30 px-4 py-2.5 text-xs text-cyan-200">
            {uploadFeedback}
          </div>
        )}
      </section>

      {/* Uploaded Media History */}
      <section className="rounded-lg border border-cyan-400/15 bg-[#0A172D]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-white">
              Media Processing History
            </h3>
            <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
              {assets.length} assets ({assets.filter((a) => a.isDemoData).length} simulation baseline ·{' '}
              {assets.filter((a) => !a.isDemoData).length} user uploaded)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search filenames..."
                className="w-44 rounded-md border border-white/15 bg-[#061022] py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                aria-label="Search uploaded media history"
              />
            </div>

            <div className="flex items-center gap-1 rounded-md border border-white/10 bg-[#061022] p-1">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'satellite-image', label: 'Satellite' },
                  { id: 'uav-image', label: 'UAV Img' },
                  { id: 'uav-video', label: 'UAV Video' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setHistoryFilter(tab.id)}
                  className={`rounded-sm px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                    historyFilter === tab.id
                      ? 'bg-white text-[#061022]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="divide-y divide-white/8">
          {filteredAssets.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-slate-400">
              No media assets match your filter.
            </div>
          ) : (
            filteredAssets.map((asset) => (
              <div
                key={asset.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="h-16 w-24 shrink-0 overflow-hidden rounded-md border border-white/10 bg-[#061022] flex items-center justify-center">
                    {asset.sourceType === 'uav-video' ? (
                      <video
                        src={asset.previewUrl}
                        className="h-full w-full object-cover"
                        muted
                        controls
                      />
                    ) : isGeoTiffAsset(asset) ? (
                      <div className="flex flex-col items-center justify-center text-cyan-300">
                        <Layers className="h-5 w-5" />
                        <span className="mt-1 font-mono text-[10px]">GeoTIFF</span>
                      </div>
                    ) : (
                      <img
                        src={asset.previewUrl}
                        alt={asset.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>

                  <div className="min-w-0">
                    <h4 className="truncate text-sm font-semibold text-white">
                      {asset.title}
                    </h4>
                    <p className="mt-1 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1 text-slate-300">
                        {asset.sourceType === 'satellite-image' ? (
                          <Satellite className="h-3.5 w-3.5 text-cyan-400" />
                        ) : asset.sourceType === 'uav-video' ? (
                          <FileVideo className="h-3.5 w-3.5 text-cyan-400" />
                        ) : (
                          <ImageIcon className="h-3.5 w-3.5 text-cyan-400" />
                        )}
                        {sourceTypeLabel(asset.sourceType)}
                      </span>
                      <span className="mx-1.5 text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatBytes(asset.fileSizeBytes)}
                      </span>
                      <span className="mx-1.5 text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <span>{asset.sectorName}</span>
                    </p>
                    <p className="mt-1 text-xs">
                      <span
                        className={`font-medium ${
                          asset.processingStatus === 'Processed (Live)'
                            ? 'text-emerald-400'
                            : asset.isDemoData
                            ? 'text-cyan-300'
                            : 'text-orange-300'
                        }`}
                      >
                        {asset.processingStatus}
                      </span>
                      <span className="mx-1.5 text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        {asset.georef.latitude !== null && asset.georef.longitude !== null
                          ? `${asset.georef.latitude.toFixed(5)}, ${asset.georef.longitude.toFixed(5)}`
                          : 'GPS Metadata Unavailable'}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {asset.sourceType !== 'uav-video' && (
                    <button
                      type="button"
                      onClick={() => onInspectInDetection(asset.id)}
                      className="rounded-md border border-cyan-400/25 bg-cyan-400/10 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-400/20 whitespace-nowrap"
                    >
                      Inspect Detections
                    </button>
                  )}
                  {!asset.isDemoData && (
                    <button
                      type="button"
                      onClick={() => onRemoveAsset(asset.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                      aria-label={`Remove ${asset.filename}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
