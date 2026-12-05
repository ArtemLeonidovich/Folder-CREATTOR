import { APP_LAST_UPDATED, APP_VERSION, OFFICIAL_GITHUB_REPO } from '../config/appMeta';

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

export function compareSemver(remote: string, local: string): number {
  const clean = (v: string) =>
    v
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((n) => parseInt(n, 10) || 0);
  const a = clean(remote);
  const b = clean(local);
  const len = Math.max(a.length, b.length, 3);
  for (let i = 0; i < len; i++) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    if (av > bv) return 1;
    if (av < bv) return -1;
  }
  return 0;
}

function findExeAssetUrl(assets?: { name?: string; browser_download_url?: string }[]): string | undefined {
  if (!assets) return undefined;
  const match = assets.find((a) => (a.name || a.browser_download_url || '').toLowerCase().endsWith('.exe'));
  return match?.browser_download_url;
}

async function tryGithubEndpoints(repo: string): Promise<GithubReleaseInfo | null> {
  // 1. Raw version.json on main branch (never hits api.github.com 60/hr 403 rate limit)
  try {
    const rawResp = await fetch(
      `https://raw.githubusercontent.com/${encodeURI(repo)}/main/public/version.json?t=${Date.now()}`,
      { cache: 'no-store' }
    );
    if (rawResp.ok) {
      const data = (await rawResp.json()) as {
        version?: string;
        tag?: string;
        name?: string;
        publishedAt?: string;
        notes?: string;
        exeUrl?: string;
      };
      const tag = data.tag || `v${data.version || APP_VERSION}`;
      const cleanTag = tag.startsWith('v') || tag.startsWith('V') ? tag : `v${tag}`;
      return {
        tag: cleanTag,
        name: data.name || cleanTag,
        url: `https://github.com/${repo}/releases`,
        exeDownloadUrl:
          data.exeUrl || `https://github.com/${repo}/releases/download/${encodeURIComponent(cleanTag)}/FolderCreator.exe`,
        publishedAt: data.publishedAt || '',
        notes: data.notes || 'Перевірено через маніфест репозиторію GitHub.',
        isNewer: compareSemver(cleanTag, APP_VERSION) > 0,
        source: 'github',
      };
    }
  } catch {
    // Continue to API fallback
  }

  const headers = { Accept: 'application/vnd.github+json' };

  // 2. Official /releases/latest
  try {
    const resp = await fetch(
      `https://api.github.com/repos/${encodeURI(repo)}/releases/latest`,
      { headers }
    );
    if (resp.ok) {
      const data = (await resp.json()) as {
        tag_name?: string;
        name?: string;
        html_url?: string;
        published_at?: string;
        body?: string;
        assets?: { name?: string; browser_download_url?: string }[];
      };
      const tag = data.tag_name || APP_VERSION;
      return {
        tag,
        name: data.name || tag,
        url: data.html_url || `https://github.com/${repo}/releases`,
        exeDownloadUrl: findExeAssetUrl(data.assets),
        publishedAt: data.published_at
          ? new Date(data.published_at).toLocaleString('uk-UA')
          : '',
        notes: data.body || 'Опис релізу відсутній.',
        isNewer: compareSemver(tag, APP_VERSION) > 0,
        source: 'github',
      };
    }
  } catch {
    // Continue to fallbacks
  }

  // 3. All releases (includes pre-releases)
  try {
    const relResp = await fetch(
      `https://api.github.com/repos/${encodeURI(repo)}/releases?per_page=1`,
      { headers }
    );
    if (relResp.ok) {
      const releases = (await relResp.json()) as {
        tag_name?: string;
        name?: string;
        html_url?: string;
        published_at?: string;
        body?: string;
        assets?: { name?: string; browser_download_url?: string }[];
      }[];
      if (releases.length > 0) {
        const data = releases[0];
        const tag = data.tag_name || APP_VERSION;
        return {
          tag,
          name: data.name || tag,
          url: data.html_url || `https://github.com/${repo}/releases`,
          exeDownloadUrl: findExeAssetUrl(data.assets),
          publishedAt: data.published_at
            ? new Date(data.published_at).toLocaleString('uk-UA')
            : '',
          notes: data.body || 'Знайдено реліз у репозиторії GitHub.',
          isNewer: compareSemver(tag, APP_VERSION) > 0,
          source: 'github',
        };
      }
    }
  } catch {
    // Continue to tags
  }

  // 4. Tags fallback
  try {
    const tagsResp = await fetch(
      `https://api.github.com/repos/${encodeURI(repo)}/tags?per_page=1`,
      { headers }
    );
    if (tagsResp.ok) {
      const tags = (await tagsResp.json()) as { name: string }[];
      if (tags.length > 0) {
        const tag = tags[0].name;
        return {
          tag,
          name: `Тег ${tag}`,
          url: `https://github.com/${repo}/releases/tag/${encodeURIComponent(tag)}`,
          publishedAt: '',
          notes: 'Знайдено тег версії у репозиторії GitHub.',
          isNewer: compareSemver(tag, APP_VERSION) > 0,
          source: 'github',
        };
      }
    }
  } catch {
    // Continue to local manifest fallback
  }

  return null;
}

export async function checkOfficialGithubRelease(): Promise<UpdateCheckResult> {
  const ghResult = await tryGithubEndpoints(OFFICIAL_GITHUB_REPO);
  if (ghResult) {
    return { ok: true, releaseInfo: ghResult };
  }

  // Fallback to live hosted release manifest (/version.json)
  try {
    const manifestResp = await fetch(`/version.json?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (manifestResp.ok) {
      const data = (await manifestResp.json()) as {
        version?: string;
        tag?: string;
        name?: string;
        publishedAt?: string;
        notes?: string;
        url?: string;
      };
      const tag = data.tag || `v${data.version || APP_VERSION}`;
      return {
        ok: true,
        releaseInfo: {
          tag,
          name: data.name || `FolderCreator Portable ${tag}`,
          url: data.url || '/FolderCreator.exe',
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
  } catch {
    // Ignore and return error below
  }

  return {
    ok: false,
    errorMsg: 'Не вдалося перевірити оновлення. Перевірте підключення до мережі.',
  };
}
