import { Platform } from 'react-native';

export function formatFileSize(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || Number.isNaN(bytes) || bytes < 0) {
    return 'Unknown size';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatAnalysisDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return 'Unknown date';
  }
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatAnalysisDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return 'Unknown date';
  }
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatCategoryLabel(category: string): string {
  switch (category) {
    case 'technical':
      return 'Technical';
    case 'experience':
      return 'Experience';
    case 'education':
      return 'Education';
    case 'soft_skill':
      return 'Soft Skill';
    case 'eligibility':
      return 'Eligibility';
    default:
      return category;
  }
}

export function formatSectionLabel(section: string): string {
  if (!section) return '';
  return section.charAt(0).toUpperCase() + section.slice(1).replace(/_/g, ' ');
}

export function maskApiKey(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return 'Not configured';
  if (trimmed.length <= 8) return '••••••••';
  return `${trimmed.slice(0, 4)}••••••••${trimmed.slice(-4)}`;
}

export function isLocalhostUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    Platform.OS !== 'web' &&
    (lower.includes('localhost') || lower.includes('127.0.0.1'))
  );
}

export function isHttpsLanUrl(url: string): boolean {
  const lower = url.trim().toLowerCase();
  return (
    lower.startsWith('https://') &&
    /(?:^https:\/\/(?:192\.168\.|10\.|172\.(?:1[6-9]|2\d|3[01])\.|localhost|127\.0\.0\.1))/.test(
      lower
    )
  );
}
