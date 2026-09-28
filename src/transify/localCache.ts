import { promises as fs } from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { TransifyKeyMap } from '../apis/transify';
import { getCacheTtlHours, getEnableLocalCache } from '../utils/configuration';

const CACHE_ROOT_DIR = '.transify-v2';
const META_DIR = 'meta';
const RESOURCES_DIR = 'resources';
const COLLECTIONS_DIR = 'collections';

type CacheKind = typeof RESOURCES_DIR | typeof COLLECTIONS_DIR;
type CacheStatus = 'fresh' | 'stale' | 'missing';

interface CacheMetaEntry {
  file: string;
  language: string;
  id: string;
  fetchedAt: number;
  expiresAt: number;
}

type CacheMetaIndex = Record<string, CacheMetaEntry>;

export interface CacheReadResult {
  status: CacheStatus;
  data?: TransifyKeyMap;
}

export class TransifyLocalCache {
  public async readResourceCaches(
    resourceIds: string[],
    language: string,
    repairMeta = true
  ): Promise<Record<string, CacheReadResult>> {
    return this.readCaches(RESOURCES_DIR, resourceIds, language, repairMeta);
  }

  public async readCollectionCaches(
    collectionIds: string[],
    language: string,
    repairMeta = true
  ): Promise<Record<string, CacheReadResult>> {
    return this.readCaches(COLLECTIONS_DIR, collectionIds, language, repairMeta);
  }

  public async writeResourceCaches(language: string, dataById: Record<string, TransifyKeyMap>): Promise<void> {
    await this.writeCaches(RESOURCES_DIR, language, dataById);
  }

  public async writeCollectionCaches(language: string, dataById: Record<string, TransifyKeyMap>): Promise<void> {
    await this.writeCaches(COLLECTIONS_DIR, language, dataById);
  }

  private getWorkspaceRoot(): string | undefined {
    return vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  }

  private isEnabled(): boolean {
    return getEnableLocalCache();
  }

  private getTtlMs(): number {
    const ttlHours = getCacheTtlHours();
    return Math.max(ttlHours, 0) * 60 * 60 * 1000;
  }

  private getCacheRoot(): string | undefined {
    const workspaceRoot = this.getWorkspaceRoot();
    return workspaceRoot ? path.join(workspaceRoot, CACHE_ROOT_DIR) : undefined;
  }

  private getCacheDir(kind: CacheKind): string | undefined {
    const cacheRoot = this.getCacheRoot();
    return cacheRoot ? path.join(cacheRoot, kind) : undefined;
  }

  private getMetaDir(): string | undefined {
    const cacheRoot = this.getCacheRoot();
    return cacheRoot ? path.join(cacheRoot, META_DIR) : undefined;
  }

  private getMetaPath(kind: CacheKind): string | undefined {
    const metaDir = this.getMetaDir();
    return metaDir ? path.join(metaDir, `${kind}.json`) : undefined;
  }

  private sanitizeLanguage(language: string): string {
    return language.replace(/\s+/g, '_');
  }

  private getEntryKey(id: string, language: string): string {
    return `${id}_${this.sanitizeLanguage(language)}`;
  }

  private getFileName(id: string, language: string): string {
    return `${this.getEntryKey(id, language)}.json`;
  }

  private async ensureCacheDirs(kind: CacheKind): Promise<void> {
    const cacheDir = this.getCacheDir(kind);
    const metaDir = this.getMetaDir();
    if (!cacheDir || !metaDir) {
      return;
    }
    await fs.mkdir(cacheDir, { recursive: true });
    await fs.mkdir(metaDir, { recursive: true });
  }

  private async readMeta(kind: CacheKind): Promise<CacheMetaIndex> {
    const metaPath = this.getMetaPath(kind);
    if (!metaPath) {
      return {};
    }
    try {
      const content = await fs.readFile(metaPath, 'utf8');
      return JSON.parse(content) as CacheMetaIndex;
    } catch {
      return {};
    }
  }

  private async writeMeta(kind: CacheKind, meta: CacheMetaIndex): Promise<void> {
    const metaPath = this.getMetaPath(kind);
    if (!metaPath) {
      return;
    }
    await this.writeJsonAtomic(metaPath, meta);
  }

  private async writeJsonAtomic(filePath: string, data: unknown): Promise<void> {
    const dirPath = path.dirname(filePath);
    await fs.mkdir(dirPath, { recursive: true });
    const tempPath = path.join(
      dirPath,
      `.${path.basename(filePath)}.${Date.now()}.${Math.random().toString(16).slice(2)}.tmp`
    );
    await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(tempPath, filePath);
  }

  private async readCaches(
    kind: CacheKind,
    ids: string[],
    language: string,
    repairMeta: boolean
  ): Promise<Record<string, CacheReadResult>> {
    const results: Record<string, CacheReadResult> = {};
    if (!ids.length) {
      return results;
    }

    if (!this.isEnabled()) {
      ids.forEach(id => {
        results[id] = { status: 'missing' };
      });
      return results;
    }

    const cacheDir = this.getCacheDir(kind);
    if (!cacheDir) {
      ids.forEach(id => {
        results[id] = { status: 'missing' };
      });
      return results;
    }

    const meta = await this.readMeta(kind);
    const now = Date.now();
    let metaChanged = false;

    for (const id of ids) {
      const entryKey = this.getEntryKey(id, language);
      const entry = meta[entryKey];
      if (!entry) {
        results[id] = { status: 'missing' };
        continue;
      }

      const filePath = path.join(cacheDir, entry.file || this.getFileName(id, language));
      try {
        const content = await fs.readFile(filePath, 'utf8');
        const data = JSON.parse(content) as TransifyKeyMap;
        results[id] = {
          status: entry.expiresAt > now ? 'fresh' : 'stale',
          data,
        };
      } catch {
        delete meta[entryKey];
        metaChanged = true;
        results[id] = { status: 'missing' };
      }
    }

    if (metaChanged && repairMeta) {
      await this.writeMeta(kind, meta);
    }

    return results;
  }

  private async writeCaches(
    kind: CacheKind,
    language: string,
    dataById: Record<string, TransifyKeyMap>
  ): Promise<void> {
    if (!this.isEnabled()) {
      return;
    }

    const ids = Object.keys(dataById);
    if (!ids.length) {
      return;
    }

    const cacheDir = this.getCacheDir(kind);
    if (!cacheDir) {
      return;
    }

    await this.ensureCacheDirs(kind);
    const meta = await this.readMeta(kind);
    const fetchedAt = Date.now();
    const expiresAt = fetchedAt + this.getTtlMs();

    for (const id of ids) {
      const file = this.getFileName(id, language);
      const filePath = path.join(cacheDir, file);
      await this.writeJsonAtomic(filePath, dataById[id]);
      meta[this.getEntryKey(id, language)] = {
        file,
        language,
        id,
        fetchedAt,
        expiresAt,
      };
    }

    await this.writeMeta(kind, meta);
  }
}
