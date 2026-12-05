import { APP_VERSION, OFFICIAL_GITHUB_REPO } from '../config/appMeta';

export interface GithubReleaseInfo {
  tag: string;
  name: string;
  url: string;
  publishedAt: string;
  notes: string;
  isNewer: boolean;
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

export async function checkOfficialGithubRelease(): Promise<UpdateCheckResult> {
  const repo = OFFICIAL_GITHUB_REPO;

  try {
    const resp = await fetch(
      `https://api.github.com/repos/${encodeURI(repo)}/releases/latest`,
      {
        headers: { Accept: 'application/vnd.github+json' },
      }
    );

    if (resp.status === 404) {
      const tagsResp = await fetch(
        `https://api.github.com/repos/${encodeURI(repo)}/tags?per_page=1`,
        { headers: { Accept: 'application/vnd.github+json' } }
      );
      if (tagsResp.ok) {
        const tags = (await tagsResp.json()) as { name: string }[];
        if (tags.length > 0) {
          const tag = tags[0].name;
          return {
            ok: true,
            releaseInfo: {
              tag,
              name: `Тег ${tag}`,
              url: `https://github.com/${repo}/releases/tag/${encodeURIComponent(tag)}`,
              publishedAt: '',
              notes: 'Знайдено тег у офіційному репозиторії GitHub.',
              isNewer: compareSemver(tag, APP_VERSION) > 0,
            },
          };
        }
        return {
          ok: false,
          errorMsg: 'Офіційних релізів на GitHub ще не опубліковано.',
        };
      }
      return {
        ok: false,
        errorMsg: 'Офіційний канал оновлень тимчасово недоступний (404).',
      };
    }

    if (!resp.ok) {
      return {
        ok: false,
        errorMsg: `GitHub API повернув код ${resp.status}. Спробуйте пізніше.`,
      };
    }

    const data = (await resp.json()) as {
      tag_name?: string;
      name?: string;
      html_url?: string;
      published_at?: string;
      body?: string;
    };

    const tag = data.tag_name || APP_VERSION;
    return {
      ok: true,
      releaseInfo: {
        tag,
        name: data.name || tag,
        url: data.html_url || `https://github.com/${repo}/releases`,
        publishedAt: data.published_at
          ? new Date(data.published_at).toLocaleString('uk-UA')
          : '',
        notes: data.body || 'Опис релізу відсутній.',
        isNewer: compareSemver(tag, APP_VERSION) > 0,
      },
    };
  } catch {
    return {
      ok: false,
      errorMsg: 'Не вдалося зʼєднатися з GitHub. Перевірте підключення до інтернету.',
    };
  }
}
