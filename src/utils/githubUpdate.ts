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
  warningMsg?: string;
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
  draft?: boolean;
  assets?: { name?: string; browser_download_url?: string }[];
}

const REQUEST_TIMEOUT_MS = 6000;

function normalizeTag(rawTag: string): string {
  const trimmed = rawTag.trim();
  if (!trimmed) return `v${APP_VERSION}`;
  return trimmed[0] === 'v' || trimmed[0] === 'V' ? trimmed : `v${trimmed}`;
}

function parseVersionPart(s: string | undefined): number {
  if (!s) return 0;
  const match = s.match(/^\d+/);
  if (!match) return 0;
  const n = parseInt(match[0], 10);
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

interface FetchResult<T> {
  status: number;
  data: T | null;
}

async function fetchJsonWithStatus<T>(
  url: string,
  headers?: Record<string, string>
): Promise<FetchResult<T>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const resp = await fetch(url, {
      cache: 'no-store',
      headers,
      signal: controller.signal,
    });
    if (!resp.ok) return { status: resp.status, data: null };
    return { status: resp.status, data: (await resp.json()) as T };
  } catch {
    return { status: 0, data: null };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchTextWithStatus(url: string): Promise<FetchResult<string>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const resp = await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!resp.ok) return { status: resp.status, data: null };
    return { status: resp.status, data: await resp.text() };
  } catch {
    return { status: 0, data: null };
  } finally {
    clearTimeout(timer);
  }
}

function pickHigherRelease(
  current: GithubReleaseInfo | null,
  candidate: GithubReleaseInfo | null
): GithubReleaseInfo | null {
  if (!candidate) return current;
  if (!current) return candidate;
  const cmp = compareSemver(candidate.tag, current.tag);
  if (cmp > 0) return candidate;
  if (cmp === 0 && !current.exeDownloadUrl && candidate.exeDownloadUrl) {
    return candidate;
  }
  return current;
}

async function tryRawRepoManifests(
  repo: string
): Promise<{ info: GithubReleaseInfo | null; anyNetwork: boolean }> {
  const ts = Date.now();
  const branches = ['HEAD', 'main', 'master'] as const;
  const jsonPaths = ['public/version.json', 'version.json'] as const;
  let anyNetwork = false;
  let best: GithubReleaseInfo | null = null;

  const jsonTasks = branches.flatMap((branch) =>
    jsonPaths.map(async (path) => {
      const url = `https://raw.githubusercontent.com/${encodeURI(repo)}/${branch}/${path}?t=${ts}`;
      const res = await fetchJsonWithStatus<RawVersionManifest>(url);
      if (res.status > 0) anyNetwork = true;
      if (!res.data) return null;
      const rawVer = res.data.tag || res.data.version;
      if (!rawVer) return null;
      const tag = normalizeTag(rawVer);
      const exeUrl =
        res.data.exeUrl ||
        `https://raw.githubusercontent.com/${encodeURI(repo)}/${branch}/public/FolderCreator.exe?t=${ts}`;
      return {
        tag,
        name: res.data.name || tag,
        url: `https://github.com/${repo}/releases`,
        exeDownloadUrl: exeUrl,
        publishedAt: res.data.publishedAt || '',
        notes: res.data.notes || 'Перевірено через маніфест репозиторію GitHub.',
        isNewer: compareSemver(tag, APP_VERSION) > 0,
        source: 'github' as const,
      } satisfies GithubReleaseInfo;
    })
  );

  const metaTasks = branches.map(async (branch) => {
    const url = `https://raw.githubusercontent.com/${encodeURI(repo)}/${branch}/src/config/appMeta.ts?t=${ts}`;
    const res = await fetchTextWithStatus(url);
    if (res.status > 0) anyNetwork = true;
    if (!res.data) return null;
    const verMatch = res.data.match(/APP_VERSION\s*=\s*['"]([^'"]+)['"]/);
    if (!verMatch?.[1]) return null;
    const updMatch = res.data.match(/APP_LAST_UPDATED\s*=\s*['"]([^'"]+)['"]/);
    const tag = normalizeTag(verMatch[1]);
    return {
      tag,
      name: `FolderCreator ${tag}`,
      url: `https://github.com/${repo}`,
      exeDownloadUrl: `https://raw.githubusercontent.com/${encodeURI(repo)}/${branch}/public/FolderCreator.exe`,
      publishedAt: updMatch?.[1] || '',
      notes: 'Перевірено за кодом репозиторію GitHub.',
      isNewer: compareSemver(tag, APP_VERSION) > 0,
      source: 'github' as const,
    } satisfies GithubReleaseInfo;
  });

  const hits = await Promise.all([...jsonTasks, ...metaTasks]);
  for (const hit of hits) {
    best = pickHigherRelease(best, hit);
  }

  return { info: best, anyNetwork };
}

function releasePayloadToInfo(
  repo: string,
  data: GithubReleaseApiPayload,
  defaultNotes: string
): GithubReleaseInfo {
  const rawTag = (data.tag_name || data.name || APP_VERSION).trim();
  const tag = normalizeTag(rawTag);
  return {
    tag,
    name: data.name || tag,
    url: data.html_url || `https://github.com/${repo}/releases`,
    exeDownloadUrl:
      findExeAssetUrl(data.assets) ||
      `https://github.com/${repo}/releases/download/${encodeURIComponent(rawTag)}/FolderCreator.exe`,
    publishedAt: data.published_at
      ? new Date(data.published_at).toLocaleString('uk-UA')
      : '',
    notes: data.body || defaultNotes,
    isNewer: compareSemver(tag, APP_VERSION) > 0,
    source: 'github',
  };
}

