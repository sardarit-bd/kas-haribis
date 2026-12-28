'use client';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  StructuredReportRenderer,
  INSTITUTIONAL_HOLDERS_TEMPLATE,
} from '../../bank-directory/full-report/structured-report-renderer';
import RichReportEditor from './rich-report-editor';

type Bank = {
  id: string;
  title: string;
  status: string;
  summary: string;
  comment: string;
  last_updated: string;
  full_report: string;
  sort_order: number;
  institution_type: string;
  website: string;
  logo_url: string;
  researcher: string;
  source_urls: string;
  ownership_details: string;
  iska_details: string;
  internal_notes: string;
  report_pdf_key?: string;
  report_pdf_name?: string;
};
type AccessCode = { id: string; code_hint: string; created_at: string };

const statuses = [
  ['kosher', 'Kosher'],
  ['mehudar', 'Mehudar'],
  ['only-kosher-with-iska', 'Kosher with Heter Iska'],
  ['case-by-case', 'Case by case'],
  ['questionable', 'Questionable'],
  ['no-good', 'Not recommended'],
  ['lack-of-information', 'Insufficient information'],
];

const emptyBank = (order: number): Bank => ({
  id: '',
  title: '',
  status: 'kosher',
  summary: '',
  comment: '',
  last_updated: '',
  full_report: '',
  sort_order: order,
  institution_type: '',
  website: '',
  logo_url: '',
  researcher: '',
  source_urls: '',
  ownership_details: '',
  iska_details: '',
  internal_notes: '',
  report_pdf_key: '',
  report_pdf_name: '',
});

