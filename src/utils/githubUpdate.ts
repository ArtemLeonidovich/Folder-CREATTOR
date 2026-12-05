import {
  APP_LAST_UPDATED,
  APP_VERSION,
  OFFICIAL_GITHUB_REPOS,
} from '../config/appMeta';

export interface GithubReleaseInfo {
  tag: string;
  name: string;
  url: string;
  exeDownloadUrl?: string;
  publishedAt: string;
  notes: string;
  isNewer: boolean;
  source: 'github' | 'manifest';
  canDownloadPortableZip?: boolean;
}

export interface UpdateCheckResult {
  ok: boolean;
  releaseInfo?: GithubReleaseInfo;
  errorMsg?: string;
}

interface RawVersionManifest {
  version?: string;
  tag?: string;
  name?: string;
  publishedAt?: string;
  notes?: string;
  exeUrl?: string;
  url?: string;
}

interface GithubReleaseApiPayload {
  tag_name?: string;
  name?: string;
  html_url?: string;
  published_at?: string;
  body?: string;
  assets?: { name?: string; browser_download_url?: string }[];
}

const REQUEST_TIMEOUT_MS = 5000;

function normalizeTag(rawTag: string): string {
  const trimmed = rawTag.trim();
  if (!trimmed) return `v${APP_VERSION}`;
  return trimmed[0] === 'v' || trimmed[0] === 'V' ? trimmed : `v${trimmed}`;
}

function parseVersionPart(s: string | undefined): number {
  if (!s) return 0;
  const n = parseInt(s, 10);
  return Number.isFinite(n) ? n : 0;
}

export function compareSemver(remote: string, local: string): number {
  const norm = (v: string) => {
    const start = v[0] === 'v' || v[0] === 'V' ? 1 : 0;
    const dash = v.indexOf('-', start);
    return (dash >= 0 ? v.slice(start, dash) : v.slice(start)).split('.');
  };
  const a = norm(remote);
  const b = norm(local);
  const len = Math.max(a.length, b.length, 3);
  for (let i = 0; i < len; i++) {
    const av = parseVersionPart(a[i]);
    const bv = parseVersionPart(b[i]);
    if (av !== bv) return av > bv ? 1 : -1;
  }
  return 0;
}

function findExeAssetUrl(
  assets?: { name?: string; browser_download_url?: string }[]
): string | undefined {
  if (!assets?.length) return undefined;
  const match = assets.find((a) =>
    (a.name || a.browser_download_url || '').toLowerCase().endsWith('.exe')
  );
  return match?.browser_download_url;
}

