'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { backend, backendFormData } from '@/lib/api';
import { Icon } from '@/components/shared/icons';

type WelcomeSlide = {
  id: string;
  slideKey: string | null;
  isDefault: boolean;
  title: string;
  description: string;
  hasImage: boolean;
  imageVersion: string | null;
  isVisible: boolean;
  sortOrder: number;
};

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export function WelcomeSlidesManager() {
  const [slides, setSlides] = useState<WelcomeSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // New slide form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isVisible, setIsVisible] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  // Inline editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');

  async function loadSlides(signal?: AbortSignal) {
    setError('');
    try {
      const data = await backend<{ items: WelcomeSlide[] }>(
        '/admin/welcome-slides',
        'GET',
        undefined,
        signal,
      );
      if (!signal?.aborted) setSlides(data.items ?? []);
    } catch (cause) {
      if (!signal?.aborted) {
        setError(cause instanceof Error ? cause.message : 'Could not load welcome slides.');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    void loadSlides(controller.signal);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!imageFile) {
      setImagePreview(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating) return;
    if (!title.trim() || !description.trim()) {
      setError('Enter both a slide title and description.');
      return;
    }
    setCreating(true);
    setError('');
    setNotice('');
    try {
      const form = new FormData();
      form.set('title', title.trim());
      form.set('description', description.trim());
      form.set('isVisible', String(isVisible));
      if (imageFile) form.set('file', imageFile);
      await backendFormData('/admin/welcome-slides', form, 'POST');
      setTitle('');
      setDescription('');
      setIsVisible(true);
      setImageFile(null);
      if (fileInput.current) fileInput.current.value = '';
      setNotice('New slide added to the Flutter Get Started carousel.');
      await loadSlides();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create slide.');
    } finally {
      setCreating(false);
    }
  }

  async function toggleVisible(slide: WelcomeSlide) {
    if (busyId) return;
    setBusyId(slide.id);
    setError('');
    setNotice('');
    try {
      const updated = await backend<WelcomeSlide>(`/admin/welcome-slides/${slide.id}`, 'PATCH', {
        isVisible: !slide.isVisible,
      });
      setSlides((current) => current.map((s) => (s.id === slide.id ? updated : s)));
      setNotice(
        updated.isVisible
          ? `"${updated.title}" will now show in the app carousel.`
          : `"${updated.title}" is now hidden from the app carousel.`,
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update visibility.');
    } finally {
      setBusyId(null);
    }
  }

  async function saveEdit(slide: WelcomeSlide) {
    if (busyId) return;
    setBusyId(slide.id);
    setError('');
    setNotice('');
    try {
      const updated = await backend<WelcomeSlide>(`/admin/welcome-slides/${slide.id}`, 'PATCH', {
        title: editTitle.trim(),
        description: editDescription.trim(),
      });
      setSlides((current) => current.map((s) => (s.id === slide.id ? updated : s)));
      setEditingId(null);
      setNotice(`Updated "${updated.title}".`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save slide text.');
    } finally {
      setBusyId(null);
    }
  }

  async function moveSlide(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (busyId || target < 0 || target >= slides.length) return;
    const current = slides[index]!;
    const neighbor = slides[target]!;
    setBusyId(current.id);
    setError('');
    try {
      await Promise.all([
        backend(`/admin/welcome-slides/${current.id}`, 'PATCH', { sortOrder: neighbor.sortOrder }),
        backend(`/admin/welcome-slides/${neighbor.id}`, 'PATCH', { sortOrder: current.sortOrder }),
      ]);
      await loadSlides();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not reorder slides.');
    } finally {
      setBusyId(null);
    }
  }

  async function replaceImage(slide: WelcomeSlide, file: File) {
    if (!IMAGE_TYPES.includes(file.type)) {
      setError('Choose a PNG, JPEG, or WebP image.');
      return;
    }
    if (file.size > IMAGE_MAX_BYTES) {
      setError('Image must be 5 MB or smaller.');
      return;
    }
    setBusyId(slide.id);
    setError('');
    setNotice('');
    try {
      const form = new FormData();
      form.set('file', file);
      await backendFormData(`/admin/welcome-slides/${slide.id}/image`, form, 'PUT');
      setNotice(`Updated PNG image for "${slide.title}".`);
      await loadSlides();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not upload slide image.');
    } finally {
      setBusyId(null);
    }
  }

  async function resetImage(slide: WelcomeSlide) {
    if (busyId) return;
    setBusyId(slide.id);
    setError('');
    setNotice('');
    try {
      await backend(`/admin/welcome-slides/${slide.id}/image`, 'DELETE');
      setNotice(`Restored default artwork for "${slide.title}".`);
      await loadSlides();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not remove custom image.');
    } finally {
      setBusyId(null);
    }
  }

  async function deleteSlide(slide: WelcomeSlide) {
    if (busyId || slide.isDefault) return;
    setBusyId(slide.id);
    setError('');
    setNotice('');
    try {
      await backend(`/admin/welcome-slides/${slide.id}`, 'DELETE');
      setSlides((current) => current.filter((s) => s.id !== slide.id));
      setNotice(`Deleted custom slide "${slide.title}".`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not delete slide.');
    } finally {
      setBusyId(null);
    }
  }

  const visibleCount = slides.filter((s) => s.isVisible).length;

  return (
    <div className="flex flex-col gap-5 pb-6">
      {notice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-tb-primary/20 bg-tb-primary-soft px-4 py-3 text-[13px] font-medium text-tb-primary-ink"
        >
          <Icon name="check" size={16} />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-tb-danger/20 bg-tb-danger-soft px-4 py-3 text-[13px] font-medium text-tb-danger"
        >
          <Icon name="complaints" size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left: Slides checklist */}
        <section className="flex flex-col gap-4 rounded-[20px] border border-tb-border bg-tb-surface p-5 xl:col-span-7">
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-semibold text-tb-ink">
                Flutter Get Started Carousel Slides
              </h2>
              <p className="mt-0.5 text-[12.5px] text-tb-ink-muted">
                Tick or untick slides to show or hide them in the mobile app onboarding carousel.
                Currently showing <strong className="text-tb-ink">{visibleCount}</strong> of{' '}
                {slides.length} slides.
              </p>
            </div>
            <button
              type="button"
              disabled={loading || busyId !== null}
              onClick={() => void loadSlides()}
              className="cursor-pointer appearance-none rounded-full border border-tb-border bg-tb-surface px-3.5 py-1.5 text-[12px] font-medium text-tb-ink-muted hover:text-tb-ink"
            >
              Refresh
            </button>
          </header>

          {loading ? (
            <div className="flex flex-col gap-3">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-[96px] animate-pulse rounded-2xl border border-tb-border bg-tb-surface-muted/60"
                />
              ))}
            </div>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {slides.map((slide, index) => {
                const isBusy = busyId === slide.id;
                const isEditing = editingId === slide.id;
                return (
                  <li
                    key={slide.id}
                    className={`rounded-2xl border p-4 transition-colors ${
                      slide.isVisible
                        ? 'border-tb-border bg-tb-surface'
                        : 'border-tb-border/70 bg-tb-surface-muted/50 opacity-80'
                    }`}
                  >
                    <div className="flex flex-wrap items-start gap-4">
                      {/* Tick / Untick visibility checkbox */}
                      <label className="mt-1 flex cursor-pointer items-center gap-2 select-none">
                        <input
                          type="checkbox"
                          checked={slide.isVisible}
                          disabled={busyId !== null}
                          aria-label={`Show "${slide.title}" in Get Started carousel`}
                          onChange={() => void toggleVisible(slide)}
                          className="h-4.5 w-4.5 cursor-pointer accent-tb-primary"
                        />
                      </label>

                      {/* PNG Thumbnail */}
                      <div className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-tb-border bg-tb-surface-muted">
                        {slide.hasImage ? (
                          // eslint-disable-next-line @next/next/no-img-element -- Authenticated slide image route.
                          <img
                            src={`/api/backend/admin/welcome-slides/${slide.id}/image?v=${slide.imageVersion ?? '1'}`}
                            alt={slide.title}
                            className="h-full w-full object-contain p-1"
                          />
                        ) : (
                          <span className="px-1 text-center text-[10px] font-medium text-tb-ink-muted">
                            {slide.isDefault ? 'Built-in art' : 'No PNG'}
                          </span>
                        )}
                      </div>

                      {/* Text & Controls */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold text-tb-ink-muted">
                            #{index + 1}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                              slide.isDefault
                                ? 'bg-tb-surface-muted text-tb-ink-muted'
                                : 'bg-tb-primary-soft text-tb-primary-ink'
                            }`}
                          >
                            {slide.isDefault ? 'Default' : 'Custom'}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                              slide.isVisible
                                ? 'bg-tb-primary-soft text-tb-primary-ink'
                                : 'bg-tb-danger-soft text-tb-danger'
                            }`}
                          >
                            {slide.isVisible ? 'Shown' : 'Hidden'}
                          </span>
                        </div>

                        {isEditing ? (
                          <div className="mt-2 flex flex-col gap-2">
                            <input
                              className="form-input"
                              type="text"
                              maxLength={120}
                              value={editTitle}
                              disabled={isBusy}
                              onChange={(e) => setEditTitle(e.target.value)}
                            />
                            <textarea
                              className="form-input"
                              rows={2}
                              maxLength={500}
                              value={editDescription}
                              disabled={isBusy}
                              onChange={(e) => setEditDescription(e.target.value)}
                            />
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={isBusy || !editTitle.trim() || !editDescription.trim()}
                                onClick={() => void saveEdit(slide)}
                                className="cursor-pointer appearance-none rounded-full border-0 bg-tb-primary px-3.5 py-1.5 text-[12px] font-semibold text-white"
                              >
                                {isBusy ? 'Saving…' : 'Save text'}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setEditingId(null)}
                                className="cursor-pointer appearance-none rounded-full border border-tb-border bg-tb-surface px-3.5 py-1.5 text-[12px] font-medium text-tb-ink-muted"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <h3 className="mt-1 text-[14.5px] font-semibold text-tb-ink">
                              {slide.title}
                            </h3>
                            <p className="mt-0.5 text-[12.5px] leading-relaxed text-tb-ink-muted">
                              {slide.description}
                            </p>
                          </>
                        )}

                        {!isEditing && (
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={busyId !== null}
                              onClick={() => {
                                setEditingId(slide.id);
                                setEditTitle(slide.title);
                                setEditDescription(slide.description);
                              }}
                              className="cursor-pointer appearance-none rounded-full border border-tb-border bg-tb-surface px-3 py-1 text-[11.5px] font-medium text-tb-ink hover:border-tb-primary/40"
                            >
                              Edit text
                            </button>

                            <label className="cursor-pointer rounded-full border border-tb-border bg-tb-surface px-3 py-1 text-[11.5px] font-medium text-tb-ink hover:border-tb-primary/40">
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                className="hidden"
                                disabled={busyId !== null}
                                onChange={(e) => {
                                  const f = e.currentTarget.files?.[0];
                                  e.currentTarget.value = '';
                                  if (f) void replaceImage(slide, f);
                                }}
                              />
                              {slide.hasImage ? 'Replace PNG' : 'Upload PNG'}
                            </label>

                            {slide.isDefault && slide.hasImage && (
                              <button
                                type="button"
                                disabled={busyId !== null}
                                onClick={() => void resetImage(slide)}
                                className="cursor-pointer appearance-none rounded-full border border-tb-border bg-tb-surface px-3 py-1 text-[11.5px] font-medium text-tb-ink-muted hover:text-tb-ink"
                              >
                                Use built-in art
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={busyId !== null || index === 0}
                              onClick={() => void moveSlide(index, -1)}
                              className="cursor-pointer appearance-none rounded-full border border-tb-border bg-tb-surface px-2.5 py-1 text-[11.5px] font-medium text-tb-ink-muted disabled:opacity-40"
                              title="Move up"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              disabled={busyId !== null || index === slides.length - 1}
                              onClick={() => void moveSlide(index, 1)}
                              className="cursor-pointer appearance-none rounded-full border border-tb-border bg-tb-surface px-2.5 py-1 text-[11.5px] font-medium text-tb-ink-muted disabled:opacity-40"
                              title="Move down"
                            >
                              ↓
                            </button>

                            {!slide.isDefault && (
                              <button
                                type="button"
                                disabled={busyId !== null}
                                onClick={() => void deleteSlide(slide)}
                                className="ml-auto cursor-pointer appearance-none rounded-full border-0 bg-tb-danger-soft px-3 py-1 text-[11.5px] font-semibold text-tb-danger hover:opacity-85"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Right: Add New Slide card */}
        <section className="flex flex-col rounded-[20px] border border-tb-border bg-tb-surface p-5 xl:col-span-5">
          <header className="mb-4">
            <h2 className="text-[16px] font-semibold text-tb-ink">Add New Carousel Slide</h2>
            <p className="mt-0.5 text-[12.5px] text-tb-ink-muted">
              Upload a transparent PNG illustration with title and description for the Flutter app
              Get Started screen.
            </p>
          </header>

          <form onSubmit={(e) => void handleCreate(e)} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-[12.5px] font-semibold text-tb-ink">Slide title</span>
              <input
                className="form-input"
                type="text"
                required
                maxLength={120}
                placeholder="e.g. Kottakkal Student Cadets"
                value={title}
                disabled={creating}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12.5px] font-semibold text-tb-ink">Slide description</span>
              <textarea
                className="form-input"
                required
                rows={3}
                maxLength={500}
                placeholder="Short welcoming message shown below the illustration…"
                value={description}
                disabled={creating}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="text-[12.5px] font-semibold text-tb-ink">
                Slide illustration (PNG recommended · up to 5 MB)
              </span>
              <input
                ref={fileInput}
                className="form-input"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={creating}
                onChange={(e) => {
                  const selected = e.currentTarget.files?.[0] ?? null;
                  if (selected && !IMAGE_TYPES.includes(selected.type)) {
                    setError('Choose a PNG, JPEG, or WebP image.');
                    e.currentTarget.value = '';
                    return;
                  }
                  if (selected && selected.size > IMAGE_MAX_BYTES) {
                    setError('Image must be 5 MB or smaller.');
                    e.currentTarget.value = '';
                    return;
                  }
                  setError('');
                  setImageFile(selected);
                }}
              />
              {imagePreview && (
                <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-tb-border bg-tb-surface-muted p-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element -- Local object URL preview. */}
                  <img
                    src={imagePreview}
                    alt="Slide preview"
                    className="h-20 w-24 rounded-lg object-contain"
                  />
                  <button
                    type="button"
                    disabled={creating}
                    onClick={() => {
                      setImageFile(null);
                      if (fileInput.current) fileInput.current.value = '';
                    }}
                    className="cursor-pointer appearance-none rounded-full border border-tb-border bg-tb-surface px-3 py-1 text-[11.5px] font-medium text-tb-ink-muted"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-tb-border bg-tb-surface-muted/50 px-3.5 py-2.5">
              <input
                type="checkbox"
                checked={isVisible}
                disabled={creating}
                onChange={(e) => setIsVisible(e.target.checked)}
                className="h-4 w-4 cursor-pointer accent-tb-primary"
              />
              <div>
                <p className="text-[13px] font-semibold text-tb-ink">
                  Show in carousel immediately
                </p>
                <p className="text-[11.5px] text-tb-ink-muted">
                  Untick to save as a draft hidden from the app until ready.
                </p>
              </div>
            </label>

            <button
              type="submit"
              disabled={creating || !title.trim() || !description.trim()}
              className="mt-1 cursor-pointer appearance-none rounded-full border-0 bg-tb-primary px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-tb-primary-hover disabled:opacity-50"
            >
              {creating ? 'Adding slide…' : 'Add slide to carousel'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
