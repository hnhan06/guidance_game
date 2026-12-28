import fs from "node:fs";
import path from "node:path";

const BASE_URL = "https://tienguides.com";
const ROOT = process.cwd();
const PUBLIC_GAME_DIR = path.join(ROOT, "public", "images", "game");
const CATALOG_DIR = path.join(ROOT, "src", "database", "catalog");

const SUBDIRS = ["skills", "relics", "fantomons", "classes", "bosses"] as const;

interface SkillRecord {
  slug: string;
  nameVi: string;
  nameEn: string;
  iconUrl?: string;
  [key: string]: unknown;
}

interface RelicRecord {
  slug: string;
  nameVi: string;
  nameEn: string;
  iconUrl?: string;
  [key: string]: unknown;
}

interface MonsterRecord {
  slug: string;
  nameVi: string;
  nameEn: string;
  kind: string;
  iconUrl?: string;
  [key: string]: unknown;
}

function normalizeName(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return res.text();
}

async function downloadFile(remoteUrl: string, destPath: string): Promise<boolean> {
  if (fs.existsSync(destPath) && fs.statSync(destPath).size > 0) {
    return true;
  }
  try {
    const res = await fetch(remoteUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
    });
    if (!res.ok) {
      return false;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length === 0) return false;
    fs.writeFileSync(destPath, buf);
    return true;
  } catch {
    return false;
  }
}

async function runPool<T>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<void>
): Promise<void> {
  let index = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (index < items.length) {
      const current = items[index++];
      await worker(current);
    }
  });
  await Promise.all(runners);
}

function unescapeNextPayload(html: string): string {
  return html.replace(/\\"/g, '"');
}

async function syncSkills(): Promise<{ downloaded: number; mapped: number; missing: string[] }> {
  const html = unescapeNextPayload(await fetchText(`${BASE_URL}/sword-x-staff/skills`));
  const availableIds = new Set<string>();
  const nameToIcon = new Map<string, string>();

  for (const m of html.matchAll(/\/images\/sxs\/skills\/(\d+)\.webp/g)) {
    availableIds.add(m[1]);
  }
  for (const m of html.matchAll(
    /"name":"([^"]{1,80})"[^}]*?"icon":"(\/images\/sxs\/skills\/\d+\.webp)"/g
  )) {
    nameToIcon.set(normalizeName(m[1]), m[2]);
  }
  for (const m of html.matchAll(
    /<img[^>]+src="(\/images\/sxs\/skills\/\d+\.webp)"[^>]*>[\s\S]{0,120}?<span>([^<]+)<\/span>/g
  )) {
    nameToIcon.set(normalizeName(m[2]), m[1]);
  }

  const skillsPath = path.join(CATALOG_DIR, "skills.json");
  const skills = JSON.parse(fs.readFileSync(skillsPath, "utf8")) as SkillRecord[];

  let downloaded = 0;
  let mapped = 0;
  const missing: string[] = [];

  await runPool(skills, 12, async (skill) => {
    const idMatch = skill.slug.match(/-(\d+)$/);
    let remoteRel: string | undefined;

    if (idMatch && availableIds.has(idMatch[1])) {
      remoteRel = `/images/sxs/skills/${idMatch[1]}.webp`;
    } else if (nameToIcon.has(normalizeName(skill.nameVi))) {
      remoteRel = nameToIcon.get(normalizeName(skill.nameVi));
    } else if (idMatch) {
      // Fallback: try direct ID URL even if not listed in initial HTML chunk
      remoteRel = `/images/sxs/skills/${idMatch[1]}.webp`;
    }

    if (!remoteRel) {
      missing.push(skill.slug);
      return;
    }

    const fileName = `${skill.slug}.webp`;
    const destPath = path.join(PUBLIC_GAME_DIR, "skills", fileName);
    const ok = await downloadFile(`${BASE_URL}${remoteRel}`, destPath);
    if (ok) {
      skill.iconUrl = `/images/game/skills/${fileName}`;
      downloaded += 1;
      mapped += 1;
    } else {
      missing.push(skill.slug);
    }
  });

  fs.writeFileSync(skillsPath, JSON.stringify(skills, null, 2) + "\n", "utf8");
  return { downloaded, mapped, missing };
}