async function tryGithubEndpoints(repo: string): Promise<{
  info: GithubReleaseInfo | null;
  rateLimited: boolean;
  anyNetwork: boolean;
}> {
  const headers = { Accept: 'application/vnd.github+json' };
  const encodedRepo = encodeURI(repo);

  // Run raw manifest checks and GitHub API checks together so newer Releases never get shadowed by stale version.json
  const [rawRes, latestRes, releasesRes, tagsRes] = await Promise.all([
    tryRawRepoManifests(repo),
    fetchJsonWithStatus<GithubReleaseApiPayload>(
      `https://api.github.com/repos/${encodedRepo}/releases/latest`,
      headers
    ),
    fetchJsonWithStatus<GithubReleaseApiPayload[]>(
      `https://api.github.com/repos/${encodedRepo}/releases?per_page=5`,
      headers
    ),
    fetchJsonWithStatus<{ name: string }[]>(
      `https://api.github.com/repos/${encodedRepo}/tags?per_page=5`,
      headers
    ),
  ]);

  let best: GithubReleaseInfo | null = rawRes.info;
  let rateLimited = false;
  let anyNetwork = rawRes.anyNetwork;

  for (const r of [latestRes, releasesRes, tagsRes]) {
    if (r.status > 0) anyNetwork = true;
    if (r.status === 403 || r.status === 429) rateLimited = true;
  }

  if (latestRes.data?.tag_name && !latestRes.data.draft) {
    best = pickHigherRelease(
      best,
      releasePayloadToInfo(repo, latestRes.data, 'Опис релізу відсутній.')
    );
  }

  if (releasesRes.data?.length) {
    for (const rel of releasesRes.data) {
      if (rel.draft) continue;
      if (rel.tag_name || rel.name) {
        best = pickHigherRelease(
          best,
          releasePayloadToInfo(repo, rel, 'Знайдено реліз у репозиторії GitHub.')
        );
      }
    }
  }

  if (tagsRes.data?.length) {
    for (const t of tagsRes.data) {
      if (!t.name) continue;
      const tag = normalizeTag(t.name);
      best = pickHigherRelease(best, {
        tag,
        name: `Тег ${tag}`,
        url: `https://github.com/${repo}/releases/tag/${encodeURIComponent(t.name)}`,
        exeDownloadUrl: `https://github.com/${repo}/releases/download/${encodeURIComponent(t.name)}/FolderCreator.exe`,
        publishedAt: '',
        notes: 'Знайдено тег версії у репозиторії GitHub.',
        isNewer: compareSemver(tag, APP_VERSION) > 0,
        source: 'github',
      });
    }
  }

  return { info: best, rateLimited, anyNetwork };
}

export async function checkOfficialGithubRelease(): Promise<UpdateCheckResult> {
  let bestGithub: GithubReleaseInfo | null = null;
  let anyRateLimited = false;
  let anyNetwork = false;

  const repoResults = await Promise.all(
    OFFICIAL_GITHUB_REPOS.map((repo) => tryGithubEndpoints(repo))
  );

  for (const res of repoResults) {
    if (res.anyNetwork) anyNetwork = true;
    if (res.rateLimited) anyRateLimited = true;
    bestGithub = pickHigherRelease(bestGithub, res.info);
  }

  if (bestGithub) {
    return { ok: true, releaseInfo: bestGithub };
  }

  // Fallback to live hosted release manifest (/version.json)
  const localRes = await fetchJsonWithStatus<RawVersionManifest>(
    `/version.json?t=${Date.now()}`
  );
  if (localRes.data) {
    const tag = normalizeTag(localRes.data.tag || localRes.data.version || APP_VERSION);
    const repoList = OFFICIAL_GITHUB_REPOS.join(', ');
    const warningMsg = anyRateLimited
      ? 'GitHub API тимчасово обмежив запити (403) або репозиторій не знайдено. Перевірено локальний канал збірки.'
      : anyNetwork
        ? `Публічний репозиторій GitHub не знайдено або він приватний (${repoList}). Перевірено локальний канал збірки.`
        : 'Не вдалося звернутися до GitHub. Перевірено локальний канал збірки.';

    return {
      ok: true,
      releaseInfo: {
        tag,
        name: localRes.data.name || `FolderCreator Portable ${tag}`,
        url: localRes.data.url || '/FolderCreator.exe',
        exeDownloadUrl: localRes.data.exeUrl || localRes.data.url || '/FolderCreator.exe',
        publishedAt: localRes.data.publishedAt || APP_LAST_UPDATED,
        notes:
          localRes.data.notes ||
          'Перевірено через офіційний канал збірки FolderCreator.',
        isNewer: compareSemver(tag, APP_VERSION) > 0,
        source: 'manifest',
        canDownloadPortableZip: true,
        warningMsg,
      },
    };
  }

  return {
    ok: false,
    errorMsg: 'Не вдалося перевірити оновлення. Перевірте підключення до мережі.',
  };
}
