import {
  APP_LAST_UPDATED,
  APP_RELEASE_CHANNEL,
  APP_VERSION,
  OFFICIAL_GITHUB_REPOS,
} from '../config/appMeta';

export type UpdateChannel = 'beta' | 'stable';

export interface GithubReleaseInfo {
  tag: string;
  name: string;
  url: string;
  exeDownloadUrl?: string;
  publishedAt: string;
  notes: string;
  isNewer: boolean;
  isBeta?: boolean;
  channel: UpdateChannel;
  isChannelSwitch?: boolean;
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
  channel?: string;
  stable?: boolean;
  prerelease?: boolean;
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
  prerelease?: boolean;
  assets?: { name?: string; browser_download_url?: string }[];
}

const REQUEST_TIMEOUT_MS = 6000;

function normalizeTag(rawTag: string): string {
  const trimmed = rawTag.trim();
  if (!trimmed) return `v${APP_VERSION}`;
  return trimmed[0] === 'v' || trimmed[0] === 'V' ? trimmed : `v${trimmed}`;
}

function isBetaTagOrChannel(tagOrVer: string, channel?: string, prerelease?: boolean): boolean {
  if (prerelease) return true;
  if (channel && channel.toLowerCase() === 'beta') return true;
  return /-(alpha|beta|rc|pre)/i.test(tagOrVer);
}

function parseVersionPart(s: string | undefined): number {
  if (!s) return 0;
  const match = s.match(/^\d+/);
  if (!match) return 0;
  const n = parseInt(match[0], 10);
  return Number.isFinite(n) ? n : 0;
}

function splitSemverParts(v: string): { nums: number[]; pre: string[] } {
  const trimmed = v.trim();
  const start = trimmed[0] === 'v' || trimmed[0] === 'V' ? 1 : 0;
  const dash = trimmed.indexOf('-', start);
  const core = dash >= 0 ? trimmed.slice(start, dash) : trimmed.slice(start);
  const preStr = dash >= 0 ? trimmed.slice(dash + 1) : '';
  const nums = core.split('.').map((p) => parseVersionPart(p));
  while (nums.length < 3) nums.push(0);
  const pre = preStr ? preStr.split('.').filter(Boolean) : [];
  return { nums, pre };
}

