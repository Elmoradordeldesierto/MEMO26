import type {
  ActivityRow,
  MilestoneItem,
  ReportBackup,
  ReportImage,
  ReportNarrative,
  ThemeId,
} from '../types';
import {
  DEFAULT_IMAGES,
  DEFAULT_MILESTONES,
  DEFAULT_NARRATIVE,
  DEFAULT_ROWS,
} from '../data/defaults';

const KEYS = {
  theme: 'amic.theme.v1',
  rows: 'amic.rows.v1',
  images: 'amic.images.v1',
  narrative: 'amic.narrative.v1',
  milestones: 'amic.milestones.v1',
};

const VALID_THEMES: ThemeId[] = [
  'archivo-lapis',
  'newsprint',
  'lavender-press',
  'night-edition',
  'gazette-mono',
  'swiss-poster',
  'forest-ochre',
  'riso-pastel',
];

export function loadTheme(): ThemeId {
  try {
    const stored = localStorage.getItem(KEYS.theme) as ThemeId | null;
    if (stored && VALID_THEMES.includes(stored)) return stored;
  } catch {
    // ignore storage errors
  }
  return 'archivo-lapis';
}

export function saveTheme(theme: ThemeId): void {
  try {
    localStorage.setItem(KEYS.theme, theme);
  } catch {
    // ignore
  }
  document.documentElement.classList.add('theme-fading');
  document.documentElement.setAttribute('data-theme', theme);
  window.setTimeout(() => {
    document.documentElement.classList.remove('theme-fading');
  }, 300);
}

export function loadRows(): ActivityRow[] {
  try {
    const raw = localStorage.getItem(KEYS.rows);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_ROWS;
}

export function saveRows(rows: ActivityRow[]): boolean {
  try {
    localStorage.setItem(KEYS.rows, JSON.stringify(rows));
    return true;
  } catch {
    return false;
  }
}

export function loadImages(): ReportImage[] {
  try {
    const raw = localStorage.getItem(KEYS.images);
    if (raw) {
      const parsed = JSON.parse(raw) as ReportImage[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Re-hydrate bundled default image src URLs in case Vite asset hashes changed
        const defaultMap = new Map(DEFAULT_IMAGES.map((d) => [d.id, d.src]));
        return parsed.map((img) => ({
          ...img,
          src: !img.isCustom && defaultMap.has(img.id) ? defaultMap.get(img.id)! : img.src,
        }));
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_IMAGES;
}

export function saveImages(images: ReportImage[]): boolean {
  try {
    localStorage.setItem(KEYS.images, JSON.stringify(images));
    return true;
  } catch {
    return false;
  }
}

export function loadNarrative(): ReportNarrative {
  try {
    const raw = localStorage.getItem(KEYS.narrative);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_NARRATIVE,
        ...parsed,
        notasTerritorio: {
          ...DEFAULT_NARRATIVE.notasTerritorio,
          ...(parsed.notasTerritorio || {}),
        },
      };
    }
  } catch {
    // ignore
  }
  return DEFAULT_NARRATIVE;
}

export function saveNarrative(narrative: ReportNarrative): void {
  try {
    localStorage.setItem(KEYS.narrative, JSON.stringify(narrative));
  } catch {
    // ignore
  }
}

export function loadMilestones(): MilestoneItem[] {
  try {
    const raw = localStorage.getItem(KEYS.milestones);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_MILESTONES;
}

export function saveMilestones(milestones: MilestoneItem[]): void {
  try {
    localStorage.setItem(KEYS.milestones, JSON.stringify(milestones));
  } catch {
    // ignore
  }
}

/**
 * Resize and compress user-uploaded image files so they persist smoothly in localStorage.
 */
export function compressImageFile(file: File, maxWidth = 1400, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen no compatible'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function exportFullBackup(backup: ReportBackup): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `memoria-amic-${backup.narrative.ejercicio || 'respaldo'}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
