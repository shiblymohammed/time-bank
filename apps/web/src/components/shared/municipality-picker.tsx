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
    <section className="na-org-picker-card" aria-labelledby={`${idPrefix}-picker-title`}>
      <div className="na-picker-head">
        <span className="na-picker-icon" aria-hidden="true">
          <Icon name={icon} size={20} />
        </span>
        <div>
          <h2 id={`${idPrefix}-picker-title`}>{title}</h2>
          <p>{description}</p>
        </div>
      </div>
      {organizations.length > 0 ? (
        <div className="na-picker-grid">
          {organizations.map((org) => (
            <button
              key={org.id}
              type="button"
              className="na-picker-item"
              onClick={() => onSelect(org.id)}
            >
              <span className="na-picker-mark" aria-hidden="true">
                <Icon name="organizations" size={18} />
              </span>
              <span className="na-picker-copy">
                <strong>{org.name}</strong>
                <small>
                  {org.district} · {org.code}
                </small>
              </span>
              <span className="na-picker-cta">
                {ctaLabel} <Icon name="arrowRight" size={14} />
              </span>
            </button>
          ))}
        </div>
      ) : (
        <p className="help-text">No municipalities registered yet.</p>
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
    <div className={`scope-select ${open ? 'is-open' : ''}`} ref={root}>
      <button
        id="tenant-select"
        ref={trigger}
        type="button"
        role="combobox"
        className="scope-select-trigger"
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
      >
        <span className="scope-current-icon">
          <Icon name={selected?.id === 'GLOBAL' ? 'globe' : 'organizations'} />
        </span>
        <span className="scope-current-text">
          {includeGlobal && <span className="scope-current-caption">Municipality scope</span>}
          <strong id={includeGlobal ? 'tenant-scope-value' : undefined}>
            {selected?.name ?? 'Choose an organization'}
          </strong>
          <small>
            {selected?.id === 'GLOBAL'
              ? 'Platform-wide scope'
              : selected
                ? `${selected.district} · ${label(selected.type)}`
                : 'No organizations available'}
          </small>
        </span>
        <span className="scope-chevron">
          <Icon name="chevronDown" />
        </span>
      </button>
      {open && (
        <div
          className="scope-options"
          id="tenant-options"
          role="listbox"
          aria-label="Choose organization"
        >
          <div className="scope-options-label">
            {includeGlobal ? 'Switch municipality' : 'Available organizations'}
          </div>
          {items.map((item, index) => (
            <button
              key={item.id}
              id={`tenant-option-${index}`}
              type="button"
              role="option"
              tabIndex={-1}
              aria-selected={item.id === value}
              className={`scope-option ${item.id === value ? 'selected' : ''} ${index === activeIndex ? 'active' : ''}`}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(index)}
            >
              <span className="scope-option-mark">
                <Icon name={item.id === 'GLOBAL' ? 'globe' : 'organizations'} />
              </span>
              <span className="scope-option-text">
                <strong>{item.name}</strong>
                <small>
                  {item.id === 'GLOBAL'
                    ? 'View platform-wide records'
                    : `${item.district} · ${label(item.type)}`}
                </small>
              </span>
              {item.id === value && (
                <span className="scope-option-check">
                  <Icon name="check" />
                </span>
              )}
            </button>
          ))}
          {items.length === 0 && (
            <p className="scope-options-empty">No organizations available.</p>
          )}
        </div>
      )}
    </div>
  );
}