export function compareSemver(remote: string, local: string): number {
  const a = splitSemverParts(remote);
  const b = splitSemverParts(local);
  const len = Math.max(a.nums.length, b.nums.length, 3);
  for (let i = 0; i < len; i++) {
    const av = a.nums[i] ?? 0;
    const bv = b.nums[i] ?? 0;
    if (av !== bv) return av > bv ? 1 : -1;
  }

  if (a.pre.length === 0 && b.pre.length === 0) return 0;
  if (a.pre.length === 0 && b.pre.length > 0) return 1; // stable > prerelease
  if (a.pre.length > 0 && b.pre.length === 0) return -1;

  const pLen = Math.max(a.pre.length, b.pre.length);
  for (let i = 0; i < pLen; i++) {
    const ap = a.pre[i];
    const bp = b.pre[i];
    if (ap === undefined) return -1;
    if (bp === undefined) return 1;
    const an = /^\d+$/.test(ap) ? parseInt(ap, 10) : NaN;
    const bn = /^\d+$/.test(bp) ? parseInt(bp, 10) : NaN;
    if (!Number.isNaN(an) && !Number.isNaN(bn)) {
      if (an !== bn) return an > bn ? 1 : -1;
    } else if (!Number.isNaN(an) && Number.isNaN(bn)) {
      return -1;
    } else if (Number.isNaN(an) && !Number.isNaN(bn)) {
      return 1;
    } else if (ap !== bp) {
      return ap > bp ? 1 : -1;
    }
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

function computeIsChannelSwitch(
  isBetaRemote: boolean,
  useBetaChannel: boolean
): boolean {
  const isRunningBeta = (APP_RELEASE_CHANNEL as string) === 'beta';
  if (isRunningBeta && !useBetaChannel && !isBetaRemote) return true;
  if (!isRunningBeta && useBetaChannel && isBetaRemote) return true;
  return false;
}

function finalizeReleaseInfo(
  info: GithubReleaseInfo,
  useBetaChannel: boolean
): GithubReleaseInfo {
  const isBeta = Boolean(info.isBeta);
  return {
    ...info,
    isBeta,
    channel: isBeta ? 'beta' : 'stable',
    isNewer: compareSemver(info.tag, APP_VERSION) > 0,
    isChannelSwitch: computeIsChannelSwitch(isBeta, useBetaChannel),
  };
}

async function tryRawRepoManifests(
  repo: string,
  useBetaChannel: boolean
): Promise<{ info: GithubReleaseInfo | null; anyNetwork: boolean }> {
  const ts = Date.now();
  const branches = useBetaChannel
    ? (['beta', 'HEAD', 'main', 'master'] as const)
    : (['HEAD', 'main', 'master', 'stable/v1.0.17'] as const);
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
      const isBeta =
        branch === 'beta' ||
        isBetaTagOrChannel(tag, res.data.channel, res.data.prerelease);
      if (!useBetaChannel && isBeta) return null;
      const exeUrl =
        res.data.exeUrl ||
        `https://raw.githubusercontent.com/${encodeURI(repo)}/${branch}/public/FolderCreator.exe?t=${ts}`;
      return finalizeReleaseInfo(
        {
          tag,
          name: res.data.name || tag,
          url: `https://github.com/${repo}/releases`,
          exeDownloadUrl: exeUrl,
          publishedAt: res.data.publishedAt || '',
          notes: res.data.notes || 'Перевірено через маніфест репозиторію GitHub.',
          isNewer: false,
          isBeta,
          channel: isBeta ? 'beta' : 'stable',
          source: 'github',
        },
        useBetaChannel
      );
    })
  );

  const metaTasks = branches.map(async (branch) => {
    const url = `https://raw.githubusercontent.com/${encodeURI(repo)}/${branch}/src/config/appMeta.ts?t=${ts}`;
    const res = await fetchTextWithStatus(url);
    if (res.status > 0) anyNetwork = true;
    if (!res.data) return null;
    const verMatch = res.data.match(/APP_VERSION\s*=\s*['"]([^'"]+)['"]/);
    if (!verMatch?.[1]) return null;
    const chanMatch = res.data.match(/APP_RELEASE_CHANNEL\s*=\s*['"]([^'"]+)['"]/);
    const updMatch = res.data.match(/APP_LAST_UPDATED\s*=\s*['"]([^'"]+)['"]/);
    const tag = normalizeTag(verMatch[1]);
    const isBeta =
      branch === 'beta' || isBetaTagOrChannel(tag, chanMatch?.[1], false);
    if (!useBetaChannel && isBeta) return null;
    return finalizeReleaseInfo(
      {
        tag,
        name: `FolderCreator ${tag}`,
        url: `https://github.com/${repo}`,
        exeDownloadUrl: `https://raw.githubusercontent.com/${encodeURI(repo)}/${branch}/public/FolderCreator.exe`,
        publishedAt: updMatch?.[1] || '',
        notes: 'Перевірено за кодом репозиторію GitHub.',
        isNewer: false,
        isBeta,
        channel: isBeta ? 'beta' : 'stable',
        source: 'github',
      },
      useBetaChannel
    );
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
  defaultNotes: string,
  useBetaChannel: boolean
): GithubReleaseInfo {
  const rawTag = (data.tag_name || data.name || APP_VERSION).trim();
  const tag = normalizeTag(rawTag);
  const isBeta = isBetaTagOrChannel(tag, undefined, data.prerelease);
  return finalizeReleaseInfo(
    {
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
      isNewer: false,
      isBeta,
      channel: isBeta ? 'beta' : 'stable',
      source: 'github',
    },
    useBetaChannel
  );
}

async function tryGithubEndpoints(
  repo: string,
  useBetaChannel: boolean
): Promise<{
  info: GithubReleaseInfo | null;
  rateLimited: boolean;
  anyNetwork: boolean;
}> {
  const headers = { Accept: 'application/vnd.github+json' };
  const encodedRepo = encodeURI(repo);

  const [rawRes, latestRes, releasesRes, tagsRes] = await Promise.all([
    tryRawRepoManifests(repo, useBetaChannel),
    fetchJsonWithStatus<GithubReleaseApiPayload>(
      `https://api.github.com/repos/${encodedRepo}/releases/latest`,
      headers
    ),
    fetchJsonWithStatus<GithubReleaseApiPayload[]>(
      `https://api.github.com/repos/${encodedRepo}/releases?per_page=8`,
      headers
    ),
    fetchJsonWithStatus<{ name: string }[]>(
      `https://api.github.com/repos/${encodedRepo}/tags?per_page=8`,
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
    const info = releasePayloadToInfo(
      repo,
      latestRes.data,
      'Опис релізу відсутній.',
      useBetaChannel
    );
    if (useBetaChannel || !info.isBeta) {
      best = pickHigherRelease(best, info);
    }
  }

  if (releasesRes.data?.length) {
    for (const rel of releasesRes.data) {
      if (rel.draft) continue;
      if (!useBetaChannel && rel.prerelease) continue;
      if (rel.tag_name || rel.name) {
        const info = releasePayloadToInfo(
          repo,
          rel,
          'Знайдено реліз у репозиторії GitHub.',
          useBetaChannel
        );
        if (useBetaChannel || !info.isBeta) {
          best = pickHigherRelease(best, info);
        }
      }
    }
  }

  if (tagsRes.data?.length) {
    for (const t of tagsRes.data) {
      if (!t.name) continue;
      const tag = normalizeTag(t.name);
      const isBeta = isBetaTagOrChannel(tag, undefined, false);
      if (!useBetaChannel && isBeta) continue;
      best = pickHigherRelease(
        best,
        finalizeReleaseInfo(
          {
            tag,
            name: `Тег ${tag}`,
            url: `https://github.com/${repo}/releases/tag/${encodeURIComponent(t.name)}`,
            exeDownloadUrl: `https://github.com/${repo}/releases/download/${encodeURIComponent(t.name)}/FolderCreator.exe`,
            publishedAt: '',
            notes: 'Знайдено тег версії у репозиторії GitHub.',
            isNewer: false,
            isBeta,
            channel: isBeta ? 'beta' : 'stable',
            source: 'github',
          },
          useBetaChannel
        )
      );
    }
  }

  return { info: best, rateLimited, anyNetwork };
}

async function fetchHostedChannelManifest(
  useBetaChannel: boolean
): Promise<GithubReleaseInfo | null> {
  const channel: UpdateChannel = useBetaChannel ? 'beta' : 'stable';
  const apiRes = await fetchJsonWithStatus<RawVersionManifest>(
    `/api/channel-version?channel=${channel}&t=${Date.now()}`
  );
  const raw = apiRes.data
    ? apiRes.data
    : useBetaChannel
    ? (await fetchJsonWithStatus<RawVersionManifest>(`/version.json?t=${Date.now()}`)).data
    : null;

  if (!raw) return null;

  const tag = normalizeTag(raw.tag || raw.version || APP_VERSION);
  const isBeta = isBetaTagOrChannel(tag, raw.channel, raw.prerelease);
  if (!useBetaChannel && isBeta) return null;

  return finalizeReleaseInfo(
    {
      tag,
      name: raw.name || `FolderCreator Portable ${tag}`,
      url: raw.url || `/api/channel-exe?channel=${channel}`,
      exeDownloadUrl: raw.exeUrl || `/api/channel-exe?channel=${channel}`,
      publishedAt: raw.publishedAt || APP_LAST_UPDATED,
      notes:
        raw.notes ||
        'Перевірено через офіційний канал збірки FolderCreator.',
      isNewer: false,
      isBeta,
      channel: isBeta ? 'beta' : 'stable',
      source: 'manifest',
      canDownloadPortableZip: true,
    },
    useBetaChannel
  );
}

export async function checkOfficialGithubRelease(
  useBetaChannel = true
): Promise<UpdateCheckResult> {
  let bestGithub: GithubReleaseInfo | null = null;
  let anyRateLimited = false;
  let anyNetwork = false;

  const [repoResults, hostedChannel] = await Promise.all([
    Promise.all(
      OFFICIAL_GITHUB_REPOS.map((repo) => tryGithubEndpoints(repo, useBetaChannel))
    ),
    fetchHostedChannelManifest(useBetaChannel),
  ]);

  for (const res of repoResults) {
    if (res.anyNetwork) anyNetwork = true;
    if (res.rateLimited) anyRateLimited = true;
    bestGithub = pickHigherRelease(bestGithub, res.info);
  }

  // Merge GitHub result with hosted channel manifest so beta<->stable switching always resolves cleanly
  const merged = pickHigherRelease(bestGithub, hostedChannel);
  if (merged) {
    return { ok: true, releaseInfo: merged };
  }

  // Last-resort /version.json fallback
  const localRes = await fetchJsonWithStatus<RawVersionManifest>(
    `/version.json?t=${Date.now()}`
  );
  if (localRes.data) {
    const tag = normalizeTag(localRes.data.tag || localRes.data.version || APP_VERSION);
    const isBeta = isBetaTagOrChannel(tag, localRes.data.channel, localRes.data.prerelease);
    const repoList = OFFICIAL_GITHUB_REPOS.join(', ');
    const warningMsg = anyRateLimited
      ? 'GitHub API тимчасово обмежив запити (403) або репозиторій не знайдено. Перевірено локальний канал збірки.'
      : anyNetwork
        ? `Публічний репозиторій GitHub не знайдено або він приватний (${repoList}). Перевірено локальний канал збірки.`
        : 'Не вдалося звернутися до GitHub. Перевірено локальний канал збірки.';

    return {
      ok: true,
      releaseInfo: {
        ...finalizeReleaseInfo(
          {
            tag,
            name: localRes.data.name || `FolderCreator Portable ${tag}`,
            url: localRes.data.url || '/FolderCreator.exe',
            exeDownloadUrl: localRes.data.exeUrl || localRes.data.url || '/FolderCreator.exe',
            publishedAt: localRes.data.publishedAt || APP_LAST_UPDATED,
            notes:
              localRes.data.notes ||
              'Перевірено через офіційний канал збірки FolderCreator.',
            isNewer: false,
            isBeta,
            channel: isBeta ? 'beta' : 'stable',
            source: 'manifest',
            canDownloadPortableZip: true,
            warningMsg,
          },
          useBetaChannel
        ),
      },
    };
  }

  return {
    ok: false,
    errorMsg: 'Не вдалося перевірити оновлення. Перевірте підключення до мережі.',
  };
}