async function fetchJsonWithTimeout<T>(
  url: string,
  headers?: Record<string, string>
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const resp = await fetch(url, {
      cache: 'no-store',
      headers,
      signal: controller.signal,
    });
    if (!resp.ok) return null;
    return (await resp.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function tryRawRepoManifests(repo: string): Promise<GithubReleaseInfo | null> {
  const ts = Date.now();
  const candidates = [
    { branch: 'main', path: 'public/version.json' },
    { branch: 'main', path: 'version.json' },
    { branch: 'master', path: 'public/version.json' },
    { branch: 'master', path: 'version.json' },
  ];

  const results = await Promise.all(
    candidates.map(async ({ branch, path }) => {
      const url = `https://raw.githubusercontent.com/${encodeURI(repo)}/${branch}/${path}?t=${ts}`;
      const data = await fetchJsonWithTimeout<RawVersionManifest>(url);
      return data ? { branch, data } : null;
    })
  );

  let best: GithubReleaseInfo | null = null;
  for (const hit of results) {
    if (!hit) continue;
    const { branch, data } = hit;
    const rawVer = data.tag || data.version;
    if (!rawVer) continue;
    const tag = normalizeTag(rawVer);
    const exeUrl =
      data.exeUrl ||
      `https://raw.githubusercontent.com/${encodeURI(repo)}/${branch}/public/FolderCreator.exe`;

    const info: GithubReleaseInfo = {
      tag,
      name: data.name || tag,
      url: `https://github.com/${repo}/releases`,
      exeDownloadUrl: exeUrl,
      publishedAt: data.publishedAt || '',
      notes: data.notes || 'Перевірено через маніфест репозиторію GitHub.',
      isNewer: compareSemver(tag, APP_VERSION) > 0,
      source: 'github',
    };

    if (!best || compareSemver(info.tag, best.tag) > 0) {
      best = info;
    }
  }

  return best;
}

function releasePayloadToInfo(
  repo: string,
  data: GithubReleaseApiPayload,
  defaultNotes: string
): GithubReleaseInfo {
  const tag = normalizeTag(data.tag_name || data.name || APP_VERSION);
  return {
    tag,
    name: data.name || tag,
    url: data.html_url || `https://github.com/${repo}/releases`,
    exeDownloadUrl:
      findExeAssetUrl(data.assets) ||
      `https://github.com/${repo}/releases/download/${encodeURIComponent(tag)}/FolderCreator.exe`,
    publishedAt: data.published_at
      ? new Date(data.published_at).toLocaleString('uk-UA')
      : '',
    notes: data.body || defaultNotes,
    isNewer: compareSemver(tag, APP_VERSION) > 0,
    source: 'github',
  };
}

async function tryGithubEndpoints(repo: string): Promise<GithubReleaseInfo | null> {
  // 1. Raw version.json across main/master branches in parallel (zero API 403 rate limit)
  const rawMatch = await tryRawRepoManifests(repo);
  if (rawMatch) return rawMatch;

  const headers = { Accept: 'application/vnd.github+json' };
  const encodedRepo = encodeURI(repo);

  // 2. Official /releases/latest
  const latest = await fetchJsonWithTimeout<GithubReleaseApiPayload>(
    `https://api.github.com/repos/${encodedRepo}/releases/latest`,
    headers
  );
  if (latest?.tag_name) {
    return releasePayloadToInfo(repo, latest, 'Опис релізу відсутній.');
  }

  // 3. All releases (includes pre-releases)
  const releases = await fetchJsonWithTimeout<GithubReleaseApiPayload[]>(
    `https://api.github.com/repos/${encodedRepo}/releases?per_page=1`,
    headers
  );
  if (releases && releases.length > 0 && (releases[0].tag_name || releases[0].name)) {
    return releasePayloadToInfo(repo, releases[0], 'Знайдено реліз у репозиторії GitHub.');
  }

  // 4. Tags fallback
  const tags = await fetchJsonWithTimeout<{ name: string }[]>(
    `https://api.github.com/repos/${encodedRepo}/tags?per_page=1`,
    headers
  );
  if (tags && tags.length > 0 && tags[0].name) {
    const tag = normalizeTag(tags[0].name);
    return {
      tag,
      name: `Тег ${tag}`,
      url: `https://github.com/${repo}/releases/tag/${encodeURIComponent(tags[0].name)}`,
      exeDownloadUrl: `https://github.com/${repo}/releases/download/${encodeURIComponent(tags[0].name)}/FolderCreator.exe`,
      publishedAt: '',
      notes: 'Знайдено тег версії у репозиторії GitHub.',
      isNewer: compareSemver(tag, APP_VERSION) > 0,
      source: 'github',
    };
  }

  return null;
}

export async function checkOfficialGithubRelease(): Promise<UpdateCheckResult> {
  for (const repo of OFFICIAL_GITHUB_REPOS) {
    const ghResult = await tryGithubEndpoints(repo);
    if (ghResult) {
      return { ok: true, releaseInfo: ghResult };
    }
  }

  // Fallback to live hosted release manifest (/version.json)
  const data = await fetchJsonWithTimeout<RawVersionManifest>(
    `/version.json?t=${Date.now()}`
  );
  if (data) {
    const tag = normalizeTag(data.tag || data.version || APP_VERSION);
    return {
      ok: true,
      releaseInfo: {
        tag,
        name: data.name || `FolderCreator Portable ${tag}`,
        url: data.url || '/FolderCreator.exe',
        exeDownloadUrl: data.exeUrl || data.url || '/FolderCreator.exe',
        publishedAt: data.publishedAt || APP_LAST_UPDATED,
        notes:
          data.notes ||
          'Перевірено через офіційний канал збірки FolderCreator.',
        isNewer: compareSemver(tag, APP_VERSION) > 0,
        source: 'manifest',
        canDownloadPortableZip: true,
      },
    };
  }

  return {
    ok: false,
    errorMsg: 'Не вдалося перевірити оновлення. Перевірте підключення до мережі.',
  };
}