export default function BankManager({
  initialBanks,
}: {
  initialBanks: Bank[];
}) {
  const [banks, setBanks] = useState(initialBanks);
  const [editing, setEditing] = useState<Bank | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Filters & Pagination
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Feedback & Form state
  const [pageMessage, setPageMessage] = useState('');
  const [pageMessageError, setPageMessageError] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [codes, setCodes] = useState<AccessCode[]>([]);
  const [newCode, setNewCode] = useState('');
  const [formVersion, setFormVersion] = useState(0);
  const [draftId, setDraftId] = useState<string>(() => crypto.randomUUID());
  const [draftPdfFile, setDraftPdfFile] = useState<File | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  // Collapsible section state
  const [openSections, setOpenSections] = useState({
    basic: true,
    reports: true,
    sources: false,
    display: false,
  });

  const institutionTypes = useMemo(() => {
    const set = new Set<string>();
    for (const b of banks) {
      const t = (b.institution_type || '').trim();
      if (t) set.add(t);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [banks]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return banks.filter((bank) => {
      if (statusFilter && bank.status !== statusFilter) return false;
      if (typeFilter && (bank.institution_type || '').trim() !== typeFilter)
        return false;
      if (q) {
        const hay = `${bank.title} ${bank.comment} ${bank.institution_type} ${bank.website}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [banks, query, statusFilter, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedBanks = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const hasActiveFilters = Boolean(query.trim() || statusFilter || typeFilter);

  useEffect(() => {
    setPage(1);
  }, [query, statusFilter, typeFilter, pageSize]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        attemptCloseDrawer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const value = editing || {
    ...emptyBank(banks.length + 1),
    id: draftId,
  };

  function clearFilters() {
    setQuery('');
    setStatusFilter('');
    setTypeFilter('');
    setPage(1);
  }

  function resetDrawerState() {
    setEditing(null);
    setDraftPdfFile(null);
    setHasUnsavedChanges(false);
    setMessage('');
    setIsError(false);
    setNewCode('');
    setCodes([]);
    setDraftId(crypto.randomUUID());
    setFormVersion((v) => v + 1);
  }

  function openAddDrawer() {
    resetDrawerState();
    setOpenSections({ basic: true, reports: true, sources: false, display: false });
    setDrawerOpen(true);
  }

  function attemptCloseDrawer() {
    if (isSaving) return;
    if (hasUnsavedChanges || draftPdfFile) {
      const ok =
        typeof window !== 'undefined'
          ? window.confirm(
              'You have unsaved changes. Are you sure you want to close without saving?',
            )
          : true;
      if (!ok) return;
    }
    setDrawerOpen(false);
    resetDrawerState();
  }

  async function reload(): Promise<Bank[] | null> {
    try {
      const response = await fetch('/api/banks', { cache: 'no-store' });
      if (!response.ok) return null;
      const result = (await response.json()) as { banks: Bank[] };
      if (Array.isArray(result?.banks)) {
        setBanks(result.banks);
        return result.banks;
      }
    } catch {
      // ignore background reload failure
    }
    return null;
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    const isNew = !editing;
    const fullReport = String(data.full_report || '');
    if (fullReport.length > 512000) {
      setIsError(true);
      setMessage(
        `Report content (${(fullReport.length / 1024).toFixed(0)} KB) exceeds the maximum 500 KB limit. Inline images must be uploaded via "Add Image / Chart" rather than pasted as raw base64 data.`,
      );
      setIsSaving(false);
      return;
    }
    setIsError(false);
    setIsSaving(true);
    setMessage(isNew ? 'Creating bank record…' : 'Saving bank record…');
    try {
      const response = await fetch('/api/banks', {
        method: isNew ? 'POST' : 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = (await response.json().catch(() => ({}))) as {
        id?: string;
        error?: string;
        saved?: boolean;
      };
      if (!response.ok || !result.saved) {
        setIsError(true);
        setMessage(result.error || `Could not save the bank (HTTP ${response.status}).`);
        setIsSaving(false);
        return;
      }
      const bankId = (data.id as string) || result.id;
      if (!bankId) {
        setIsError(true);
        setMessage('Server did not return a valid bank identifier.');
        setIsSaving(false);
        return;
      }

      let logoUploaded = false;
      const logoFile = (form.elements.namedItem('logo_file') as HTMLInputElement)
        ?.files?.[0];
      if (logoFile && bankId) {
        setMessage('Uploading logo…');
        const logoFd = new FormData();
        logoFd.set('id', bankId);
        logoFd.set('file', logoFile);
        const logoResponse = await fetch('/api/admin/bank-logo', {
          method: 'POST',
          body: logoFd,
        });
        const logoResult = (await logoResponse.json().catch(() => ({}))) as {
          error?: string;
          saved?: boolean;
        };
        if (!logoResponse.ok || !logoResult.saved) {
          const updatedBanks = await reload();
          const targetBank = updatedBanks?.find((b) => b.id === bankId) || ({
            ...(editing || emptyBank(banks.length + 1)),
            ...data,
            id: bankId,
          } as Bank);
          setEditing(targetBank);
          setIsError(true);
          setMessage(
            `Bank record saved, but logo upload failed: ${logoResult.error || 'Upload failed'}. The record is open in Edit mode so you can re-select the logo and retry.`,
          );
          setIsSaving(false);
          return;
        }
        logoUploaded = true;
      }

      let pdfUploaded = false;
      const pdfFileInput = form.elements.namedItem('report_pdf_file') as HTMLInputElement | null;
      const pdfFile = draftPdfFile || pdfFileInput?.files?.[0];
      if (pdfFile && bankId) {
        setMessage('Uploading PDF report…');
        const pdfFd = new FormData();
        pdfFd.set('bankId', bankId);
        pdfFd.set('file', pdfFile);
        const pdfResponse = await fetch('/api/admin/bank-report-pdf', {
          method: 'POST',
          body: pdfFd,
        });
        const pdfResult = (await pdfResponse.json().catch(() => ({}))) as {
          error?: string;
          saved?: boolean;
          key?: string;
          name?: string;
        };
        if (!pdfResponse.ok || !pdfResult.saved) {
          const updatedBanks = await reload();
          const targetBank = updatedBanks?.find((b) => b.id === bankId) || ({
            ...(editing || emptyBank(banks.length + 1)),
            ...data,
            id: bankId,
          } as Bank);
          setEditing(targetBank);
          setIsError(true);
          setMessage(
            `Bank record saved, but PDF report upload failed: ${pdfResult.error || 'Upload failed'}. The record is open in Edit mode so you can re-select the PDF and retry.`,
          );
          setIsSaving(false);
          return;
        }
        pdfUploaded = true;
      }

      await reload();
      if (pdfUploaded && pdfFile) {
        setBanks((prev) =>
          prev.map((b) =>
            b.id === bankId
              ? {
                  ...b,
                  report_pdf_key: b.report_pdf_key || `bank-reports/${bankId}/report.pdf`,
                  report_pdf_name: b.report_pdf_name || pdfFile.name,
                }
              : b,
          ),
        );
      }

      const pdfInput = form.elements.namedItem('report_pdf_file') as HTMLInputElement | null;
      if (pdfInput) pdfInput.value = '';
      const logoInput = form.elements.namedItem('logo_file') as HTMLInputElement | null;
      if (logoInput) logoInput.value = '';

      const extras: string[] = [];
      if (pdfUploaded) extras.push('PDF document attached.');
      if (logoUploaded) extras.push('Logo uploaded.');

      setDrawerOpen(false);
      resetDrawerState();
      setPageMessageError(false);
      setPageMessage(
        isNew
          ? `Bank "${String(data.title || '').trim()}" created successfully.${extras.length ? ' ' + extras.join(' ') : ''}`
          : `Bank "${String(data.title || '').trim()}" updated successfully.${extras.length ? ' ' + extras.join(' ') : ''}`,
      );
    } catch (err: any) {
      setIsError(true);
      setMessage(err?.message || 'A network error occurred while saving the bank.');
    } finally {
      setIsSaving(false);
    }
  }

  async function remove(bank: Bank) {
    if (!confirm(`Remove ${bank.title} from the bank directory?`)) return;
    try {
      const response = await fetch(
        `/api/banks?id=${encodeURIComponent(bank.id)}`,
        { method: 'DELETE' },
      );
      const result = (await response.json().catch(() => ({}))) as {
        error?: string;
        deleted?: boolean;
      };
      if (!response.ok || !result.deleted) {
        setPageMessageError(true);
        setPageMessage(result.error || 'The bank could not be removed.');
        return;
      }
      setPageMessageError(false);
      setBanks((current) => current.filter((item) => item.id !== bank.id));
      if (editing?.id === bank.id) {
        setDrawerOpen(false);
        resetDrawerState();
      }
      setPageMessage(`${bank.title} was removed from the directory.`);
    } catch (err: any) {
      setPageMessageError(true);
      setPageMessage(`The bank could not be removed: ${err?.message || 'Network error'}`);
    }
  }

  async function removePdf(bankId: string) {
    if (!confirm('Are you sure you want to remove the attached original PDF from this bank?')) return;
    try {
      setMessage('Removing attached PDF…');
      const res = await fetch(`/api/admin/bank-report-pdf?bankId=${encodeURIComponent(bankId)}`, {
        method: 'DELETE',
      });
      const data = (await res.json().catch(() => ({}))) as any;
      if (!res.ok || !data.deleted) {
        throw new Error(data.error || 'Could not remove attached PDF');
      }
      await reload();
      if (editing?.id === bankId) {
        setEditing((prev) => (prev ? { ...prev, report_pdf_key: '', report_pdf_name: '' } : null));
      }
      setIsError(false);
      setMessage('Attached PDF removed.');
    } catch (err: any) {
      setIsError(true);
      setMessage(err.message || 'Error removing PDF.');
    }
  }

  async function loadCodes(bankId: string) {
    const result = (await fetch(
      `/api/admin/bank-report-codes?bankId=${encodeURIComponent(bankId)}`,
    ).then((response) => response.json())) as { codes?: AccessCode[] };
    setCodes(result.codes || []);
  }

  async function createCode() {
    if (!editing) return;
    setNewCode('');
    const response = await fetch('/api/admin/bank-report-codes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ bankId: editing.id }),
    });
    const result = (await response.json()) as { code?: string; error?: string };
    if (!response.ok || !result.code) {
      setIsError(true);
      setMessage(result.error || 'The access code could not be created.');
      return;
    }
    setNewCode(result.code);
    setIsError(false);
    setMessage('New access code created. Copy it now and give it to the visitor.');
    loadCodes(editing.id);
  }

  async function removeCode(id: string) {
    if (!confirm('Remove this access code? It will stop working immediately.'))
      return;
    await fetch(`/api/admin/bank-report-codes?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (editing) loadCodes(editing.id);
  }

  function edit(bank: Bank) {
    if (draftPdfFile) {
      const confirmDiscard =
        typeof window !== 'undefined'
          ? window.confirm(
              `You have selected a PDF ("${draftPdfFile.name}") that has not been saved yet. Switching to ${bank.title} will discard this selection. Do you want to proceed?`,
            )
          : true;
      if (!confirmDiscard) return;
    }
    setDraftPdfFile(null);
    const pdfInput = formRef.current?.elements.namedItem(
      'report_pdf_file',
    ) as HTMLInputElement | null;
    if (pdfInput) pdfInput.value = '';
    const logoInput = formRef.current?.elements.namedItem(
      'logo_file',
    ) as HTMLInputElement | null;
    if (logoInput) logoInput.value = '';
    setHasUnsavedChanges(false);
    setEditing(bank);
    setMessage('');
    setIsError(false);
    setNewCode('');
    setOpenSections({ basic: true, reports: true, sources: true, display: false });
    loadCodes(bank.id);
    setDrawerOpen(true);
  }

  function toggleSection(key: keyof typeof openSections) {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <div className="space-y-6">
      {/* Clean Bank Manager Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Bank Manager
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage bank listings, protected full reports, and access codes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href="/bank-directory"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors"
          >
            <span>View public directory</span>
            <span aria-hidden="true">→</span>
          </a>
          <button
            type="button"
            onClick={openAddDrawer}
            className="inline-flex items-center gap-2 rounded-lg bg-[#102a43] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#173f5f] focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 transition-colors cursor-pointer"
          >
            <span className="text-amber-400 font-bold text-base leading-none">+</span>
            <span>Add New Bank</span>
          </button>
        </div>
      </div>

      {/* Page-level Success / Error Banner */}
      {pageMessage && (
        <div
          role={pageMessageError ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm font-medium ${
            pageMessageError
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          <div className="flex items-center gap-2">
            <span>{pageMessageError ? '⚠️' : '✓'}</span>
            <span>{pageMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setPageMessage('')}
            aria-label="Dismiss notification"
            className="text-xs font-semibold opacity-70 hover:opacity-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Primary Content: Bank Directory Card */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {/* Filter & Search Toolbar */}
        <div className="border-b border-slate-200 bg-slate-50/70 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
                  Search Directory
                </label>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by bank name, comment, or type…"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
                  Status
                </label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                >
                  <option value="">All statuses</option>
                  {statuses.map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
                  Institution Type
                </label>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                >
                  <option value="">All types</option>
                  {institutionTypes.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 lg:justify-end">
              <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                {filtered.length === banks.length
                  ? `${banks.length} total banks`
                  : `${filtered.length} of ${banks.length} banks`}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Responsive Bank Table */}
        <div className="overflow-x-auto">
          {paginatedBanks.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-base font-semibold text-slate-900">No banks found</p>
              <p className="mt-1 text-sm text-slate-500">
                {hasActiveFilters
                  ? 'Try adjusting or clearing your search and filter criteria.'
                  : 'Get started by adding your first bank to the directory.'}
              </p>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 inline-flex items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Clear filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openAddDrawer}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#102a43] px-4 py-2 text-sm font-semibold text-white hover:bg-[#173f5f] cursor-pointer"
                >
                  <span>+ Add New Bank</span>
                </button>
              )}
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pl-4 pr-3 w-16">Logo</th>
                  <th className="py-3 px-3">Bank / Institution</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Comment & Updated</th>
                  <th className="py-3 px-3">Reports</th>
                  <th className="py-3 pl-3 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {paginatedBanks.map((bank) => (
                  <tr
                    key={bank.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3 pl-4 pr-3 align-middle">
                      {bank.logo_url ? (
                        <img
                          src={bank.logo_url}
                          alt={bank.title}
                          className="h-10 w-10 rounded-lg border border-slate-200 bg-white object-contain p-1"
                        />
                      ) : (
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#102a43] text-sm font-bold text-white">
                          {bank.title.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 align-middle">
                      <div className="font-semibold text-slate-900">
                        {bank.title}
                      </div>
                      {bank.website && (
                        <a
                          href={bank.website}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-0.5 inline-block text-xs font-medium text-amber-700 hover:text-amber-800 hover:underline"
                        >
                          Website ↗
                        </a>
                      )}
                    </td>
                    <td className="py-3 px-3 align-middle text-xs text-slate-600">
                      {bank.institution_type || (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3 align-middle">
                      <i className={`bankStatus status-${bank.status}`}>
                        {statuses.find((s) => s[0] === bank.status)?.[1] ||
                          bank.status}
                      </i>
                    </td>
                    <td className="py-3 px-3 align-middle max-w-xs">
                      <p className="m-0 text-xs text-slate-700 line-clamp-2 leading-relaxed">
                        {bank.comment || (
                          <span className="italic text-slate-400">
                            No comment
                          </span>
                        )}
                      </p>
                      {bank.last_updated && (
                        <time className="mt-1 block text-[11px] text-slate-500">
                          Updated{' '}
                          {new Date(
                            `${bank.last_updated}T00:00:00`,
                          ).toLocaleDateString('en-US')}
                        </time>
                      )}
                    </td>
                    <td className="py-3 px-3 align-middle">
                      <div className="flex flex-col items-start gap-1">
                        {bank.full_report ? (
                          <span className="inline-block rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                            $15 WEB REPORT
                          </span>
                        ) : null}
                        {bank.report_pdf_key ? (
                          <span className="inline-block rounded border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
                            📄 SOURCE PDF
                          </span>
                        ) : null}
                        {!bank.full_report && !bank.report_pdf_key && (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 pl-3 pr-4 align-middle text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => edit(bank)}
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(bank)}
                          className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Footer */}
        {filtered.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3 text-xs text-slate-600">
              <span>
                Showing{' '}
                <strong className="text-slate-900">
                  {(safePage - 1) * pageSize + 1}–
                  {Math.min(safePage * pageSize, filtered.length)}
                </strong>{' '}
                of <strong className="text-slate-900">{filtered.length}</strong>
              </span>
              <label className="inline-flex items-center gap-1.5">
                <span>Rows:</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
                >
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </label>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                ← Previous
              </button>
              <span className="px-2 text-xs font-medium text-slate-600">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Slide-Over Drawer for Add / Edit Bank */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={editing ? `Edit ${editing.title}` : 'Add New Bank'}
          onClick={(e) => {
            if (e.target === e.currentTarget) attemptCloseDrawer();
          }}
        >
          <div className="flex h-full w-full max-w-4xl flex-col bg-white shadow-2xl">
            {/* Sticky Drawer Header */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                  {editing ? 'Edit Bank' : 'New Bank'}
                </p>
                <h2 className="text-lg font-bold text-slate-900">
                  {editing ? editing.title : 'Add a bank or lender'}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {editing && (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => {
                      if (hasUnsavedChanges || draftPdfFile) {
                        const ok =
                          typeof window !== 'undefined'
                            ? window.confirm(
                                'You have unsaved changes. Switch to adding a new bank and discard them?',
                              )
                            : true;
                        if (!ok) return;
                      }
                      setDraftPdfFile(null);
                      const pdfInput = formRef.current?.elements.namedItem(
                        'report_pdf_file',
                      ) as HTMLInputElement | null;
                      if (pdfInput) pdfInput.value = '';
                      const logoInput = formRef.current?.elements.namedItem(
                        'logo_file',
                      ) as HTMLInputElement | null;
                      if (logoInput) logoInput.value = '';
                      resetDrawerState();
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                  >
                    ← Back to add bank
                  </button>
                )}
                <button
                  type="button"
                  onClick={attemptCloseDrawer}
                  disabled={isSaving}
                  aria-label="Close drawer"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  ✕ Close
                </button>
              </div>
            </div>

            {/* Scrollable Drawer Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {message && (
                <div
                  role="alert"
                  className={`mb-5 flex items-center gap-2 rounded-lg border-l-4 px-4 py-3 text-sm font-medium ${
                    isError
                      ? 'border-red-500 bg-red-50 text-red-900'
                      : 'border-emerald-500 bg-emerald-50 text-emerald-900'
                  }`}
                >
                  <span>{isError ? '⚠️' : '✓'}</span>
                  <span>{message}</span>
                </div>
              )}

              <form
                id="bank-drawer-form"
                ref={formRef}
                key={editing ? editing.id : `draft-${draftId}-${formVersion}`}
                onSubmit={save}
                onChange={() => setHasUnsavedChanges(true)}
                className="space-y-5"
              >
                <input type="hidden" name="id" value={value.id} />
                <input type="hidden" name="logo_url" value={value.logo_url || ''} />
                <input type="hidden" name="report_pdf_key" value={value.report_pdf_key || ''} />
                <input type="hidden" name="report_pdf_name" value={value.report_pdf_name || ''} />

                {/* Section 1: Basic Information */}
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleSection('basic')}
                    className="flex w-full items-center justify-between bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <span>1. Basic Information</span>
                    <span className="text-xs text-slate-500">
                      {openSections.basic ? '▾ Hide' : '▸ Show'}
                    </span>
                  </button>
                  <div className={openSections.basic ? 'p-4 space-y-4' : 'hidden'}>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <label className="block text-sm font-medium text-slate-700">
                        Bank or institution name
                        <input
                          name="title"
                          defaultValue={value.title}
                          required
                          placeholder="Enter the full bank name"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </label>
                      <label className="block text-sm font-medium text-slate-700">
                        Institution type
                        <input
                          name="institution_type"
                          defaultValue={value.institution_type}
                          placeholder="Public bank, private lender…"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </label>
                      <label className="block text-sm font-medium text-slate-700">
                        Directory status
                        <select
                          name="status"
                          defaultValue={value.status}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        >
                          {statuses.map(([key, label]) => (
                            <option value={key} key={key}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block text-sm font-medium text-slate-700">
                        Institution website
                        <input
                          name="website"
                          type="url"
                          defaultValue={value.website}
                          placeholder="https://…"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </label>
                    </div>
                    <label className="block text-sm font-medium text-slate-700">
                      Comment shown with this bank
                      <textarea
                        name="comment"
                        rows={3}
                        defaultValue={value.comment}
                        placeholder="Add a special note, warning, clarification, or current update."
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                      <small className="mt-1 block text-xs text-slate-500">
                        This comment will appear publicly when visitors open this bank.
                      </small>
                    </label>
                  </div>
                </div>

                {/* Section 2: Research & Reports */}
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleSection('reports')}
                    className="flex w-full items-center justify-between bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <span>2. Research & Reports</span>
                    <span className="text-xs text-slate-500">
                      {openSections.reports ? '▾ Hide' : '▸ Show'}
                    </span>
                  </button>
                  <div className={openSections.reports ? 'p-4 space-y-4' : 'hidden'}>
                    <FullReportEditor
                      defaultValue={value.full_report}
                      bankId={editing ? editing.id : ''}
                      bankTitle={editing ? editing.title : ''}
                      pdfKey={editing ? editing.report_pdf_key : ''}
                      pdfName={editing ? editing.report_pdf_name : ''}
                      draftPdfFile={draftPdfFile}
                      onDraftPdfChange={(file) => {
                        setDraftPdfFile(file);
                        setHasUnsavedChanges(true);
                        const pdfInput = formRef.current?.elements.namedItem(
                          'report_pdf_file',
                        ) as HTMLInputElement | null;
                        if (pdfInput) {
                          if (!file) {
                            pdfInput.value = '';
                          } else if (typeof DataTransfer !== 'undefined') {
                            try {
                              const dt = new DataTransfer();
                              dt.items.add(file);
                              pdfInput.files = dt.files;
                            } catch {}
                          }
                        }
                      }}
                      onPdfChange={(key, name) => {
                        setEditing((prev) =>
                          prev
                            ? { ...prev, report_pdf_key: key, report_pdf_name: name }
                            : null,
                        );
                        reload();
                      }}
                    />
                    <label className="block text-sm font-medium text-slate-700">
                      Research summary
                      <textarea
                        name="summary"
                        rows={4}
                        defaultValue={value.summary}
                        placeholder="Enter the research findings or Heter Iska information."
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                    </label>
                    <label className="block text-sm font-medium text-slate-700">
                      Ownership and control research
                      <textarea
                        name="ownership_details"
                        rows={4}
                        defaultValue={value.ownership_details}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                    </label>
                  </div>
                </div>

                {/* Section 3: Sources & Documentation */}
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleSection('sources')}
                    className="flex w-full items-center justify-between bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <span>3. Sources & Documentation</span>
                    <span className="text-xs text-slate-500">
                      {openSections.sources ? '▾ Hide' : '▸ Show'}
                    </span>
                  </button>
                  <div className={openSections.sources ? 'p-4 space-y-4' : 'hidden'}>
                    <label className="block text-sm font-medium text-slate-700">
                      Heter Iska details
                      <textarea
                        name="iska_details"
                        rows={3}
                        defaultValue={value.iska_details}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                    </label>
                    <label className="block text-sm font-medium text-slate-700">
                      Source links
                      <textarea
                        name="source_urls"
                        rows={3}
                        defaultValue={value.source_urls}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                    </label>
                    <label className="block text-sm font-medium text-slate-700">
                      Private administrator notes
                      <textarea
                        name="internal_notes"
                        rows={3}
                        defaultValue={value.internal_notes}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                    </label>

                    {/* Official Source PDF Document Attachment Card */}
                    <div className="pdfAttachmentSection rounded-lg border border-slate-300 bg-slate-50 p-4">
                      <div className="mb-2 flex items-center justify-between">
                        <strong className="text-xs font-bold text-slate-800">
                          Official Source Document (Original PDF)
                        </strong>
                        {value.report_pdf_key && (
                          <span className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-800">
                            PDF ATTACHED
                          </span>
                        )}
                      </div>

                      {value.report_pdf_key ? (
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs text-slate-700">
                            📄 <strong>{value.report_pdf_name || 'Attached PDF Document'}</strong>
                          </div>
                          <div className="flex gap-2">
                            <a
                              href={`/api/bank-report-pdf?bankId=${encodeURIComponent(value.id)}&download=1`}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                            >
                              Download / View ↗
                            </a>
                            <button
                              type="button"
                              onClick={() => removePdf(value.id)}
                              className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                            >
                              Remove PDF
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="mb-2 text-xs text-slate-500">
                          No original PDF attached yet. Attach the official source PDF document to preserve complex vector charts, analyst signatures, and original formatting.
                        </p>
                      )}

                      <label className="block">
                        <span className="mb-1 block text-xs font-semibold text-slate-600">
                          {value.report_pdf_key
                            ? 'Replace Attached PDF (max 25 MB):'
                            : 'Attach PDF Document (max 25 MB):'}
                        </span>
                        <input
                          name="report_pdf_file"
                          type="file"
                          accept="application/pdf"
                          className="text-xs text-slate-700"
                          onChange={(e) => {
                            const f = e.target.files?.[0] || null;
                            setDraftPdfFile(f);
                            setHasUnsavedChanges(true);
                          }}
                        />
                        {draftPdfFile && (
                          <div className="mt-2 flex items-center justify-between rounded border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
                            <span>
                              Selected for upload: <strong>{draftPdfFile.name}</strong> (
                              {(draftPdfFile.size / (1024 * 1024)).toFixed(1)} MB)
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setDraftPdfFile(null);
                                const pdfInput = formRef.current?.elements.namedItem(
                                  'report_pdf_file',
                                ) as HTMLInputElement | null;
                                if (pdfInput) pdfInput.value = '';
                              }}
                              className="text-xs font-semibold text-red-700 underline cursor-pointer"
                            >
                              Cancel selection
                            </button>
                          </div>
                        )}
                        <small className="mt-1 block text-[11px] text-slate-500">
                          Official source PDF is available in the public report as a downloadable document and embedded in the Original PDF Viewer tab.
                        </small>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Section 4: Display Settings */}
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleSection('display')}
                    className="flex w-full items-center justify-between bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <span>4. Display Settings</span>
                    <span className="text-xs text-slate-500">
                      {openSections.display ? '▾ Hide' : '▸ Show'}
                    </span>
                  </button>
                  <div className={openSections.display ? 'p-4 space-y-4' : 'hidden'}>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <label className="block text-sm font-medium text-slate-700">
                        Researcher
                        <input
                          name="researcher"
                          defaultValue={value.researcher}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </label>
                      <label className="block text-sm font-medium text-slate-700">
                        Last updated date
                        <input
                          name="last_updated"
                          type="date"
                          defaultValue={value.last_updated}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                        <small className="mt-1 block text-xs text-slate-500">
                          This date will be displayed publicly.
                        </small>
                      </label>
                      <label className="block text-sm font-medium text-slate-700">
                        Display order
                        <input
                          name="sort_order"
                          type="number"
                          min="0"
                          defaultValue={value.sort_order}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </label>
                    </div>

                    <label className="block text-sm font-medium text-slate-700">
                      Bank or Lender Logo / Image
                      <input
                        name="logo_file"
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                        className="mt-1 block w-full text-xs text-slate-700"
                      />
                      <small className="mt-1 block text-xs text-slate-500">
                        Upload logo image (PNG, JPG, WebP, SVG). Will be displayed in admin table and public cards.
                      </small>
                    </label>
                    {value.logo_url && (
                      <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                        <img
                          className="h-12 w-12 rounded border border-slate-300 bg-white object-contain p-1"
                          src={value.logo_url}
                          alt="Current institution logo"
                        />
                        <div>
                          <strong className="block text-xs font-semibold text-slate-800">
                            Current Logo
                          </strong>
                          <small className="block break-all text-[11px] text-slate-500">
                            {value.logo_url}
                          </small>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </form>

              {/* Access Codes Manager (Edit mode only) */}
              {editing && (
                <section className="bankCodeManager mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Full report access codes
                      </h3>
                      <p className="text-xs text-slate-600">
                        Create a free-access code to give to a specific visitor. Codes can be removed at any time.
                      </p>
                    </div>
                    <button
                      className="rounded-lg bg-[#102a43] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#173f5f] cursor-pointer"
                      type="button"
                      onClick={createCode}
                    >
                      Generate new code
                    </button>
                  </div>
                  {newCode && (
                    <div className="newAccessCode mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2">
                      <div>
                        <small className="block text-[10px] font-bold uppercase text-amber-800">
                          NEW CODE — COPY NOW
                        </small>
                        <strong className="font-mono text-sm text-slate-900">
                          {newCode}
                        </strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigator.clipboard.writeText(newCode)}
                        className="rounded border border-amber-400 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                      >
                        Copy code
                      </button>
                    </div>
                  )}
                  <div className="accessCodeList mt-3 space-y-2">
                    {codes.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No access codes created for this bank.
                      </p>
                    ) : (
                      codes.map((code) => (
                        <article
                          key={code.id}
                          className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <span>
                            <b className="font-mono text-slate-900">{code.code_hint}</b>{' '}
                            <small className="text-slate-500">
                              Created {new Date(code.created_at).toLocaleDateString('en-US')}
                            </small>
                          </span>
                          <button
                            type="button"
                            onClick={() => removeCode(code.id)}
                            className="font-semibold text-red-600 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </article>
                      ))
                    )}
                  </div>
                </section>
              )}
            </div>

            {/* Sticky Drawer Footer */}
            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-4">
              <span className="text-xs text-slate-500">
                {hasUnsavedChanges ? 'Unsaved changes' : 'All changes up to date'}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={attemptCloseDrawer}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="bank-drawer-form"
                  disabled={isSaving}
                  className="rounded-lg bg-[#102a43] px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#173f5f] disabled:opacity-50 cursor-pointer"
                >
                  {isSaving
                    ? 'Saving…'
                    : editing
                      ? 'Save bank changes'
                      : 'Add bank'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FullReportEditor({
  defaultValue,
  bankId,
  bankTitle,
  pdfKey,
  pdfName,
  draftPdfFile,
  onDraftPdfChange,
  onPdfChange,
}: {
  defaultValue: string;
  bankId?: string;
  bankTitle?: string;
  pdfKey?: string;
  pdfName?: string;
  draftPdfFile?: File | null;
  onDraftPdfChange?: (file: File | null) => void;
  onPdfChange?: (pdfKey: string, pdfName: string) => void;
}) {
  const [useRich, setUseRich] = useState(true);
  const [text, setText] = useState(defaultValue);
  const [view, setView] = useState<'edit' | 'preview'>('edit');

  function insertTemplate() {
    const separator = text.trim() ? '\n\n' : '';
    setText((prev) => prev + separator + INSTITUTIONAL_HOLDERS_TEMPLATE);
    setView('edit');
  }

  return (
    <div className="fullReportEditorSection">
      {useRich ? (
        <div>
          <RichReportEditor
            defaultValue={defaultValue}
            bankId={bankId || ''}
            bankTitle={bankTitle}
            pdfKey={pdfKey}
            pdfName={pdfName}
            draftPdf={draftPdfFile}
            onDraftPdfSelect={onDraftPdfChange}
            onPdfChange={onPdfChange}
            name="full_report"
          />
          <div style={{ textAlign: 'right', marginTop: '-12px', marginBottom: '14px' }}>
            <button
              type="button"
              onClick={() => {
                setText(defaultValue);
                setUseRich(false);
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#64748b',
                fontSize: '11px',
                textDecoration: 'underline',
                cursor: 'pointer',
              }}
            >
              Switch to plain Markdown textarea
            </button>
          </div>
        </div>
      ) : (
        <div className="fullReportEditor" style={{ margin: '20px 0' }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              marginBottom: '8px',
            }}
          >
            <span style={{ fontWeight: 'bold', fontSize: '14px', color: '#1e293b' }}>
              Protected full report (Plain Markdown)
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setUseRich(true)}
                style={{
                  padding: '4px 10px',
                  fontSize: '12px',
                  fontWeight: 600,
                  background: '#f8fafc',
                  color: '#102a43',
                  border: '1px solid #cbd5e1',
                  borderRadius: '4px',
                  cursor: 'pointer',
                }}
              >
                Switch to Rich Editor
              </button>
              <button
                type="button"
                onClick={insertTemplate}
                style={{
                  padding: '4px 10px',
                  fontSize: '12px',
                  fontWeight: 600,
                  background: '#f1f5f9',
                  color: '#334155',
                  border: '1px solid #cbd5e1',
                  borderRadius: '4px',
                  cursor: 'pointer',
                }}
              >
                + Insert Table Template
              </button>
              <div
                style={{
                  display: 'inline-flex',
                  border: '1px solid #cbd5e1',
                  borderRadius: '4px',
                  overflow: 'hidden',
                  background: '#f8fafc',
                }}
              >
                <button
                  type="button"
                  onClick={() => setView('edit')}
                  style={{
                    padding: '4px 12px',
                    fontSize: '12px',
                    fontWeight: 600,
                    border: 'none',
                    cursor: 'pointer',
                    background: view === 'edit' ? '#102a43' : 'transparent',
                    color: view === 'edit' ? '#ffffff' : '#475569',
                  }}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setView('preview')}
                  style={{
                    padding: '4px 12px',
                    fontSize: '12px',
                    fontWeight: 600,
                    border: 'none',
                    cursor: 'pointer',
                    background: view === 'preview' ? '#102a43' : 'transparent',
                    color: view === 'preview' ? '#ffffff' : '#475569',
                  }}
                >
                  Preview
                </button>
              </div>
            </div>
          </div>

          {view === 'edit' ? (
            <textarea
              name="full_report"
              rows={12}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Enter the complete detailed report in Markdown or plain text."
              style={{ width: '100%', fontFamily: 'monospace', fontSize: '13px' }}
            />
          ) : (
            <div
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                padding: '16px',
                background: '#ffffff',
                minHeight: '220px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
              }}
            >
              <input type="hidden" name="full_report" value={text} />
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: 'bold',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: '#94a3b8',
                  marginBottom: '8px',
                  borderBottom: '1px solid #f1f5f9',
                  paddingBottom: '4px',
                }}
              >
                Live Website Preview
              </div>
              <StructuredReportRenderer content={text} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