async function syncRelics(): Promise<{ downloaded: number; mapped: number; missing: string[] }> {
  const html = unescapeNextPayload(await fetchText(`${BASE_URL}/sword-x-staff/relics`));
  const slugToIcon = new Map<string, string>();
  const nameToIcon = new Map<string, string>();

  for (const m of html.matchAll(
    /"slug":"([^"]+)","name":"([^"]+)","icon":"(\/images\/sxs\/relics\/[^"]+)"/g
  )) {
    slugToIcon.set(m[1].toLowerCase(), m[3]);
    nameToIcon.set(normalizeName(m[2]), m[3]);
  }

  const relicsPath = path.join(CATALOG_DIR, "relics.json");
  const relics = JSON.parse(fs.readFileSync(relicsPath, "utf8")) as RelicRecord[];

  let downloaded = 0;
  let mapped = 0;
  const missing: string[] = [];

  await runPool(relics, 12, async (relic) => {
    const remoteRel =
      slugToIcon.get(relic.slug.toLowerCase()) ?? nameToIcon.get(normalizeName(relic.nameVi));

    if (!remoteRel) {
      missing.push(relic.slug);
      return;
    }

    const fileName = `${relic.slug}.webp`;
    const destPath = path.join(PUBLIC_GAME_DIR, "relics", fileName);
    const ok = await downloadFile(`${BASE_URL}${remoteRel}`, destPath);
    if (ok) {
      relic.iconUrl = `/images/game/relics/${fileName}`;
      downloaded += 1;
      mapped += 1;
    } else {
      missing.push(relic.slug);
    }
  });

  fs.writeFileSync(relicsPath, JSON.stringify(relics, null, 2) + "\n", "utf8");
  return { downloaded, mapped, missing };
}

async function syncMonsters(): Promise<{ downloaded: number; mapped: number; missing: string[] }> {
  const html = unescapeNextPayload(await fetchText(`${BASE_URL}/sword-x-staff/monsters`));
  const slugToIcon = new Map<string, string>();
  const nameToIcon = new Map<string, string>();

  for (const m of html.matchAll(
    /"slug":"([^"]+)","name":"([^"]+)","head":"(\/images\/sxs\/monsters\/[^"]+)"/g
  )) {
    slugToIcon.set(m[1].toLowerCase(), m[3]);
    nameToIcon.set(normalizeName(m[2]), m[3]);
  }

  // Known Holy Beast aliases
  const holyBeastAliases: Record<string, string> = {
    griffin: "/images/sxs/monsters/3703.webp",
    flamoenix: "/images/sxs/monsters/3704.webp",
    "yamata-no-orochi": "/images/sxs/monsters/3705.webp",
  };

  const monstersPath = path.join(CATALOG_DIR, "monsters.json");
  const monsters = JSON.parse(fs.readFileSync(monstersPath, "utf8")) as MonsterRecord[];

  let downloaded = 0;
  let mapped = 0;
  const missing: string[] = [];

  await runPool(monsters, 12, async (monster) => {
    const idMatch = monster.slug.match(/-(\d+)$/);
    let remoteRel =
      holyBeastAliases[monster.slug] ??
      slugToIcon.get(monster.slug.toLowerCase()) ??
      nameToIcon.get(normalizeName(monster.nameVi));

    if (!remoteRel && idMatch) {
      remoteRel = `/images/sxs/monsters/${idMatch[1]}-head.webp`;
    }

    if (!remoteRel) {
      missing.push(monster.slug);
      return;
    }

    const fileName = `${monster.slug}.webp`;
    const destPath = path.join(PUBLIC_GAME_DIR, "bosses", fileName);
    const ok = await downloadFile(`${BASE_URL}${remoteRel}`, destPath);
    if (ok) {
      monster.iconUrl = `/images/game/bosses/${fileName}`;
      downloaded += 1;
      mapped += 1;
    } else {
      missing.push(monster.slug);
    }
  });

  fs.writeFileSync(monstersPath, JSON.stringify(monsters, null, 2) + "\n", "utf8");
  return { downloaded, mapped, missing };
}

