'use client';

import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Icon, type IconName } from '@/components/shared/icons';
import type { OrganizationItem } from '@/components/system/organizations';
import { label } from '@/lib/admin-labels';

export function MunicipalityPicker({
  idPrefix,
  icon,
  title,
  description,
  ctaLabel,
  organizations,
  onSelect,
}: {
  idPrefix: string;
  icon: IconName;
  title: string;
  description: string;
  ctaLabel: string;
  organizations: { id: string; code: string; name: string; district: string }[];
  onSelect: (orgId: string) => void;
}) {
  return (
    <section
      aria-labelledby={`${idPrefix}-picker-title`}
      className="rounded-[20px] border border-tb-border bg-tb-surface p-6"
    >
      <div className="mb-5 flex items-start gap-3.5">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-tb-primary-soft text-tb-primary-ink"
          aria-hidden="true"
        >
          <Icon name={icon} size={20} />
        </span>
        <div>
          <h2 id={`${idPrefix}-picker-title`} className="text-[17px] font-semibold text-tb-ink">
            {title}
          </h2>
          <p className="mt-1 text-[13px] text-tb-ink-muted">{description}</p>
        </div>
      </div>
      {organizations.length > 0 ? (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {organizations.map((org) => (
            <button
              key={org.id}
              type="button"
              onClick={() => onSelect(org.id)}
              className="group flex cursor-pointer appearance-none items-center gap-3 rounded-2xl border border-tb-border bg-tb-surface p-4 text-left transition-colors hover:border-tb-primary"
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-tb-primary-soft text-tb-primary-ink"
                aria-hidden="true"
              >
                <Icon name="organizations" size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <strong className="block truncate text-[14px] font-semibold text-tb-ink">
                  {org.name}
                </strong>
                <small className="block truncate text-[12px] text-tb-ink-muted">
                  {org.district} · {org.code}
                </small>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-tb-primary-soft px-3 py-1 text-[11.5px] font-semibold text-tb-primary-ink transition-colors group-hover:bg-tb-primary group-hover:text-white">
                {ctaLabel} <Icon name="arrowRight" size={13} />
              </span>
            </button>
          ))}
        </div>
      ) : (
        <p className="text-xs text-tb-ink-muted">No municipalities registered yet.</p>
      )}
    </section>
  );
}

export function OrganizationScopeSelect({
  organizations,
  value,
  includeGlobal,
  disabled,
  onChange,
}: {
  organizations: OrganizationItem[];
  value: string;
  includeGlobal: boolean;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const typeahead = useRef({ text: '', time: 0 });
  const items = [
    ...(includeGlobal
      ? [{ id: 'GLOBAL', name: 'All organizations', district: 'Platform-wide scope', type: '' }]
      : []),
    ...organizations,
  ];
  const selectedIndex = Math.max(
    0,
    items.findIndex((item) => item.id === value),
  );
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(selectedIndex);
  const selected = items[selectedIndex];

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', closeOutside);
    return () => document.removeEventListener('mousedown', closeOutside);
  }, [open]);

  useEffect(() => {
    if (open) document.getElementById(`tenant-option-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
    else typeahead.current = { text: '', time: 0 };
  }, [open, activeIndex]);

  function choose(index: number) {
    const item = items[index];
    if (!item) return;
    onChange(item.id);
    setActiveIndex(index);
    setOpen(false);
    trigger.current?.focus();
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setActiveIndex(selectedIndex);
        setOpen(true);
      } else {
        setActiveIndex(
          (index) => (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length,
        );
      }
    } else if (event.key === 'Home' && open) {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End' && open) {
      event.preventDefault();
      setActiveIndex(items.length - 1);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!open) {
        setActiveIndex(selectedIndex);
        setOpen(true);
      } else choose(activeIndex);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === 'Tab') {
      setOpen(false);
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const now = Date.now();
      const text =
        (now - typeahead.current.time < 700 ? typeahead.current.text : '') +
        event.key.toLowerCase();
      typeahead.current = { text, time: now };
      const match = items.findIndex((item) => item.name.toLowerCase().startsWith(text));
      if (match < 0) return;
      event.preventDefault();
      setActiveIndex(match);
      setOpen(true);
    }
  }

  return (
    <div className="relative" ref={root}>
      <button
        id="tenant-select"
        ref={trigger}
        type="button"
        role="combobox"
        aria-labelledby="organization-scope-label"
        aria-describedby={includeGlobal ? 'tenant-scope-value' : undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="tenant-options"
        aria-activedescendant={open ? `tenant-option-${activeIndex}` : undefined}
        disabled={disabled || items.length === 0}
        onClick={() => {
          setActiveIndex(selectedIndex);
          setOpen((current) => !current);
        }}
        onKeyDown={handleKeyDown}
        className="inline-flex h-9 max-w-[220px] cursor-pointer appearance-none items-center gap-2 rounded-full border-0 bg-tb-primary-soft px-3.5 text-[13px] font-medium text-tb-primary-ink transition-colors hover:bg-tb-primary/15 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className="inline-flex shrink-0 items-center justify-center">
          <Icon name={selected?.id === 'GLOBAL' ? 'globe' : 'organizations'} size={15} />
        </span>
        <span
          id={includeGlobal ? 'tenant-scope-value' : undefined}
          className="min-w-0 truncate"
        >
          {selected?.name ?? 'Choose organization'}
        </span>
        <span
          className={[
            'inline-flex shrink-0 transition-transform duration-150',
            open ? 'rotate-180' : '',
          ].join(' ')}
        >
          <Icon name="chevronDown" size={14} />
        </span>
      </button>
      {open && (
        <div
          id="tenant-options"
          role="listbox"
          aria-label="Choose organization"
          className="absolute top-full right-0 z-50 mt-2 max-h-80 w-72 overflow-y-auto rounded-2xl border border-tb-border bg-tb-surface p-2 shadow-xl"
        >
          <div className="px-2.5 py-1.5 text-[10.5px] font-semibold tracking-wider text-tb-ink-muted uppercase">
            {includeGlobal ? 'Switch municipality' : 'Available organizations'}
          </div>
          <div className="space-y-0.5">
            {items.map((item, index) => {
              const isSelected = item.id === value;
              const isActive = index === activeIndex;
              return (
                <button
                  key={item.id}
                  id={`tenant-option-${index}`}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => choose(index)}
                  className={[
                    'flex w-full cursor-pointer appearance-none items-center gap-2.5 rounded-xl border-0 px-2.5 py-2 text-left transition-colors',
                    isSelected
                      ? 'bg-tb-primary-soft text-tb-primary-ink'
                      : isActive
                        ? 'bg-tb-surface-muted text-tb-ink'
                        : 'bg-transparent text-tb-ink hover:bg-tb-surface-muted',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                      isSelected
                        ? 'bg-tb-primary text-white'
                        : 'bg-tb-surface-muted text-tb-ink-muted',
                    ].join(' ')}
                  >
                    <Icon name={item.id === 'GLOBAL' ? 'globe' : 'organizations'} size={14} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate text-[13px] font-semibold">
                      {item.name}
                    </strong>
                    <small className="block truncate text-[11px] opacity-75">
                      {item.id === 'GLOBAL'
                        ? 'View platform-wide records'
                        : `${item.district} · ${label(item.type)}`}
                    </small>
                  </span>
                  {isSelected && (
                    <span className="inline-flex shrink-0 text-tb-primary-ink">
                      <Icon name="check" size={14} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {items.length === 0 && (
            <p className="px-3 py-4 text-center text-xs text-tb-ink-muted">
              No organizations available.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
