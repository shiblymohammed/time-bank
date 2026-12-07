'use client';
import React, { useEffect, useState, useRef } from 'react';
import { backend, backendFormData, ApiError } from '@/lib/api';
import type { Action } from '@/lib/admin-types';
import { staffing, skillCodes } from '@/lib/catalogue-utils';
import { Icon } from '@/components/shared/icons';

type Service = {
  id: string;
  code: string;
  nameEn: string;
  nameMl: string;
  descriptionEn?: string;
  descriptionMl?: string;
  isActive: boolean;
  category?: { id: string; nameEn: string; isActive: boolean };
  defaultMinVolunteers: number;
  defaultPreferredVolunteers: number;
  requiresSkills: boolean;
  requiredSkillCodes: string[];
  isHazardousPhysical?: boolean;
  photoVersion?: string | null;
};

type Local = {
  id: string;
  globalServiceId: string;
  isEnabled: boolean;
  minVolunteers: number;
  preferredVolunteers: number;
  requiresCoordinatorDispatch: boolean;
  customLabelEn?: string | null;
  customLabelMl?: string | null;
  localInstructionsEn?: string | null;
  localInstructionsMl?: string | null;
};

type Category = { id: string; nameEn: string; isActive: boolean };
type PublishOrganization = { id: string; name: string };
type Data = { services: Service[]; local: Local[]; categories: Category[] };
type ServiceProposal = {
  id: string;
  organizationId: string;
  proposedName: string;
  categoryId: string;
  category?: { id: string; nameEn: string };
  description: string;
  justification: string;
  suggestedMinVolunteers: number;
  isHazardousPhysical: boolean;
  status: 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';
  rejectionReason?: string | null;
  organization?: { name: string };
  proposer?: { fullName?: string | null };
};

const yesNo = [
  { value: 'true', label: 'Yes' },
  { value: 'false', label: 'No' },
];

const CURATED_SERVICE_PHOTOS = [
  {
    name: 'Elder Care',
    url: 'https://images.unsplash.com/photo-1576765608535-5f04d1e3f289?w=360&auto=format&fit=crop&q=80',
    tags: ['elder', 'senior', 'visit', 'companion', 'walk'],
  },
  {
    name: 'Tech & UPI',
    url: 'https://images.unsplash.com/photo-1556742049-0a67c5574f73?w=360&auto=format&fit=crop&q=80',
    tags: ['phone', 'upi', 'tech', 'digital', 'smartphone', 'app'],
  },
  {
    name: 'Medicine',
    url: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=360&auto=format&fit=crop&q=80',
    tags: ['medicine', 'pharmacy', 'health', 'hospital', 'pickup'],
  },
  {
    name: 'Transport',
    url: 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=360&auto=format&fit=crop&q=80',
    tags: ['transport', 'ride', 'drive', 'auto', 'car'],
  },
  {
    name: 'Cleaning',
    url: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=360&auto=format&fit=crop&q=80',
    tags: ['clean', 'chore', 'laundry', 'wash', 'house'],
  },
  {
    name: 'Gardening',
    url: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=360&auto=format&fit=crop&q=80',
    tags: ['garden', 'tree', 'plant', 'yard', 'lawn'],
  },
  {
    name: 'Cooking',
    url: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=360&auto=format&fit=crop&q=80',
    tags: ['food', 'cook', 'meal', 'kitchen', 'baking'],
  },
  {
    name: 'Tutoring',
    url: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=360&auto=format&fit=crop&q=80',
    tags: ['tutor', 'study', 'teach', 'book', 'lesson', 'school'],
  },
  {
    name: 'Pet Care',
    url: 'https://images.unsplash.com/photo-1548767797-d8c844163c4c?w=360&auto=format&fit=crop&q=80',
    tags: ['pet', 'dog', 'cat', 'animal', 'walk'],
  },
  {
    name: 'Repairs',
    url: 'https://images.unsplash.com/photo-1581244277943-fe4a9c777189?w=360&auto=format&fit=crop&q=80',
    tags: ['repair', 'plumb', 'electric', 'fix', 'tool', 'handyman'],
  },
  {
    name: 'Community Care',
    url: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=360&auto=format&fit=crop&q=80',
    tags: ['community', 'volunteer', 'social', 'help', 'friend'],
  },
  {
    name: 'Errands',
    url: 'https://images.unsplash.com/photo-1616401784845-180882ba9ba8?w=360&auto=format&fit=crop&q=80',
    tags: ['delivery', 'errand', 'grocery', 'shopping'],
  },
];

const POPULAR_SKILL_TAGS = [
  'FIRST_AID',
  'ELDER_CARE',
  'SMARTPHONE_UPI',
  'DRIVING',
  'COOKING',
  'NURSING',
  'CARPENTRY',
  'HEAVY_LIFTING',
  'TUTORING',
  'PET_CARE',
];

function getServiceVisual(service: Service) {
  const desc = service.descriptionEn || '';
  const imgMatch =
    desc.match(/!\[.*?\]\((https?:\/\/[^\s)]+|data:image\/[^\s)]+)\)/i) ||
    desc.match(/\[img:(https?:\/\/[^\]]+|data:image\/[^\]]+)\]/i);
  if (imgMatch) {
    return {
      url: imgMatch[1],
      cleanDesc: desc.replace(imgMatch[0], '').trim(),
    };
  }

  const text = `${service.code} ${service.nameEn} ${service.category?.nameEn || ''}`.toLowerCase();
  for (const preset of CURATED_SERVICE_PHOTOS) {
    if (preset.tags.some((tag) => text.includes(tag))) {
      return {
        url: preset.url,
        cleanDesc: desc,
      };
    }
  }

  return {
    url: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=360&auto=format&fit=crop&q=80',
    cleanDesc: desc,
  };
}

function getEmbeddedServiceImage(description = '') {
  const match =
    description.match(/!\[.*?\]\((https?:\/\/[^\s)]+|data:image\/[^\s)]+)\)/i) ||
    description.match(/\[img:(https?:\/\/[^\]]+|data:image\/[^\]]+)\]/i);
  return {
    imageUrl: match?.[1] ?? '',
    cleanDescription: match ? description.replace(match[0], '').trim() : description,
  };
}