async function syncFantomons(): Promise<{ downloaded: number; missing: string[] }> {
  const html = unescapeNextPayload(await fetchText(`${BASE_URL}/sword-x-staff/fantomon`));
  const nameToIcon = new Map<string, string>();

  for (const m of html.matchAll(
    /<img[^>]+src="(\/images\/sxs\/gear\/pet_pet_[^"]+)"[^>]*>[\s\S]{0,120}?<span>([^<]+)<\/span>/g
  )) {
    nameToIcon.set(normalizeName(m[2]), m[1]);
  }
  for (const m of html.matchAll(
    /"name":"([^"]{1,60})"[^}]*?"(?:icon|art|img)":"(\/images\/sxs\/gear\/pet_pet_[^"]+)"/g
  )) {
    nameToIcon.set(normalizeName(m[1]), m[2]);
  }

  // Extract fantomon IDs and names from src/database/fantomons.ts
  const fantomonSource = fs.readFileSync(
    path.join(ROOT, "src", "database", "fantomons.ts"),
    "utf8"
  );
  const fantomonEntries: Array<{ id: string; nameVi: string }> = [];
  for (const m of fantomonSource.matchAll(
    /id:\s*"([^"]+)"[\s\S]{0,200}?nameVi:\s*"([^"]+)"/g
  )) {
    fantomonEntries.push({ id: m[1], nameVi: m[2] });
  }

  let downloaded = 0;
  const missing: string[] = [];

  await runPool(fantomonEntries, 8, async (entry) => {
    const remoteRel =
      nameToIcon.get(normalizeName(entry.nameVi)) ?? nameToIcon.get(normalizeName(entry.id));
    if (!remoteRel) {
      missing.push(entry.id);
      return;
    }
    const destPath = path.join(PUBLIC_GAME_DIR, "fantomons", `${entry.id}.webp`);
    const ok = await downloadFile(`${BASE_URL}${remoteRel}`, destPath);
    if (ok) {
      downloaded += 1;
    } else {
      missing.push(entry.id);
    }
  });

  return { downloaded, missing };
}

async function syncClasses(): Promise<{ downloaded: number; missing: string[] }> {
  const classImages: Record<string, string> = {
    sorcerer: "/images/sxs/ui/cls-phapsu.webp",
    sage: "/images/sxs/ui/cls-hientriet.webp",
    duelist: "/images/sxs/ui/cls-dausi.webp",
    knight: "/images/sxs/ui/cls-kysi.webp",
  };

  let downloaded = 0;
  const missing: string[] = [];

  for (const [slug, remoteRel] of Object.entries(classImages)) {
    const destPath = path.join(PUBLIC_GAME_DIR, "classes", `${slug}.webp`);
    const ok = await downloadFile(`${BASE_URL}${remoteRel}`, destPath);
    if (ok) {
      downloaded += 1;
    } else {
      missing.push(slug);
    }
  }

  return { downloaded, missing };
}

async function main() {
  for (const sub of SUBDIRS) {
    fs.mkdirSync(path.join(PUBLIC_GAME_DIR, sub), { recursive: true });
  }

  console.log("Syncing game images from", BASE_URL);

  const [skills, relics, monsters, fantomons, classes] = await Promise.all([
    syncSkills(),
    syncRelics(),
    syncMonsters(),
    syncFantomons(),
    syncClasses(),
  ]);

  console.log("Skills:", {
    downloaded: skills.downloaded,
    mapped: skills.mapped,
    missingCount: skills.missing.length,
    missingSample: skills.missing.slice(0, 10),
  });
  console.log("Relics:", {
    downloaded: relics.downloaded,
    mapped: relics.mapped,
    missingCount: relics.missing.length,
    missingSample: relics.missing.slice(0, 10),
  });
  console.log("Monsters/Bosses:", {
    downloaded: monsters.downloaded,
    mapped: monsters.mapped,
    missingCount: monsters.missing.length,
    missingSample: monsters.missing.slice(0, 10),
  });
  console.log("Fantomons:", {
    downloaded: fantomons.downloaded,
    missingCount: fantomons.missing.length,
    missingSample: fantomons.missing,
  });
  console.log("Classes:", {
    downloaded: classes.downloaded,
    missingCount: classes.missing.length,
  });
}

main().catch((err) => {
  console.error("Sync failed:", err);
  process.exit(1);
});