function resizeImageToDataUri(file: File, maxDim = 400, quality = 0.75): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(event.target?.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = event.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function ServiceCatalogue({
  organizationId,
  publishOrganizations,
  isGlobal,
  canPropose,
  revision,
  pending,
  openAction,
  onExpired,
}: {
  organizationId: string | null;
  publishOrganizations: PublishOrganization[];
  isGlobal: boolean;
  canPropose: boolean;
  revision: number;
  pending: boolean;
  openAction: (action: Action) => void;
  onExpired: () => void;
}) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [localRevision, setLocalRevision] = useState(0);
  const [proposals, setProposals] = useState<ServiceProposal[] | null>(null);
  const [proposalError, setProposalError] = useState('');
  const [showProposal, setShowProposal] = useState(false);
  const [reviewingProposal, setReviewingProposal] = useState<ServiceProposal | null>(null);
  const [unlinkedProposal, setUnlinkedProposal] = useState<{
    proposal: ServiceProposal;
    service: Service;
  } | null>(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [skillFilter, setSkillFilter] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [page, setPage] = useState(1);
  const [activeTab, setActiveTab] = useState<'catalogue' | 'proposals'>('catalogue');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [proposalSearch, setProposalSearch] = useState('');
  const [proposalStatus, setProposalStatus] = useState<'ALL' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED'>('ALL');

  // Modals
  const [showAddService, setShowAddService] = useState(false);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError('');
    Promise.all([
      backend<Service[]>('/catalogue/global?activeOnly=false', 'GET', undefined, controller.signal),
      backend<Category[]>('/catalogue/categories', 'GET', undefined, controller.signal),
      organizationId
        ? backend<Local[]>(
            `/organizations/${organizationId}/catalogue?all=true`,
            'GET',
            undefined,
            controller.signal,
          )
        : Promise.resolve([]),
    ])
      .then(([services, categories, local]) => setData({ services, categories, local }))
      .catch((e) => {
        if (controller.signal.aborted) return;
        setError(e.message);
        if (e instanceof ApiError && e.status === 401) onExpired();
      });
    return () => controller.abort();
  }, [organizationId, revision, localRevision]);

  useEffect(() => {
    const path = isGlobal
      ? '/catalogue/proposals'
      : canPropose && organizationId
        ? `/organizations/${organizationId}/catalogue/proposals`
        : null;
    if (!path) {
      setProposals(null);
      setProposalError('');
      return;
    }
    const controller = new AbortController();
    setProposals(null);
    setProposalError('');
    backend<ServiceProposal[]>(path, 'GET', undefined, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setProposals(result);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setProposalError(cause instanceof Error ? cause.message : 'Could not load service requests.');
        if (cause instanceof ApiError && cause.status === 401) onExpired();
      });
    return () => controller.abort();
  }, [organizationId, isGlobal, canPropose, revision, localRevision, onExpired]);

  const entries = new Map(data?.local.map((entry) => [entry.globalServiceId, entry]));
  const categories = data?.categories ?? [];
  const activeCategories = categories.filter((category) => category.isActive);
  function rememberCategory(category: Category) {
    setData((current) => current && { ...current, categories: [...current.categories, category] });
  }

  const matches = (data?.services ?? []).filter((service) => {
    const local = entries.get(service.id);
    const text =
      `${service.code} ${service.nameEn} ${service.nameMl} ${local?.customLabelEn ?? ''} ${local?.customLabelMl ?? ''}`.toLowerCase();
    const matchesSearch = text.includes(search.trim().toLowerCase());
    const matchesCategory = !category || service.category?.id === category;
    const matchesSkill =
      skillFilter === 'ALL' ||
      (skillFilter === 'REQUIRED' && service.requiresSkills) ||
      (skillFilter === 'NONE' && !service.requiresSkills);
    const matchesStatus =
      status === 'ALL' ||
      (status === 'ACTIVE' && service.isActive) ||
      (status === 'INACTIVE' && !service.isActive) ||
      (status === 'ENABLED' && local?.isEnabled) ||
      (status === 'DISABLED' && local && !local.isEnabled) ||
      (status === 'NOT_CONFIGURED' && !local);

    return matchesSearch && matchesCategory && matchesSkill && matchesStatus;
  });

  async function uploadServicePhoto(service: Service, file: File) {
    setError('');
    setNotice('');
    try {
      const form = new FormData();
      form.append('file', file);
      await backendFormData(`/catalogue/global/${service.id}/photo`, form, 'PUT');
      setNotice(`Photo updated for “${service.nameEn}”.`);
      setLocalRevision((value) => value + 1);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) onExpired();
      else setError(cause instanceof Error ? cause.message : 'Unable to upload service photo.');
    }
  }

  async function removeServicePhoto(service: Service) {
    setError('');
    setNotice('');
    try {
      await backend(`/catalogue/global/${service.id}/photo`, 'DELETE');
      setNotice(`Photo removed for “${service.nameEn}”.`);
      setLocalRevision((value) => value + 1);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) onExpired();
      else setError(cause instanceof Error ? cause.message : 'Unable to remove service photo.');
    }
  }

  async function linkApprovedProposal(proposal: ServiceProposal, service: Service) {
    try {
      await backend(`/catalogue/proposals/${proposal.id}/review`, 'PATCH', {
        status: 'APPROVED',
        resultingGlobalServiceId: service.id,
      });
      setNotice(`“${proposal.proposedName}” was added to the shared catalogue and enabled for ${proposal.organization?.name ?? 'the proposing organization'}.`);
      setUnlinkedProposal(null);
      setError('');
      setLocalRevision((value) => value + 1);
    } catch (cause) {
      setUnlinkedProposal({ proposal, service });
      setError(`The service was created, but its request could not be closed. Use “Finish approval” to retry without creating a duplicate. ${cause instanceof Error ? cause.message : ''}`);
    }
  }

  async function toggleServiceActive(service: Service) {
    try {
      setError('');
      await backend(`/catalogue/global/${service.id}`, 'PATCH', {
        isActive: !service.isActive,
      });
      setNotice(
        `Service "${service.nameEn}" is now ${!service.isActive ? 'Active' : 'Inactive'}.`,
      );
      setLocalRevision((v) => v + 1);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) onExpired();
      else setError(e instanceof Error ? e.message : 'Failed to update service status');
    }
  }

  function setLocalAvailability(service: Service, local?: Local) {
    const isEnabled = !local?.isEnabled;
    const action = isEnabled ? 'Enable' : 'Pause';
    openAction({
      title: `${action} ${local?.customLabelEn || service.nameEn}`,
      description: isEnabled
        ? 'Members in the selected municipality will be able to request this service.'
        : 'This stops new requests and matching for this municipality. Already accepted commitments stay recorded.',
      fields: [],
      submitLabel: `${action} service`,
      submit: () => backend(`/organizations/${organizationId}/catalogue/configure`, 'POST', {
        globalServiceId: service.id,
        isEnabled,
      }),
    });
  }

  function configure(service: Service, local?: Local) {
    const floor = service.defaultMinVolunteers;
    openAction({
      title: `Configure ${service.nameEn}`,
      description:
        'These settings apply to the selected organization. Disabling stops new requests and further matching or acceptance; already accepted commitments remain recorded. Changes to staffing apply to new requests.',
      fields: [
        {
          key: 'enabled',
          label: 'Enabled locally',
          value: String(local?.isEnabled ?? true),
          choices: yesNo,
        },
        {
          key: 'minimum',
          label: 'Minimum volunteers',
          type: 'number',
          value: String(Math.max(floor, local?.minVolunteers ?? floor)),
          min: String(floor),
          step: '1',
        },
        {
          key: 'preferred',
          label: 'Preferred volunteers',
          type: 'number',
          value: String(
            Math.max(floor, local?.preferredVolunteers ?? service.defaultPreferredVolunteers),
          ),
          min: String(floor),
          step: '1',
        },
        {
          key: 'dispatch',
          label: 'Coordinator dispatch only',
          value: String(local?.requiresCoordinatorDispatch ?? false),
          choices: yesNo,
        },
        {
          key: 'labelEn',
          label: 'Local name (English)',
          value: local?.customLabelEn ?? '',
          optional: true,
          maxLength: 150,
        },
        {
          key: 'labelMl',
          label: 'Local name (Malayalam)',
          value: local?.customLabelMl ?? '',
          optional: true,
          maxLength: 150,
        },
        {
          key: 'instructionsEn',
          label: 'Local instructions (English)',
          value: local?.localInstructionsEn ?? '',
          optional: true,
          maxLength: 5000,
        },
        {
          key: 'instructionsMl',
          label: 'Local instructions (Malayalam)',
          value: local?.localInstructionsMl ?? '',
          optional: true,
          maxLength: 5000,
        },
      ],
      submit: (v) =>
        backend(`/organizations/${organizationId}/catalogue/configure`, 'POST', {
          globalServiceId: service.id,
          isEnabled: v.enabled === 'true',
          ...staffing(v.minimum, v.preferred, floor),
          requiresCoordinatorDispatch: v.dispatch === 'true',
          customLabelEn: v.labelEn,
          customLabelMl: v.labelMl,
          localInstructionsEn: v.instructionsEn,
          localInstructionsMl: v.instructionsMl,
        }),
    });
  }

  const allServices = data?.services ?? [];
  const activeGlobalCount = allServices.filter((s) => s.isActive).length;
  const enabledLocalCount = organizationId
    ? allServices.filter((s) => s.isActive && entries.get(s.id)?.isEnabled).length
    : 0;
  const openToAllCount = allServices.filter((s) => s.isActive && !s.requiresSkills).length;
  const skilledCount = allServices.filter((s) => s.requiresSkills).length;
  const hazardousCount = allServices.filter((s) => s.isHazardousPhysical).length;
  const allProposals = proposals ?? [];
  const pendingProposalsCount = allProposals.filter((p) => p.status === 'PENDING_REVIEW').length;
  const approvedProposalsCount = allProposals.filter((p) => p.status === 'APPROVED').length;
  const rejectedProposalsCount = allProposals.filter((p) => p.status === 'REJECTED').length;
  const filteredProposals = allProposals.filter((p) => {
    const matchesStatus = proposalStatus === 'ALL' || p.status === proposalStatus;
    const q = proposalSearch.trim().toLowerCase();
    if (!q) return matchesStatus;
    const hay = `${p.proposedName} ${p.description} ${p.justification} ${p.organization?.name ?? ''} ${p.proposer?.fullName ?? ''} ${p.category?.nameEn ?? ''}`.toLowerCase();
    return matchesStatus && hay.includes(q);
  });
  const hasProposalFilters = Boolean(proposalSearch.trim() || proposalStatus !== 'ALL');
  const canSeeProposals = Boolean(isGlobal || (organizationId && canPropose));
  const hasFilters = Boolean(search.trim() || category || skillFilter !== 'ALL' || status !== 'ALL');
  const pageSize = viewMode === 'cards' ? 9 : 10;
  const totalPages = Math.max(1, Math.ceil(matches.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageItems = matches.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const resetFilters = () => {
    setSearch('');
    setCategory('');
    setSkillFilter('ALL');
    setStatus('ALL');
    setPage(1);
  };

  const renderStatusPill = (service: Service, local?: Local) => {
    if (!service.isActive) {
      return (
        <span className="sc-status-pill is-inactive">
          <i aria-hidden="true" /> Inactive centrally
        </span>
      );
    }
    if (organizationId) {
      if (local?.isEnabled) {
        return (
          <span className="sc-status-pill is-active">
            <i aria-hidden="true" /> Enabled locally
          </span>
        );
      }
      if (local) {
        return (
          <span className="sc-status-pill is-paused">
            <i aria-hidden="true" /> Paused locally
          </span>
        );
      }
      return (
        <span className="sc-status-pill is-draft">
          <i aria-hidden="true" /> Not configured
        </span>
      );
    }
    return (
      <span className="sc-status-pill is-active">
        <i aria-hidden="true" /> Active
      </span>
    );
  };

  return (
    <div className="request-workspace sc-dashboard">
      {/* Row 1: 4 Clear Summary KPI Cards */}
      <div className="coordinator-kpi-row">
        <div
          className="modern-kpi-card kpi-tone-blue"
          style={{ '--kpi-color': '#2f63e6', '--kpi-glow': 'rgba(47, 99, 230, 0.10)' } as React.CSSProperties}
        >
          <div className="kpi-card-header">
            <span className="kpi-card-label">Shared Catalogue</span>
            <div className="kpi-card-icon" aria-hidden="true">
              <Icon name="catalogue" size={18} />
            </div>
          </div>
          <div className="kpi-card-body">
            <strong className="kpi-card-value">{allServices.length.toLocaleString('en-IN')}</strong>
          </div>
          <div className="kpi-card-footer">
            <span className="kpi-card-pill">
              <span className="kpi-pill-dot" aria-hidden="true" />
              {activeGlobalCount} active · {categories.length} categories
            </span>
          </div>
        </div>

        <div
          className="modern-kpi-card kpi-tone-emerald"
          style={{ '--kpi-color': '#16a34a', '--kpi-glow': 'rgba(22, 163, 74, 0.10)' } as React.CSSProperties}
        >
          <div className="kpi-card-header">
            <span className="kpi-card-label">
              {organizationId ? 'Enabled in Municipality' : 'Open to All Volunteers'}
            </span>
            <div className="kpi-card-icon" aria-hidden="true">
              <Icon name="check" size={18} />
            </div>
          </div>
          <div className="kpi-card-body">
            <strong className="kpi-card-value">
              {(organizationId ? enabledLocalCount : openToAllCount).toLocaleString('en-IN')}
            </strong>
          </div>
          <div className="kpi-card-footer">
            <span className="kpi-card-pill">
              <span className="kpi-pill-dot" aria-hidden="true" />
              {organizationId
                ? `of ${activeGlobalCount} active services`
                : 'No special credential needed'}
            </span>
          </div>
        </div>

        <div
          className="modern-kpi-card kpi-tone-purple"
          style={{ '--kpi-color': '#7c3aed', '--kpi-glow': 'rgba(124, 58, 237, 0.10)' } as React.CSSProperties}
        >
          <div className="kpi-card-header">
            <span className="kpi-card-label">Skill-Verified Services</span>
            <div className="kpi-card-icon" aria-hidden="true">
              <Icon name="safety" size={18} />
            </div>
          </div>
          <div className="kpi-card-body">
            <strong className="kpi-card-value">{skilledCount.toLocaleString('en-IN')}</strong>
          </div>
          <div className="kpi-card-footer">
            <span className="kpi-card-pill">
              <span className="kpi-pill-dot" aria-hidden="true" />
              {hazardousCount > 0 ? `${hazardousCount} hazardous physical` : 'Credential-checked'}
            </span>
          </div>
        </div>

        {canSeeProposals ? (
          <button
            type="button"
            className="modern-kpi-card kpi-tone-amber"
            style={{ '--kpi-color': '#d97706', '--kpi-glow': 'rgba(217, 119, 6, 0.12)' } as React.CSSProperties}
            onClick={() => setActiveTab(activeTab === 'proposals' ? 'catalogue' : 'proposals')}
          >
            <div className="kpi-card-header">
              <span className="kpi-card-label">Service Suggestions</span>
              <div className="kpi-card-icon" aria-hidden="true">
                <Icon name="inbox" size={18} />
              </div>
            </div>
            <div className="kpi-card-body">
              <strong className="kpi-card-value">{pendingProposalsCount.toLocaleString('en-IN')}</strong>
            </div>
            <div className="kpi-card-footer">
              <span className="kpi-card-pill">
                <span className="kpi-pill-dot" aria-hidden="true" />
                {pendingProposalsCount > 0 ? 'Awaiting review →' : `${proposals?.length ?? 0} submitted`}
              </span>
            </div>
          </button>
        ) : (
          <div
            className="modern-kpi-card kpi-tone-amber"
            style={{ '--kpi-color': '#d97706', '--kpi-glow': 'rgba(217, 119, 6, 0.10)' } as React.CSSProperties}
          >
            <div className="kpi-card-header">
              <span className="kpi-card-label">Categories</span>
              <div className="kpi-card-icon" aria-hidden="true">
                <Icon name="operations" size={18} />
              </div>
            </div>
            <div className="kpi-card-body">
              <strong className="kpi-card-value">{activeCategories.length.toLocaleString('en-IN')}</strong>
            </div>
            <div className="kpi-card-footer">
              <span className="kpi-card-pill">
                <span className="kpi-pill-dot" aria-hidden="true" />
                Active service groups
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Row 2: Top Action & Mode Bar */}
      <div className="sc-action-bar">
        <div className="sc-bar-left">
          {canSeeProposals ? (
            <div className="ops-segmented-tabs sc-mode-tabs" role="tablist" aria-label="Catalogue section">
              <button
                type="button"
                role="tab"
                className="ops-segmented-tab"
                aria-selected={activeTab === 'catalogue'}
                aria-pressed={activeTab === 'catalogue'}
                onClick={() => setActiveTab('catalogue')}
              >
                Services ({allServices.length})
              </button>
              <button
                type="button"
                role="tab"
                className="ops-segmented-tab"
                aria-selected={activeTab === 'proposals'}
                aria-pressed={activeTab === 'proposals'}
                onClick={() => setActiveTab('proposals')}
              >
                Suggestions ({proposals?.length ?? 0})
                {pendingProposalsCount > 0 && (
                  <span className="sc-tab-badge">{pendingProposalsCount}</span>
                )}
              </button>
            </div>
          ) : (
            <div className="sc-bar-title">
              <h2>{organizationId ? 'Municipality Service Offerings' : 'Shared Service Catalogue'}</h2>
              <p>
                {organizationId
                  ? 'Enable services locally and customize names, staffing, and instructions.'
                  : 'Manage approved services, volunteer staffing floors, and skill tags.'}
              </p>
            </div>
          )}
        </div>

        <div className="sc-bar-right">
          {activeTab === 'catalogue' && (
            <div className="sc-view-switch" role="group" aria-label="Display layout">
              <button
                type="button"
                aria-pressed={viewMode === 'cards'}
                onClick={() => {
                  setViewMode('cards');
                  setPage(1);
                }}
              >
                Cards
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'table'}
                onClick={() => {
                  setViewMode('table');
                  setPage(1);
                }}
              >
                Table
              </button>
            </div>
          )}

          {organizationId && canPropose && (
            <button
              type="button"
              className={`btn ${isGlobal && activeTab === 'catalogue' ? 'btn-secondary' : 'btn-primary'}`}
              onClick={() => setShowProposal(true)}
            >
              <Icon name="plus" size={16} /> Suggest a service
            </button>
          )}

          {isGlobal && activeTab === 'catalogue' && (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowAddCategory(true)}
              >
                <Icon name="plus" size={16} /> Add category
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!data}
                onClick={() => setShowAddService(true)}
              >
                <Icon name="plus" size={16} /> Add service
              </button>
            </>
          )}
        </div>
      </div>

      {notice && (
        <div className="ih-banner is-success" role="status">
          <Icon name="check" size={17} />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="ih-banner is-error" role="alert">
          <Icon name="complaints" size={17} />
          <span>{error}</span>
        </div>
      )}

      {/* TAB 2: MUNICIPAL SERVICE SUGGESTIONS TABLE */}
      {activeTab === 'proposals' && canSeeProposals && (
        <section
          className="na-card sc-proposals-card"
          aria-label={isGlobal ? 'Municipal service proposals' : 'Your organization service proposals'}
        >
          <header className="sc-proposals-head">
            <div className="sc-proposals-title-group">
              <div className="sc-proposals-icon" aria-hidden="true">
                <Icon name="inbox" size={19} />
              </div>
              <div>
                <h3>{isGlobal ? 'Municipal Service Suggestions' : 'Your Suggested Services'}</h3>
                <p>
                  {isGlobal
                    ? 'Review new service ideas requested by municipalities and publish approved ones to the shared catalogue.'
                    : 'Track new service suggestions submitted from your municipality to the central team.'}
                </p>
              </div>
            </div>

            <span className={`sc-queue-pill${pendingProposalsCount > 0 ? ' is-pending' : ''}`}>
              <i aria-hidden="true" />
              {pendingProposalsCount > 0
                ? `${pendingProposalsCount} awaiting review`
                : 'All caught up · 0 pending'}
            </span>
          </header>

          {/* Filter Pills + Search Toolbar */}
          <div className="sc-proposals-toolbar">
            <div className="sc-proposal-pills" role="group" aria-label="Filter suggestions by status">
              <button
                type="button"
                className="sc-cat-pill"
                aria-pressed={proposalStatus === 'ALL'}
                onClick={() => setProposalStatus('ALL')}
              >
                All <span>{allProposals.length}</span>
              </button>
              <button
                type="button"
                className="sc-cat-pill"
                aria-pressed={proposalStatus === 'PENDING_REVIEW'}
                onClick={() => setProposalStatus('PENDING_REVIEW')}
              >
                Awaiting review <span>{pendingProposalsCount}</span>
              </button>
              <button
                type="button"
                className="sc-cat-pill"
                aria-pressed={proposalStatus === 'APPROVED'}
                onClick={() => setProposalStatus('APPROVED')}
              >
                Approved <span>{approvedProposalsCount}</span>
              </button>
              <button
                type="button"
                className="sc-cat-pill"
                aria-pressed={proposalStatus === 'REJECTED'}
                onClick={() => setProposalStatus('REJECTED')}
              >
                Declined <span>{rejectedProposalsCount}</span>
              </button>
            </div>

            <div className="sc-search-box sc-proposal-search">
              <Icon name="search" size={16} />
              <input
                type="search"
                aria-label="Search service suggestions"
                placeholder="Search suggested service, municipality, or proposer…"
                value={proposalSearch}
                onChange={(e) => setProposalSearch(e.target.value)}
              />
              {proposalSearch && (
                <button
                  type="button"
                  className="sc-clear-icon"
                  title="Clear search"
                  aria-label="Clear search"
                  onClick={() => setProposalSearch('')}
                >
                  <Icon name="close" size={14} />
                </button>
              )}
            </div>
          </div>

          {proposalError && (
            <div className="ih-banner is-error" role="alert" style={{ margin: '0 22px' }}>
              <Icon name="complaints" size={17} />
              <span>{proposalError}</span>
            </div>
          )}

          <div className="sc-proposals-table-wrap">
            <table className="custom-table sc-proposals-table">
              <thead>
                <tr>
                  <th style={{ width: '29%' }}>Suggested Service</th>
                  <th style={{ width: '20%' }}>Municipality &amp; Proposer</th>
                  <th style={{ width: '25%' }}>Community Need &amp; Staffing</th>
                  <th style={{ width: '12%' }}>Status</th>
                  <th style={{ width: '14%', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {!proposals && !proposalError && (
                  <tr>
                    <td colSpan={5} className="sc-proposals-empty-cell">
                      <div className="sc-proposals-empty">
                        <span className="sc-empty-icon" aria-hidden="true">
                          <Icon name="refresh" size={20} />
                        </span>
                        <strong>Loading service suggestions…</strong>
                        <p>Fetching municipal service requests from the server.</p>
                      </div>
                    </td>
                  </tr>
                )}

                {proposals && filteredProposals.length === 0 && (
                  <tr>
                    <td colSpan={5} className="sc-proposals-empty-cell">
                      <div className="sc-proposals-empty">
                        <span className="sc-empty-icon" aria-hidden="true">
                          <Icon name="catalogue" size={22} />
                        </span>
                        <strong>
                          {hasProposalFilters
                            ? 'No service suggestions match your filter'
                            : 'No service suggestions yet'}
                        </strong>
                        <p>
                          {hasProposalFilters
                            ? 'Try switching back to All or clearing your search query.'
                            : organizationId && canPropose
                              ? 'Need a community service that is not in the shared catalogue? Suggest one here for central approval.'
                              : 'When a municipality suggests a new volunteer service, it appears in this table for review and approval.'}
                        </p>

                        {!hasProposalFilters && (
                          <div className="sc-workflow-strip" aria-label="How service suggestions work">
                            <div className="sc-workflow-step">
                              <span>1</span>
                              <div>
                                <strong>Suggest locally</strong>
                                <small>Submit name, category &amp; local need</small>
                              </div>
                            </div>
                            <Icon name="arrowRight" size={14} className="sc-workflow-arrow" />
                            <div className="sc-workflow-step">
                              <span>2</span>
                              <div>
                                <strong>Central review</strong>
                                <small>Verify safety, staffing &amp; skill rules</small>
                              </div>
                            </div>
                            <Icon name="arrowRight" size={14} className="sc-workflow-arrow" />
                            <div className="sc-workflow-step">
                              <span>3</span>
                              <div>
                                <strong>Shared rollout</strong>
                                <small>Published to catalogue &amp; enabled</small>
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="sc-empty-actions">
                          {hasProposalFilters ? (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                setProposalSearch('');
                                setProposalStatus('ALL');
                              }}
                            >
                              Reset filters
                            </button>
                          ) : organizationId && canPropose ? (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => setShowProposal(true)}
                            >
                              <Icon name="plus" size={15} /> Suggest a service
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setActiveTab('catalogue')}
                            >
                              View active services ({allServices.length})
                            </button>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                )}

                {proposals &&
                  filteredProposals.map((proposal) => {
                    const proposalVisual = getServiceVisual({
                      id: proposal.id,
                      code: proposal.proposedName,
                      nameEn: proposal.proposedName,
                      nameMl: '',
                      descriptionEn: proposal.description,
                      isActive: true,
                      defaultMinVolunteers: proposal.suggestedMinVolunteers,
                      defaultPreferredVolunteers: proposal.suggestedMinVolunteers,
                      requiresSkills: false,
                      requiredSkillCodes: [],
                    });
                    const statusTone =
                      proposal.status === 'APPROVED'
                        ? 'is-active'
                        : proposal.status === 'REJECTED'
                          ? 'is-inactive'
                          : 'is-paused';
                    const statusLabel =
                      proposal.status === 'PENDING_REVIEW'
                        ? 'Awaiting review'
                        : proposal.status === 'APPROVED'
                          ? 'Approved'
                          : 'Declined';

                    return (
                      <tr key={proposal.id}>
                        <td>
                          <div className="service-identity">
                            <div className="service-avatar">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={proposalVisual.url}
                                alt=""
                                className="service-img"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src =
                                    'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=360&auto=format&fit=crop&q=80';
                                }}
                              />
                            </div>
                            <div className="service-meta">
                              <strong className="service-title">{proposal.proposedName}</strong>
                              <div className="service-chips">
                                <span className="category-chip">
                                  {proposal.category?.nameEn ?? 'General category'}
                                </span>
                                {proposal.isHazardousPhysical && (
                                  <span className="sc-spec-chip is-warn">Hazardous</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="sc-proposer-cell">
                            <strong>{proposal.organization?.name ?? 'Municipality'}</strong>
                            <span>
                              {proposal.proposer?.fullName
                                ? `Suggested by ${proposal.proposer.fullName}`
                                : 'Coordinator submission'}
                            </span>
                          </div>
                        </td>
                        <td>
                          <div className="sc-need-cell">
                            <p>{proposalVisual.cleanDesc || proposal.justification}</p>
                            <div className="sc-need-meta">
                              <span className="sc-spec-chip">
                                <Icon name="memberships" size={12} />
                                Min {proposal.suggestedMinVolunteers}{' '}
                                {proposal.suggestedMinVolunteers === 1 ? 'volunteer' : 'volunteers'}
                              </span>
                              {proposalVisual.cleanDesc && proposal.justification && (
                                <span className="sc-justification-hint" title={proposal.justification}>
                                  Why: {proposal.justification}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="sc-status-cell">
                            <span className={`sc-status-pill ${statusTone}`}>
                              <i aria-hidden="true" /> {statusLabel}
                            </span>
                            {proposal.rejectionReason && (
                              <small className="sc-rejection-note">
                                Reason: {proposal.rejectionReason}
                              </small>
                            )}
                          </div>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {isGlobal && proposal.status === 'PENDING_REVIEW' ? (
                            <div className="sc-table-actions">
                              {unlinkedProposal?.proposal.id === proposal.id ? (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() =>
                                    void linkApprovedProposal(proposal, unlinkedProposal.service)
                                  }
                                >
                                  Finish approval
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => setReviewingProposal(proposal)}
                                >
                                  Create &amp; approve
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm sc-deactivate-btn"
                                onClick={() =>
                                  openAction({
                                    title: `Decline “${proposal.proposedName}”`,
                                    submitLabel: 'Decline request',
                                    fields: [
                                      {
                                        key: 'rejectionReason',
                                        label: 'Reason for declining',
                                        type: 'textarea',
                                        minLength: 5,
                                        maxLength: 1000,
                                      },
                                    ],
                                    submit: (values) =>
                                      backend(`/catalogue/proposals/${proposal.id}/review`, 'PATCH', {
                                        status: 'REJECTED',
                                        rejectionReason: values.rejectionReason!.trim(),
                                      }),
                                    successMessage: () => 'Service request declined.',
                                  })
                                }
                              >
                                Decline
                              </button>
                            </div>
                          ) : (
                            <span className="sc-action-muted">
                              {proposal.status === 'PENDING_REVIEW'
                                ? 'In review'
                                : proposal.status === 'APPROVED'
                                  ? 'Published'
                                  : 'Closed'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 1: MAIN SERVICE CATALOGUE */}
      {activeTab === 'catalogue' && (
        <>
          <div className="na-card sc-filter-card">
            {/* One-Click Category Pills */}
            {categories.length > 0 && (
              <div className="sc-category-strip" role="group" aria-label="Filter by category">
                <button
                  type="button"
                  className="sc-cat-pill"
                  aria-pressed={category === ''}
                  onClick={() => {
                    setCategory('');
                    setPage(1);
                  }}
                >
                  All categories <span>{allServices.length}</span>
                </button>
                {categories.map((cat) => {
                  const count = allServices.filter((s) => s.category?.id === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      className="sc-cat-pill"
                      aria-pressed={category === cat.id}
                      onClick={() => {
                        setCategory(category === cat.id ? '' : cat.id);
                        setPage(1);
                      }}
                    >
                      {cat.nameEn} <span>{count}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Search & Secondary Filters */}
            <div className="sc-filter-controls">
              <div className="sc-search-box">
                <Icon name="search" size={16} />
                <input
                  type="search"
                  aria-label="Search services"
                  placeholder="Search by English or Malayalam name, code, or keyword…"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
                {search && (
                  <button
                    type="button"
                    className="sc-clear-icon"
                    title="Clear search"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearch('');
                      setPage(1);
                    }}
                  >
                    <Icon name="close" size={14} />
                  </button>
                )}
              </div>

              <div className="sc-dropdown-group">
                <select
                  className="form-input"
                  aria-label="Skill requirement"
                  value={skillFilter}
                  onChange={(e) => {
                    setSkillFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="ALL">All skill levels</option>
                  <option value="NONE">Open to all volunteers</option>
                  <option value="REQUIRED">Verified skills required</option>
                </select>

                <select
                  className="form-input"
                  aria-label="Status"
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="ALL">All statuses</option>
                  <option value="ACTIVE">Active centrally</option>
                  <option value="INACTIVE">Inactive centrally</option>
                  {organizationId && (
                    <>
                      <option value="ENABLED">Enabled locally</option>
                      <option value="DISABLED">Paused locally</option>
                      <option value="NOT_CONFIGURED">Not configured</option>
                    </>
                  )}
                </select>

                {hasFilters && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
                    Reset
                  </button>
                )}
              </div>

              <span className="sc-match-count">
                Showing <strong>{matches.length}</strong> of {allServices.length}
              </span>
            </div>
          </div>

          {!data && !error && (
            <div className="na-loading-card" role="status">
              <Icon name="refresh" size={18} />
              <span>Loading service catalogue…</span>
            </div>
          )}

          {data && matches.length === 0 && (
            <div className="na-card na-all-clear">
              <span className="na-clear-badge" aria-hidden="true">
                <Icon name="catalogue" size={22} />
              </span>
              <strong>No services match your current filters</strong>
              <p>Try clearing your search or switching back to all categories.</p>
              <div className="na-clear-actions">
                {hasFilters && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
                    Reset all filters
                  </button>
                )}
                {isGlobal && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setShowAddService(true)}
                  >
                    <Icon name="plus" size={15} /> Add new service
                  </button>
                )}
              </div>
            </div>
          )}

          {/* CARDS VIEW (Default) */}
          {data && matches.length > 0 && viewMode === 'cards' && (
            <div className="sc-cards-grid">
              {pageItems.map((service) => {
                const local = entries.get(service.id);
                const visual = getServiceVisual(service);
                const minVols =
                  organizationId && local ? local.minVolunteers : service.defaultMinVolunteers;
                const prefVols =
                  organizationId && local
                    ? local.preferredVolunteers
                    : service.defaultPreferredVolunteers;

                return (
                  <article
                    key={service.id}
                    className={`na-card sc-service-card${!service.isActive ? ' is-muted' : ''}`}
                  >
                    <div className="sc-card-media">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={
                          service.photoVersion
                            ? `/api/backend/catalogue/global/${service.id}/photo?v=${encodeURIComponent(service.photoVersion)}`
                            : visual.url
                        }
                        alt={service.nameEn}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=360&auto=format&fit=crop&q=80';
                        }}
                      />
                      <div className="sc-media-overlay">
                        <span className="sc-cat-tag">
                          {service.category?.nameEn ?? 'General'}
                        </span>
                        {renderStatusPill(service, local)}
                      </div>
                    </div>

                    <div className="sc-card-body">
                      <div className="sc-card-titles">
                        <div>
                          <h3>{local?.customLabelEn || service.nameEn}</h3>
                          {(local?.customLabelMl || service.nameMl) && (
                            <span className="sc-ml-title">
                              {local?.customLabelMl || service.nameMl}
                            </span>
                          )}
                        </div>
                        <code className="sc-code-tag">{service.code}</code>
                      </div>

                      {visual.cleanDesc && <p className="sc-card-desc">{visual.cleanDesc}</p>}

                      <div className="sc-specs-row">
                        <span className="sc-spec-chip">
                          <Icon name="memberships" size={13} />
                          {minVols === prefVols
                            ? `${minVols} ${minVols === 1 ? 'volunteer' : 'volunteers'}`
                            : `${minVols}–${prefVols} volunteers`}
                        </span>

                        {service.requiresSkills ? (
                          (service.requiredSkillCodes ?? []).length > 0 ? (
                            service.requiredSkillCodes.map((code) => (
                              <span key={code} className="sc-spec-chip is-skill">
                                <Icon name="safety" size={13} />
                                {code}
                              </span>
                            ))
                          ) : (
                            <span className="sc-spec-chip is-warn">Skills unconfigured</span>
                          )
                        ) : (
                          <span className="sc-spec-chip is-open">
                            <Icon name="check" size={13} /> Open to all
                          </span>
                        )}

                        {service.isHazardousPhysical && (
                          <span className="sc-spec-chip is-warn">Hazardous</span>
                        )}
                        {local?.requiresCoordinatorDispatch && (
                          <span className="sc-spec-chip is-skill">Dispatch only</span>
                        )}
                      </div>

                      {local?.localInstructionsEn && (
                        <div className="sc-local-callout">
                          <strong>Local note:</strong> {local.localInstructionsEn}
                        </div>
                      )}
                    </div>

                    <footer className="sc-card-footer">
                      <label
                        className="btn btn-secondary btn-sm"
                        style={{
                          cursor: pending ? 'not-allowed' : 'pointer',
                          opacity: pending ? 0.6 : 1,
                        }}
                      >
                        {service.photoVersion ? 'Change photo' : 'Add photo'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          disabled={pending}
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (file) void uploadServicePhoto(service, file);
                          }}
                        />
                      </label>
                      {service.photoVersion && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm sc-deactivate-btn"
                          disabled={pending}
                          onClick={() => void removeServicePhoto(service)}
                        >
                          Remove photo
                        </button>
                      )}
                      {organizationId ? (
                        <>
                          {(service.isActive || local?.isEnabled) && (
                            <button
                              type="button"
                              className={`btn btn-sm ${local?.isEnabled ? 'btn-secondary' : 'btn-primary'}`}
                              disabled={pending}
                              onClick={() => setLocalAvailability(service, local)}
                            >
                              {local?.isEnabled ? 'Pause locally' : 'Enable locally'}
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={pending || (!service.isActive && !local)}
                            onClick={() => configure(service, local)}
                          >
                            Local settings
                          </button>
                          {isGlobal && (
                            <button
                              type="button"
                              className="sc-icon-action"
                              disabled={pending}
                              title="Edit global service rules"
                              aria-label={`Edit global rules for ${service.nameEn}`}
                              onClick={() => setEditingService(service)}
                            >
                              <Icon name="operations" size={15} />
                            </button>
                          )}
                        </>
                      ) : (
                        isGlobal && (
                          <>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              disabled={pending}
                              onClick={() => setEditingService(service)}
                            >
                              <Icon name="operations" size={14} /> Edit rules
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${service.isActive ? 'btn-secondary sc-deactivate-btn' : 'btn-primary'}`}
                              disabled={pending}
                              onClick={() => void toggleServiceActive(service)}
                            >
                              {service.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          </>
                        )
                      )}
                    </footer>
                  </article>
                );
              })}
            </div>
          )}

          {/* TABLE VIEW (Compact mode) */}
          {data && matches.length > 0 && viewMode === 'table' && (
            <div className="table-container glass-panel">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th style={{ width: '38%' }}>Service</th>
                    <th style={{ width: '16%' }}>Staffing</th>
                    <th style={{ width: '18%' }}>Skills</th>
                    <th style={{ width: '14%' }}>
                      {organizationId ? 'Local Status' : 'Central Status'}
                    </th>
                    <th style={{ width: '14%', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((service) => {
                    const local = entries.get(service.id);
                    const visual = getServiceVisual(service);
                    const minVols =
                      organizationId && local ? local.minVolunteers : service.defaultMinVolunteers;
                    const prefVols =
                      organizationId && local
                        ? local.preferredVolunteers
                        : service.defaultPreferredVolunteers;

                    return (
                      <tr key={service.id}>
                        <td>
                          <div className="service-identity">
                            <div className="service-avatar">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={visual.url}
                                alt={service.nameEn}
                                className="service-img"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src =
                                    'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=360&auto=format&fit=crop&q=80';
                                }}
                              />
                            </div>
                            <div className="service-meta">
                              <div className="service-title-group">
                                <strong className="service-title">
                                  {local?.customLabelEn || service.nameEn}
                                </strong>
                                <span className="service-sub-ml">
                                  {local?.customLabelMl || service.nameMl}
                                </span>
                              </div>
                              <div className="service-chips">
                                <span className="code-chip">{service.code}</span>
                                {service.category && (
                                  <span className="category-chip">{service.category.nameEn}</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="sc-spec-chip">
                            <Icon name="memberships" size={13} />
                            {minVols === prefVols ? `${minVols} vol` : `${minVols}–${prefVols} vols`}
                          </span>
                        </td>
                        <td>
                          {service.requiresSkills ? (
                            (service.requiredSkillCodes ?? []).length > 0 ? (
                              <div className="skills-pill-group">
                                {service.requiredSkillCodes.map((code) => (
                                  <span key={code} className="sc-spec-chip is-skill">
                                    {code}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="sc-spec-chip is-warn">Needs review</span>
                            )
                          ) : (
                            <span className="sc-spec-chip is-open">Open to all</span>
                          )}
                        </td>
                        <td>{renderStatusPill(service, local)}</td>
                        <td style={{ textAlign: 'right' }}>
                          <div className="sc-table-actions">
                            {organizationId ? (
                              <>
                                {(service.isActive || local?.isEnabled) && (
                                  <button
                                    type="button"
                                    className={`btn btn-sm ${local?.isEnabled ? 'btn-secondary' : 'btn-primary'}`}
                                    disabled={pending}
                                    onClick={() => setLocalAvailability(service, local)}
                                  >
                                    {local?.isEnabled ? 'Pause' : 'Enable'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  disabled={pending || (!service.isActive && !local)}
                                  onClick={() => configure(service, local)}
                                >
                                  Settings
                                </button>
                                {isGlobal && (
                                  <button
                                    type="button"
                                    className="sc-icon-action"
                                    disabled={pending}
                                    title="Edit global rules"
                                    aria-label={`Edit global rules for ${service.nameEn}`}
                                    onClick={() => setEditingService(service)}
                                  >
                                    <Icon name="operations" size={15} />
                                  </button>
                                )}
                              </>
                            ) : (
                              isGlobal && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    disabled={pending}
                                    onClick={() => setEditingService(service)}
                                  >
                                    Edit rules
                                  </button>
                                  <button
                                    type="button"
                                    className={`btn btn-sm ${service.isActive ? 'btn-secondary sc-deactivate-btn' : 'btn-primary'}`}
                                    disabled={pending}
                                    onClick={() => void toggleServiceActive(service)}
                                  >
                                    {service.isActive ? 'Deactivate' : 'Activate'}
                                  </button>
                                </>
                              )
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {data && matches.length > pageSize && (
            <div className="pagination">
              <span>
                Page {currentPage} of {totalPages} · {matches.length} services
              </span>
              <div className="action-row">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pending || currentPage === 1}
                  onClick={() => setPage(currentPage - 1)}
                >
                  <Icon name="chevronLeft" size={15} /> Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pending || currentPage >= totalPages}
                  onClick={() => setPage(currentPage + 1)}
                >
                  Next <Icon name="chevronRight" size={15} />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* DEDICATED MODAL: ADD SERVICE (WITH FILE UPLOAD & PHOTO GALLERY) */}
      {showAddService && (
        <AddServiceModal
          categories={activeCategories}
          publishOrganizations={publishOrganizations}
          initialOrganizationId={organizationId}
          onClose={() => setShowAddService(false)}
          onExpired={onExpired}
          onSuccess={(newService, publishedCount) => {
            setShowAddService(false);
            setNotice(publishedCount
              ? `"${newService.nameEn}" is now available in ${publishedCount} ${publishedCount === 1 ? 'municipality' : 'municipalities'}.`
              : `"${newService.nameEn}" was added to the shared catalogue.`);
            setLocalRevision((v) => v + 1);
          }}
          onCategoryCreated={rememberCategory}
        />
      )}

      {showProposal && organizationId && (
        <ServiceProposalModal
          organizationId={organizationId}
          categories={activeCategories}
          onClose={() => setShowProposal(false)}
          onExpired={onExpired}
          onSuccess={(proposal) => {
            setShowProposal(false);
            setNotice(`“${proposal.proposedName}” was sent to the central catalogue team.`);
            setLocalRevision((value) => value + 1);
          }}
        />
      )}

      {reviewingProposal && (
        <AddServiceModal
          categories={activeCategories}
          initial={{
            categoryId: reviewingProposal.categoryId,
            nameEn: reviewingProposal.proposedName,
            descriptionEn: reviewingProposal.description,
            minVolunteers: reviewingProposal.suggestedMinVolunteers,
            isHazardous: reviewingProposal.isHazardousPhysical,
          }}
          onClose={() => setReviewingProposal(null)}
          onExpired={onExpired}
          onSuccess={(service) => {
            const proposal = reviewingProposal;
            setReviewingProposal(null);
            if (proposal) void linkApprovedProposal(proposal, service);
          }}
          onCategoryCreated={rememberCategory}
        />
      )}

      {/* DEDICATED MODAL: ADD CATEGORY */}
      {showAddCategory && (
        <AddCategoryModal
          onClose={() => setShowAddCategory(false)}
          onExpired={onExpired}
          onSuccess={(newCat) => {
            setShowAddCategory(false);
            setNotice(`Category "${newCat.nameEn}" created successfully!`);
            setLocalRevision((v) => v + 1);
          }}
        />
      )}

      {/* DEDICATED MODAL: EDIT SERVICE RULES */}
      {editingService && (
        <EditServiceModal
          service={editingService}
          onClose={() => setEditingService(null)}
          onExpired={onExpired}
          onSuccess={() => {
            setEditingService(null);
            setNotice(`Service rules for "${editingService.nameEn}" updated.`);
            setLocalRevision((v) => v + 1);
          }}
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENT: ADD SERVICE MODAL (With File Upload & Curated Photo Library)
// ─────────────────────────────────────────────────────────────────────────────
function ServiceProposalModal({
  organizationId,
  categories,
  onClose,
  onExpired,
  onSuccess,
}: {
  organizationId: string;
  categories: { id: string; nameEn: string }[];
  onClose: () => void;
  onExpired: () => void;
  onSuccess: (proposal: ServiceProposal) => void;
}) {
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [justification, setJustification] = useState('');
  const [minimum, setMinimum] = useState(1);
  const [hazardous, setHazardous] = useState(false);
  const [imageUrl, setImageUrl] = useState(
    CURATED_SERVICE_PHOTOS.find((photo) => photo.name === 'Community Care')?.url ?? '',
  );
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  async function selectImage(file?: File) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Choose a JPG, PNG or WebP image.');
      return;
    }
    setError('');
    setProcessing(true);
    try {
      setImageUrl(await resizeImageToDataUri(file, 240, 0.58));
    } catch {
      setError('Could not prepare that image. Please choose another file.');
    } finally {
      setProcessing(false);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!categoryId) {
      setError('Choose a service category first.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const result = await backend<ServiceProposal>(
        `/organizations/${organizationId}/catalogue/proposals`,
        'POST',
        {
          categoryId,
          proposedName: name.trim(),
          description: `${imageUrl.trim() ? `[img:${imageUrl.trim()}] ` : ''}${description.trim()}`,
          justification: justification.trim(),
          suggestedMinVolunteers: Number(minimum),
          isHazardousPhysical: hazardous,
        },
      );
      onSuccess(result);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) onExpired();
      else setError(cause instanceof Error ? cause.message : 'Could not send this service request.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modern-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !saving && onClose()}>
      <section className="modern-modal-card proposal-modal-card" role="dialog" aria-modal="true" aria-labelledby="service-proposal-title">
        <form onSubmit={(event) => void submit(event)}>
          <header className="proposal-modal-header">
            <span className="proposal-modal-kicker">LOCAL SERVICE REQUEST</span>
            <h2 id="service-proposal-title">Suggest a service</h2>
            <p>A Super Admin reviews suggestions before a service is added to the shared catalogue.</p>
          </header>
          <div className="proposal-form-grid">
            <label>Service name<input className="form-input" required minLength={3} maxLength={150} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Community garden support" /></label>
            <label>Category<select className="form-input" required value={categoryId} onChange={(event) => setCategoryId(event.target.value)}><option value="" disabled>Choose a category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.nameEn}</option>)}</select></label>
            <label className="proposal-form-wide">What will volunteers do?<textarea className="form-input" required minLength={10} maxLength={1000} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe the service in clear terms." /></label>
            <label className="proposal-form-wide">Why does your community need this?<textarea className="form-input" required minLength={10} maxLength={1000} rows={3} value={justification} onChange={(event) => setJustification(event.target.value)} placeholder="Share the local need or gap this service addresses." /></label>
            <label>Minimum volunteers<input className="form-input" type="number" min={1} max={100} step={1} value={minimum} onChange={(event) => setMinimum(Number(event.target.value))} /></label>
            <label className="proposal-hazard-toggle"><input type="checkbox" checked={hazardous} onChange={(event) => setHazardous(event.target.checked)} /> This involves heavy or risky physical work</label>
            <div className="proposal-form-wide">
              <span className="proposal-field-label">Service image</span>
              <div className="proposal-image-tools">
                <button type="button" className="btn btn-secondary btn-sm" disabled={processing} onClick={() => fileInput.current?.click()}>{processing ? 'Preparing…' : 'Upload image'}</button>
                <input ref={fileInput} hidden type="file" accept="image/*" onChange={(event) => void selectImage(event.target.files?.[0])} />
                <input className="form-input" type="url" aria-label="Image URL" placeholder="Or paste an image link" value={imageUrl.startsWith('data:') ? '' : imageUrl} onChange={(event) => setImageUrl(event.target.value)} />
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setImageUrl('')}>Remove</button>
              </div>
              <div className="proposal-photo-library" aria-label="Choose a service image">
                {CURATED_SERVICE_PHOTOS.map((photo) => (
                  <button key={photo.name} type="button" className={`proposal-photo-option ${imageUrl === photo.url ? 'selected' : ''}`} aria-label={`Use ${photo.name} image`} title={photo.name} onClick={() => setImageUrl(photo.url)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo.url} alt="" />
                  </button>
                ))}
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {imageUrl && <img className="proposal-image-preview" src={imageUrl} alt="Service image preview" />}
            </div>
          </div>
          {error && <p className="error-message" role="alert">{error}</p>}
          <footer className="proposal-modal-footer">
            <button type="button" className="btn btn-secondary" disabled={saving} onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving || processing || !categories.length}>{saving ? 'Sending…' : 'Send suggestion'}</button>
          </footer>
        </form>
      </section>
    </div>
  );
}

function AddServiceModal({
  categories,
  publishOrganizations,
  initialOrganizationId,
  initial,
  onClose,
  onExpired,
  onSuccess,
  onCategoryCreated,
}: {
  categories: { id: string; nameEn: string }[];
  publishOrganizations?: PublishOrganization[];
  initialOrganizationId?: string | null;
  initial?: {
    categoryId?: string;
    nameEn?: string;
    descriptionEn?: string;
    minVolunteers?: number;
    isHazardous?: boolean;
  };
  onClose: () => void;
  onExpired: () => void;
  onSuccess: (service: Service, publishedCount: number) => void;
  onCategoryCreated: (category: Category) => void;
}) {
  const embedded = getEmbeddedServiceImage(initial?.descriptionEn);
  const [categoryId, setCategoryId] = useState(initial?.categoryId || categories[0]?.id || '');
  const [addingCategory, setAddingCategory] = useState(false);
  const [selectedOrganizations, setSelectedOrganizations] = useState<string[]>(
    initialOrganizationId && publishOrganizations?.some((org) => org.id === initialOrganizationId)
      ? [initialOrganizationId]
      : [],
  );
  const publishOrganizationIds = (publishOrganizations ?? [])
    .filter((org) => selectedOrganizations.includes(org.id))
    .map((org) => org.id);
  const [code, setCode] = useState(
    initial?.nameEn?.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 32) ?? '',
  );
  const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);
  const [nameEn, setNameEn] = useState(initial?.nameEn ?? '');
  const [nameMl, setNameMl] = useState('');
  const [descriptionEn, setDescriptionEn] = useState(embedded.cleanDescription);
  const [descriptionMl, setDescriptionMl] = useState('');
  const [minVolunteers, setMinVolunteers] = useState(initial?.minVolunteers ?? 1);
  const [preferredVolunteers, setPreferredVolunteers] = useState(initial?.minVolunteers ?? 1);
  const [requiresSkills, setRequiresSkills] = useState(false);
  const [skillCodesInput, setSkillCodesInput] = useState('');
  const [isHazardous, setIsHazardous] = useState(initial?.isHazardous ?? false);
  const [isEmergencyProhibited, setIsEmergencyProhibited] = useState(true);
  const [baseRate, setBaseRate] = useState(1.0);

  // Visual Image Upload & Selection
  const [uploadMode, setUploadMode] = useState<'upload' | 'library' | 'url'>('upload');
  const [imageUrl, setImageUrl] = useState(
    embedded.imageUrl ||
      CURATED_SERVICE_PHOTOS.find((photo) => photo.name === 'Community Care')?.url ||
      CURATED_SERVICE_PHOTOS[0]?.url ||
      '',
  );
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const selectedCategoryName = categories.find((c) => c.id === categoryId)?.nameEn || 'General';

  function handleNameEnChange(val: string) {
    setNameEn(val);
    if (!codeManuallyEdited) {
      const generated = val
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .slice(0, 32);
      setCode(generated);
    }
  }

  function handleAutoGenerateCode() {
    const generated = nameEn
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .slice(0, 32);
    setCode(generated);
    setCodeManuallyEdited(false);
  }

  function toggleSkillTag(tag: string) {
    const currentTags = skillCodesInput
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    if (currentTags.includes(tag)) {
      setSkillCodesInput(currentTags.filter((t) => t !== tag).join(', '));
    } else {
      setSkillCodesInput([...currentTags, tag].join(', '));
    }
  }

  const activeSkillsList = skillCodesInput
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, WebP).');
      return;
    }

    try {
      setIsProcessingFile(true);
      setError('');
      const dataUri = await resizeImageToDataUri(file, 400, 0.75);
      setImageUrl(dataUri);
      setUploadedFile(file);
      setUploadedFileName(file.name);
    } catch {
      setError('Could not process this image file. Please try another.');
    } finally {
      setIsProcessingFile(false);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please drop a valid image file.');
      return;
    }

    setIsProcessingFile(true);
    resizeImageToDataUri(file, 400, 0.75)
      .then((dataUri) => {
        setImageUrl(dataUri);
        setUploadedFile(file);
        setUploadedFileName(file.name);
        setError('');
      })
      .catch(() => {
        setError('Failed to process dropped image.');
      })
      .finally(() => {
        setIsProcessingFile(false);
      });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!categoryId) {
      setError('Please select or create a category first.');
      return;
    }
    if (!code.trim() || !nameEn.trim() || !nameMl.trim()) {
      setError('Service code, English name and Malayalam name are required.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      let finalDescriptionEn = descriptionEn.trim();
      if (!uploadedFile && imageUrl.trim() && !imageUrl.trim().startsWith('data:')) {
        finalDescriptionEn = `[img:${imageUrl.trim()}] ${finalDescriptionEn}`.trim();
      }

      const payload = {
        categoryId,
        code: code.trim().toUpperCase().replace(/\s+/g, '_'),
        nameEn: nameEn.trim(),
        nameMl: nameMl.trim(),
        descriptionEn: finalDescriptionEn || undefined,
        descriptionMl: descriptionMl.trim() || undefined,
        defaultMinVolunteers: Number(minVolunteers),
        defaultPreferredVolunteers: Math.max(Number(preferredVolunteers), Number(minVolunteers)),
        isHazardousPhysical: isHazardous,
        requiresSkills: requiresSkills,
        requiredSkillCodes: requiresSkills
          ? skillCodes(skillCodesInput, true)
          : [],
        isEmergencyProhibited: isEmergencyProhibited,
        baseCreditRateHourly: Number(baseRate) || 1.0,
        ...(publishOrganizationIds.length ? { publishOrganizationIds } : {}),
      };

      const result = await backend<Service>('/catalogue/global', 'POST', payload);
      if (uploadedFile && result?.id) {
        const form = new FormData();
        form.append('file', uploadedFile);
        const uploaded = await backendFormData<{ photoVersion?: string }>(
          `/catalogue/global/${result.id}/photo`,
          form,
          'PUT',
        );
        if (uploaded?.photoVersion) {
          result.photoVersion = uploaded.photoVersion;
        }
      }
      onSuccess(result, publishOrganizationIds.length);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        onExpired();
      } else {
        setError(cause instanceof Error ? cause.message : 'Failed to create service');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
    <div className="modern-modal-backdrop" style={addingCategory ? { display: 'none' } : undefined} onClick={(e) => !saving && e.target === e.currentTarget && onClose()}>
      <div className="modern-modal-card modal-service-optimized" role="dialog" aria-modal="true" aria-labelledby="add-service-title">
        <header className="modern-modal-header">
          <div className="modern-modal-title-group">
            <div className="modern-modal-badge">
              <Icon name="plus" />
            </div>
            <div>
              <h2 id="add-service-title">Add New Service</h2>
              <p>Configure service identity, visual photo, volunteer staffing, and platform rules</p>
            </div>
          </div>
          <button type="button" className="modern-modal-close" onClick={onClose} aria-label="Close" disabled={saving}>
            <Icon name="close" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="service-modal-form">
          <div className="service-modal-split">
            {/* LEFT COLUMN: FORM FIELDS */}
            <div className="service-modal-fields">
              {error && (
                <p role="alert" className="error-message">
                  {error}
                </p>
              )}

              {/* CARD 1: SERVICE IDENTITY */}
              <div className="modal-section-card">
                <div className="modal-section-card-title">
                  <div className="modal-section-title-left">
                    <span className="modal-section-badge">1</span>
                    <span className="modal-section-title-text">Service Identity</span>
                  </div>
                  <button
                    type="button"
                    className="quick-action-link"
                    onClick={() => setAddingCategory(true)}
                  >
                    + New Category
                  </button>
                </div>

                <div className="form-grid-2">
                  <div className="form-field">
                    <label className="form-field-label">Category</label>
                    <select
                      className="form-input"
                      required
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                    >
                      <option value="" disabled>Choose a category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label className="form-field-label">
                      <span>Service Code</span>
                      <button
                        type="button"
                        className="quick-action-link"
                        onClick={handleAutoGenerateCode}
                        title="Auto-generate code from English name"
                      >
                        ⚡ Auto
                      </button>
                    </label>
                    <input
                      className="form-input font-mono"
                      required
                      placeholder="e.g. ELDER_CARE_DAILY"
                      value={code}
                      onChange={(e) => {
                        setCodeManuallyEdited(true);
                        setCode(e.target.value.toUpperCase().replace(/\s+/g, '_'));
                      }}
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field">
                    <label className="form-field-label">Name (English)</label>
                    <input
                      className="form-input"
                      required
                      placeholder="e.g. Senior Friendly Visit"
                      value={nameEn}
                      onChange={(e) => handleNameEnChange(e.target.value)}
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-field-label">Name (Malayalam)</label>
                    <input
                      className="form-input"
                      required
                      placeholder="e.g. മുതിർന്നവരെ സന്ദർശിക്കൽ"
                      value={nameMl}
                      onChange={(e) => setNameMl(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field">
                    <label className="form-field-label">
                      <span>Description (English)</span>
                      <span className="form-field-optional">Optional</span>
                    </label>
                    <textarea
                      className="form-input"
                      rows={2}
                      placeholder="Brief summary of activities, expectations, and scope..."
                      value={descriptionEn}
                      onChange={(e) => setDescriptionEn(e.target.value)}
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-field-label">
                      <span>Description (Malayalam)</span>
                      <span className="form-field-optional">Optional</span>
                    </label>
                    <textarea
                      className="form-input"
                      rows={2}
                      placeholder="മലയാളത്തിലുള്ള വിശദീകരണം..."
                      value={descriptionMl}
                      onChange={(e) => setDescriptionMl(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <details open>
                <summary>Service photo</summary>
              <div className="modal-section-card">
                <div className="modal-section-card-title">
                  <div className="modal-section-title-left">
                    <span className="modal-section-badge">2</span>
                    <span className="modal-section-title-text">Service Photo</span>
                  </div>
                  <div className="modal-upload-tabs" style={{ margin: 0 }}>
                    <button
                      type="button"
                      className={`modal-tab-btn ${uploadMode === 'upload' ? 'is-active' : ''}`}
                      onClick={() => setUploadMode('upload')}
                    >
                      Upload File
                    </button>
                    <button
                      type="button"
                      className={`modal-tab-btn ${uploadMode === 'library' ? 'is-active' : ''}`}
                      onClick={() => setUploadMode('library')}
                    >
                      Photo Library ({CURATED_SERVICE_PHOTOS.length})
                    </button>
                    <button
                      type="button"
                      className={`modal-tab-btn ${uploadMode === 'url' ? 'is-active' : ''}`}
                      onClick={() => setUploadMode('url')}
                    >
                      Image URL
                    </button>
                  </div>
                </div>

                {uploadMode === 'upload' && (
                  <div>
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleFileChange}
                    />
                    <div
                      className="file-upload-dropzone"
                      onClick={() => fileInputRef.current?.click()}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={handleDrop}
                    >
                      <Icon name="requests" />
                      <div>
                        <span className="dropzone-text">
                          {isProcessingFile
                            ? 'Optimizing and compressing image…'
                            : uploadedFileName
                              ? `Selected: ${uploadedFileName}`
                              : 'Click to browse or drop an image file here'}
                        </span>
                        <span className="dropzone-sub">
                          Supports JPG, PNG, WebP (auto-optimized and compressed for storage)
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {uploadMode === 'library' && (
                  <div className="photo-preset-grid-4">
                    {CURATED_SERVICE_PHOTOS.map((preset) => (
                      <button
                        type="button"
                        key={preset.name}
                        className={`photo-preset-card ${imageUrl === preset.url ? 'is-active' : ''}`}
                        onClick={() => setImageUrl(preset.url)}
                        title={preset.name}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={preset.url} alt={preset.name} />
                        <span className="photo-preset-name">{preset.name}</span>
                        {imageUrl === preset.url && (
                          <span className="preset-check-badge">
                            <Icon name="check" />
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {uploadMode === 'url' && (
                  <div className="form-field">
                    <input
                      type="url"
                      className="modal-img-url-input"
                      placeholder="Paste image link (https://...)"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                    />
                    <span className="form-field-optional" style={{ marginTop: 2 }}>
                      Direct public link from Unsplash, Pexels, or cloud storage
                    </span>
                  </div>
                )}
              </div>

              </details>
              {publishOrganizations && (
                <fieldset className="modal-section-card">
                  <legend>Publish to municipalities</legend>
                  <p className="help-text">Members can request this service in the municipalities you select. Leave all unchecked to add it to the shared catalogue only.</p>
                  <div className="stack">
                    {publishOrganizations.map((org) => (
                      <label key={org.id}>
                        <input
                          type="checkbox"
                          checked={selectedOrganizations.includes(org.id)}
                          onChange={(event) => {
                            const checked = event.target.checked;
                            setSelectedOrganizations((current) => checked
                              ? [...current, org.id]
                              : current.filter((id) => id !== org.id));
                          }}
                        />{' '}{org.name}
                      </label>
                    ))}
                    {!publishOrganizations.length && <p className="help-text">No active municipalities available.</p>}
                  </div>
                </fieldset>
              )}
              <details>
                <summary>Advanced settings</summary>
              {/* CARD 3: STAFFING & CREDITS */}
              <div className="modal-section-card">
                <div className="modal-section-card-title">
                  <div className="modal-section-title-left">
                    <span className="modal-section-badge">3</span>
                    <span className="modal-section-title-text">Volunteers & Credit Rate</span>
                  </div>
                  <span className="modal-section-hint">Standard staffing headcount & rates</span>
                </div>

                <div className="form-grid-3">
                  <div className="form-field">
                    <label className="form-field-label">Min Volunteers</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      className="form-input"
                      value={minVolunteers}
                      onChange={(e) => setMinVolunteers(Number(e.target.value) || 1)}
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-field-label">Preferred Volunteers</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      className="form-input"
                      value={preferredVolunteers}
                      onChange={(e) => setPreferredVolunteers(Number(e.target.value) || 1)}
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-field-label">Rate (TC / hr)</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0.25"
                      max="10"
                      className="form-input"
                      value={baseRate}
                      onChange={(e) => setBaseRate(Number(e.target.value) || 1.0)}
                    />
                  </div>
                </div>
              </div>

              {/* CARD 4: SAFETY & REQUIREMENTS */}
              <div className="modal-section-card">
                <div className="modal-section-card-title">
                  <div className="modal-section-title-left">
                    <span className="modal-section-badge">4</span>
                    <span className="modal-section-title-text">Safety & Requirements</span>
                  </div>
                  <span className="modal-section-hint">Verification and risk policies</span>
                </div>

                <div className="stack" style={{ gap: 10 }}>
                  <label className="modern-toggle-box">
                    <div>
                      <strong>Verified Skills Required</strong>
                      <small>Only approved volunteers with matching verified skills can accept requests</small>
                    </div>
                    <input
                      type="checkbox"
                      checked={requiresSkills}
                      onChange={(e) => setRequiresSkills(e.target.checked)}
                    />
                  </label>

                  {requiresSkills && (
                    <div style={{ background: 'var(--admin-subtle, #f8fafc)', padding: 12, borderRadius: 10, border: '1px solid var(--admin-line, #e2e8f0)' }}>
                      <div className="form-field">
                        <label className="form-field-label">
                          <span>Required Skill Codes</span>
                          <span className="form-field-optional">Click presets below or type codes</span>
                        </label>
                        <input
                          className="form-input font-mono"
                          placeholder="e.g. FIRST_AID, ELDER_CARE"
                          value={skillCodesInput}
                          onChange={(e) => setSkillCodesInput(e.target.value)}
                        />
                      </div>

                      <div className="skill-tag-picker">
                        {POPULAR_SKILL_TAGS.map((tag) => {
                          const isSelected = activeSkillsList.includes(tag);
                          return (
                            <button
                              type="button"
                              key={tag}
                              className={`skill-tag-chip ${isSelected ? 'is-selected' : ''}`}
                              onClick={() => toggleSkillTag(tag)}
                            >
                              {isSelected ? '✓ ' : '+ '}
                              {tag}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <label className="modern-toggle-box">
                    <div>
                      <strong>Heavy or Risky Physical Work</strong>
                      <small>If team falls below minimum safe headcount, automated dispatch halts</small>
                    </div>
                    <input
                      type="checkbox"
                      checked={isHazardous}
                      onChange={(e) => setIsHazardous(e.target.checked)}
                    />
                  </label>

                  <label className="modern-toggle-box">
                    <div>
                      <strong>Emergency Prohibited</strong>
                      <small>Strict disclaimer against emergency use (112 / medical dispatch must be called)</small>
                    </div>
                    <input
                      type="checkbox"
                      checked={isEmergencyProhibited}
                      onChange={(e) => setIsEmergencyProhibited(e.target.checked)}
                    />
                  </label>
                </div>
              </div>
              </details>
            </div>

            {/* RIGHT COLUMN: STICKY LIVE PREVIEW */}
            <div className="service-modal-preview-col">
              <div className="live-preview-box">
                <div className="live-preview-header">
                  <span>Service preview</span>
                </div>

                <div className="service-card-mockup">
                  <div className="mockup-img-wrap">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageUrl}
                      alt={nameEn || 'Service'}
                      className="mockup-img"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=360&auto=format&fit=crop&q=80';
                      }}
                    />
                    <div className="mockup-cat-badge">{selectedCategoryName}</div>
                    <div className="mockup-rate-badge">{baseRate.toFixed(2)} TC/hr</div>
                  </div>

                  <div className="mockup-body">
                    <span className="mockup-code">{code || 'SERVICE_CODE'}</span>
                    <h4 className="mockup-title">{nameEn || 'Service Title (English)'}</h4>
                    <p className="mockup-title-ml">{nameMl || 'സർവീസിന്റെ പേര് (മലയാളം)'}</p>
                    <p className="mockup-desc">
                      {descriptionEn ||
                        'Description of the volunteer activity, who it helps, and key instructions...'}
                    </p>

                    <div className="mockup-pills">
                      <span className="mockup-pill pill-blue">
                        <Icon name="memberships" />
                        {minVolunteers === preferredVolunteers
                          ? `${minVolunteers} vol${minVolunteers > 1 ? 's' : ''}`
                          : `${minVolunteers}–${Math.max(preferredVolunteers, minVolunteers)} vols`}
                      </span>

                      {requiresSkills && (
                        <span className="mockup-pill pill-amber" title={activeSkillsList.join(', ')}>
                          <Icon name="safety" />
                          {activeSkillsList.length > 0
                            ? `${activeSkillsList.length} skill${activeSkillsList.length > 1 ? 's' : ''} req.`
                            : 'Skills req.'}
                        </span>
                      )}

                      {isHazardous && (
                        <span className="mockup-pill pill-rose">
                          <Icon name="safety" /> Heavy / Risk
                        </span>
                      )}

                      {isEmergencyProhibited && (
                        <span className="mockup-pill pill-slate">Non-Emergency</span>
                      )}
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>

          <footer className="modern-modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : publishOrganizationIds.length ? 'Publish service' : 'Create service'}
            </button>
          </footer>
        </form>
      </div>
    </div>
    {addingCategory && (
      <AddCategoryModal
        onClose={() => setAddingCategory(false)}
        onExpired={onExpired}
        onSuccess={(category) => {
          onCategoryCreated(category);
          setCategoryId(category.id);
          setAddingCategory(false);
        }}
      />
    )}
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENT: ADD CATEGORY MODAL
// ─────────────────────────────────────────────────────────────────────────────
function AddCategoryModal({
  onClose,
  onExpired,
  onSuccess,
}: {
  onClose: () => void;
  onExpired: () => void;
  onSuccess: (category: Category) => void;
}) {
  const [code, setCode] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [nameMl, setNameMl] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim() || !nameEn.trim() || !nameMl.trim()) {
      setError('Category code, English name and Malayalam name are required.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const result = await backend<Category>('/catalogue/categories', 'POST', {
        code: code.trim().toUpperCase().replace(/\s+/g, '_'),
        nameEn: nameEn.trim(),
        nameMl: nameMl.trim(),
        descriptionEn: descriptionEn.trim() || undefined,
      });
      onSuccess(result);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        onExpired();
      } else {
        setError(cause instanceof Error ? cause.message : 'Failed to create category');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modern-modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modern-modal-card" style={{ maxWidth: 540 }} role="dialog" aria-modal="true">
        <header className="modern-modal-header">
          <div className="modern-modal-title-group">
            <div className="modern-modal-badge">
              <Icon name="organizations" />
            </div>
            <div>
              <h2>Add Service Category</h2>
              <p>Group services into clean public catalogue categories</p>
            </div>
          </div>
          <button type="button" className="modern-modal-close" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="stack">
          <div className="modern-modal-body">
            {error && (
              <p role="alert" className="error-message">
                {error}
              </p>
            )}

            <div className="form-field">
              <label className="form-field-label">
                <span>Category Code</span>
                <span className="form-field-optional">SNAKE_CASE</span>
              </label>
              <input
                className="form-input"
                required
                placeholder="e.g. HEALTHCARE"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, '_'))}
              />
            </div>

            <div className="form-field">
              <label className="form-field-label">
                <span>Name (English)</span>
              </label>
              <input
                className="form-input"
                required
                placeholder="e.g. Healthcare & Medical Escort"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-field-label">
                <span>Name (Malayalam)</span>
              </label>
              <input
                className="form-input"
                required
                placeholder="e.g. ആരോഗ്യ പരിചരണം"
                value={nameMl}
                onChange={(e) => setNameMl(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-field-label">
                <span>Description</span>
                <span className="form-field-optional">Optional</span>
              </label>
              <textarea
                className="form-input"
                rows={2}
                placeholder="Brief summary of what this category covers..."
                value={descriptionEn}
                onChange={(e) => setDescriptionEn(e.target.value)}
              />
            </div>
          </div>

          <footer className="modern-modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Creating…' : '+ Create Category'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENT: EDIT SERVICE RULES MODAL (With Image URL or Upload Update)
// ─────────────────────────────────────────────────────────────────────────────
function EditServiceModal({
  service,
  onClose,
  onExpired,
  onSuccess,
}: {
  service: Service;
  onClose: () => void;
  onExpired: () => void;
  onSuccess: () => void;
}) {
  const visual = getServiceVisual(service);
  const [nameEn, setNameEn] = useState(service.nameEn);
  const [nameMl, setNameMl] = useState(service.nameMl);
  const [descriptionEn, setDescriptionEn] = useState(visual.cleanDesc);
  const [imageUrl, setImageUrl] = useState(visual.url || '');
  const [minVolunteers, setMinVolunteers] = useState(service.defaultMinVolunteers);
  const [preferredVolunteers, setPreferredVolunteers] = useState(service.defaultPreferredVolunteers);
  const [requiresSkills, setRequiresSkills] = useState(service.requiresSkills);
  const [skillCodesInput, setSkillCodesInput] = useState(
    (service.requiredSkillCodes ?? []).join(', '),
  );
  const [isHazardous, setIsHazardous] = useState(Boolean(service.isHazardousPhysical));

  const [uploadMode, setUploadMode] = useState<'upload' | 'library' | 'url'>('upload');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function toggleSkillTag(tag: string) {
    const currentTags = skillCodesInput
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    if (currentTags.includes(tag)) {
      setSkillCodesInput(currentTags.filter((t) => t !== tag).join(', '));
    } else {
      setSkillCodesInput([...currentTags, tag].join(', '));
    }
  }

  const activeSkillsList = skillCodesInput
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, WebP).');
      return;
    }

    try {
      setIsProcessingFile(true);
      setError('');
      const dataUri = await resizeImageToDataUri(file, 400, 0.75);
      setImageUrl(dataUri);
      setUploadedFile(file);
      setUploadedFileName(file.name);
    } catch {
      setError('Could not process image file.');
    } finally {
      setIsProcessingFile(false);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please drop a valid image file.');
      return;
    }

    setIsProcessingFile(true);
    resizeImageToDataUri(file, 400, 0.75)
      .then((dataUri) => {
        setImageUrl(dataUri);
        setUploadedFile(file);
        setUploadedFileName(file.name);
        setError('');
      })
      .catch(() => {
        setError('Failed to process dropped image.');
      })
      .finally(() => {
        setIsProcessingFile(false);
      });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      let finalDescriptionEn = descriptionEn.trim();
      if (!uploadedFile && imageUrl.trim() && !imageUrl.trim().startsWith('data:')) {
        finalDescriptionEn = `[img:${imageUrl.trim()}] ${finalDescriptionEn}`.trim();
      }

      const payload = {
        nameEn: nameEn.trim(),
        nameMl: nameMl.trim(),
        descriptionEn: finalDescriptionEn || undefined,
        defaultMinVolunteers: Number(minVolunteers),
        defaultPreferredVolunteers: Math.max(Number(preferredVolunteers), Number(minVolunteers)),
        isHazardousPhysical: isHazardous,
        requiresSkills: requiresSkills,
        requiredSkillCodes: requiresSkills
          ? skillCodes(skillCodesInput, true)
          : [],
      };

      await backend(`/catalogue/global/${service.id}`, 'PATCH', payload);
      if (uploadedFile) {
        const form = new FormData();
        form.append('file', uploadedFile);
        await backendFormData(`/catalogue/global/${service.id}/photo`, form, 'PUT');
      }
      onSuccess();
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        onExpired();
      } else {
        setError(cause instanceof Error ? cause.message : 'Failed to update service rules');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modern-modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modern-modal-card modal-service-optimized" role="dialog" aria-modal="true">
        <header className="modern-modal-header">
          <div className="modern-modal-title-group">
            <div className="modern-modal-badge">
              <Icon name="catalogue" />
            </div>
            <div>
              <h2>Edit Rules: {service.nameEn}</h2>
              <p>Configure canonical rules, volunteer staffing, photo and skill requirements</p>
            </div>
          </div>
          <button type="button" className="modern-modal-close" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="service-modal-form">
          <div className="service-modal-split">
            {/* LEFT COLUMN: FORM FIELDS */}
            <div className="service-modal-fields">
              {error && (
                <p role="alert" className="error-message">
                  {error}
                </p>
              )}

              {/* CARD 1: SERVICE IDENTITY */}
              <div className="modal-section-card">
                <div className="modal-section-card-title">
                  <div className="modal-section-title-left">
                    <span className="modal-section-badge">1</span>
                    <span className="modal-section-title-text">Service Identity</span>
                  </div>
                  <span className="modal-section-hint">Code: {service.code}</span>
                </div>

                <div className="form-grid-2">
                  <div className="form-field">
                    <label className="form-field-label">Name (English)</label>
                    <input
                      className="form-input"
                      required
                      value={nameEn}
                      onChange={(e) => setNameEn(e.target.value)}
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-field-label">Name (Malayalam)</label>
                    <input
                      className="form-input"
                      required
                      value={nameMl}
                      onChange={(e) => setNameMl(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-field-label">
                    <span>Description (English)</span>
                    <span className="form-field-optional">Optional</span>
                  </label>
                  <textarea
                    className="form-input"
                    rows={2}
                    placeholder="Brief summary of activities, expectations, and scope..."
                    value={descriptionEn}
                    onChange={(e) => setDescriptionEn(e.target.value)}
                  />
                </div>
              </div>

              {/* CARD 2: SERVICE PHOTO */}
              <div className="modal-section-card">
                <div className="modal-section-card-title">
                  <div className="modal-section-title-left">
                    <span className="modal-section-badge">2</span>
                    <span className="modal-section-title-text">Service Photo</span>
                  </div>
                  <div className="modal-upload-tabs" style={{ margin: 0 }}>
                    <button
                      type="button"
                      className={`modal-tab-btn ${uploadMode === 'upload' ? 'is-active' : ''}`}
                      onClick={() => setUploadMode('upload')}
                    >
                      Upload File
                    </button>
                    <button
                      type="button"
                      className={`modal-tab-btn ${uploadMode === 'library' ? 'is-active' : ''}`}
                      onClick={() => setUploadMode('library')}
                    >
                      Photo Library
                    </button>
                    <button
                      type="button"
                      className={`modal-tab-btn ${uploadMode === 'url' ? 'is-active' : ''}`}
                      onClick={() => setUploadMode('url')}
                    >
                      Image URL
                    </button>
                  </div>
                </div>

                {uploadMode === 'upload' && (
                  <div>
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleFileChange}
                    />
                    <div
                      className="file-upload-dropzone"
                      onClick={() => fileInputRef.current?.click()}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={handleDrop}
                    >
                      <Icon name="requests" />
                      <div>
                        <span className="dropzone-text">
                          {isProcessingFile
                            ? 'Compressing image…'
                            : uploadedFileName
                              ? `Selected: ${uploadedFileName}`
                              : 'Click to browse or drop an image file to update'}
                        </span>
                        <span className="dropzone-sub">
                          Supports JPG, PNG, WebP (auto-optimized)
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {uploadMode === 'library' && (
                  <div className="photo-preset-grid-4">
                    {CURATED_SERVICE_PHOTOS.map((preset) => (
                      <button
                        type="button"
                        key={preset.name}
                        className={`photo-preset-card ${imageUrl === preset.url ? 'is-active' : ''}`}
                        onClick={() => setImageUrl(preset.url)}
                        title={preset.name}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={preset.url} alt={preset.name} />
                        <span className="photo-preset-name">{preset.name}</span>
                        {imageUrl === preset.url && (
                          <span className="preset-check-badge">
                            <Icon name="check" />
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {uploadMode === 'url' && (
                  <div className="form-field">
                    <input
                      type="url"
                      className="modal-img-url-input"
                      placeholder="Paste image link (https://...)"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                    />
                  </div>
                )}
              </div>

              {/* CARD 3: STAFFING */}
              <div className="modal-section-card">
                <div className="modal-section-card-title">
                  <div className="modal-section-title-left">
                    <span className="modal-section-badge">3</span>
                    <span className="modal-section-title-text">Volunteer Staffing</span>
                  </div>
                  <span className="modal-section-hint">Standard headcount required</span>
                </div>

                <div className="form-grid-2">
                  <div className="form-field">
                    <label className="form-field-label">Min Volunteers</label>
                    <input
                      type="number"
                      min="1"
                      className="form-input"
                      value={minVolunteers}
                      onChange={(e) => setMinVolunteers(Number(e.target.value) || 1)}
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-field-label">Preferred Volunteers</label>
                    <input
                      type="number"
                      min="1"
                      className="form-input"
                      value={preferredVolunteers}
                      onChange={(e) => setPreferredVolunteers(Number(e.target.value) || 1)}
                    />
                  </div>
                </div>
              </div>

              {/* CARD 4: SAFETY & REQUIREMENTS */}
              <div className="modal-section-card">
                <div className="modal-section-card-title">
                  <div className="modal-section-title-left">
                    <span className="modal-section-badge">4</span>
                    <span className="modal-section-title-text">Safety & Requirements</span>
                  </div>
                  <span className="modal-section-hint">Verification policies</span>
                </div>

                <div className="stack" style={{ gap: 10 }}>
                  <label className="modern-toggle-box">
                    <div>
                      <strong>Verified Skills Required</strong>
                      <small>Only approved volunteers with matching verified skills can accept requests</small>
                    </div>
                    <input
                      type="checkbox"
                      checked={requiresSkills}
                      onChange={(e) => setRequiresSkills(e.target.checked)}
                    />
                  </label>

                  {requiresSkills && (
                    <div style={{ background: 'var(--admin-subtle, #f8fafc)', padding: 12, borderRadius: 10, border: '1px solid var(--admin-line, #e2e8f0)' }}>
                      <div className="form-field">
                        <label className="form-field-label">
                          <span>Required Skill Codes</span>
                          <span className="form-field-optional">Click presets or type codes</span>
                        </label>
                        <input
                          className="form-input font-mono"
                          placeholder="e.g. FIRST_AID, ELDER_CARE"
                          value={skillCodesInput}
                          onChange={(e) => setSkillCodesInput(e.target.value)}
                        />
                      </div>

                      <div className="skill-tag-picker">
                        {POPULAR_SKILL_TAGS.map((tag) => {
                          const isSelected = activeSkillsList.includes(tag);
                          return (
                            <button
                              type="button"
                              key={tag}
                              className={`skill-tag-chip ${isSelected ? 'is-selected' : ''}`}
                              onClick={() => toggleSkillTag(tag)}
                            >
                              {isSelected ? '✓ ' : '+ '}
                              {tag}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <label className="modern-toggle-box">
                    <div>
                      <strong>Heavy or Risky Physical Work</strong>
                      <small>If team falls below minimum safe headcount, automated dispatch halts</small>
                    </div>
                    <input
                      type="checkbox"
                      checked={isHazardous}
                      onChange={(e) => setIsHazardous(e.target.checked)}
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: STICKY LIVE PREVIEW */}
            <div className="service-modal-preview-col">
              <div className="live-preview-box">
                <div className="live-preview-header">
                  <span>Live Preview</span>
                  <span className="live-preview-indicator">Updated</span>
                </div>

                <div className="service-card-mockup">
                  <div className="mockup-img-wrap">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageUrl}
                      alt={nameEn}
                      className="mockup-img"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=360&auto=format&fit=crop&q=80';
                      }}
                    />
                    <div className="mockup-cat-badge">{service.category?.nameEn || 'General'}</div>
                  </div>

                  <div className="mockup-body">
                    <span className="mockup-code">{service.code}</span>
                    <h4 className="mockup-title">{nameEn}</h4>
                    <p className="mockup-title-ml">{nameMl}</p>
                    <p className="mockup-desc">
                      {descriptionEn || 'No description provided.'}
                    </p>

                    <div className="mockup-pills">
                      <span className="mockup-pill pill-blue">
                        <Icon name="memberships" />
                        {minVolunteers === preferredVolunteers
                          ? `${minVolunteers} vol${minVolunteers > 1 ? 's' : ''}`
                          : `${minVolunteers}–${Math.max(preferredVolunteers, minVolunteers)} vols`}
                      </span>

                      {requiresSkills && (
                        <span className="mockup-pill pill-amber" title={activeSkillsList.join(', ')}>
                          <Icon name="safety" />
                          {activeSkillsList.length > 0
                            ? `${activeSkillsList.length} skill${activeSkillsList.length > 1 ? 's' : ''} req.`
                            : 'Skills req.'}
                        </span>
                      )}

                      {isHazardous && (
                        <span className="mockup-pill pill-rose">
                          <Icon name="safety" /> Heavy / Risk
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="preview-info-box">
                  <strong>Changes apply globally:</strong> Edits to canonical rules immediately update the service guidelines for all organizations offering this service.
                </div>
              </div>
            </div>
          </div>

          <footer className="modern-modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving Changes…' : 'Save Changes'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
