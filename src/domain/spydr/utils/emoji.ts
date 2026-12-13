const MAX_EMOJI_LENGTH = 64;

/** Display-only when a project has no emoji. Never persisted. */
export const PROJECT_PLACEHOLDER_EMOJI = "○";

/** Display-only when a task has no emoji. Never persisted. */
export const TASK_PLACEHOLDER_EMOJI = "▫️";

/** Returns a stored emoji if one was set; does not substitute placeholders. */
export function resolveStoredEmoji(
  value: string | null | undefined
): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  return trimmed || null;
}

export interface EmojiCatalogEntry {
  emoji: string;
  keywords: string[];
}

/** Curated work-oriented emoji set with search keywords. */
export const EMOJI_CATALOG: readonly EmojiCatalogEntry[] = [
  { emoji: "🚀", keywords: ["rocket", "launch", "ship", "start", "go"] },
  { emoji: "⭐", keywords: ["star", "favorite", "important", "highlight"] },
  { emoji: "🔥", keywords: ["fire", "hot", "urgent", "priority"] },
  { emoji: "💡", keywords: ["idea", "light", "bulb", "insight"] },
  { emoji: "🧠", keywords: ["brain", "think", "smart", "ai"] },
  { emoji: "🎯", keywords: ["target", "goal", "aim", "objective"] },
  { emoji: "📌", keywords: ["pin", "bookmark", "mark", "note"] },
  { emoji: "✅", keywords: ["check", "done", "complete", "yes"] },
  { emoji: "☑️", keywords: ["checkbox", "done", "task", "complete"] },
  { emoji: "🛠️", keywords: ["tools", "build", "fix", "wrench"] },
  { emoji: "⚙️", keywords: ["gear", "settings", "config", "ops"] },
  { emoji: "📦", keywords: ["box", "package", "ship", "delivery"] },
  { emoji: "🧭", keywords: ["compass", "navigate", "direction", "guide"] },
  { emoji: "🗺️", keywords: ["map", "plan", "roadmap", "strategy"] },
  { emoji: "📊", keywords: ["chart", "bar", "metrics", "analytics"] },
  { emoji: "📈", keywords: ["growth", "up", "trend", "metrics"] },
  { emoji: "📉", keywords: ["down", "decline", "trend", "metrics"] },
  { emoji: "🧩", keywords: ["puzzle", "piece", "module", "part"] },
  { emoji: "🧪", keywords: ["test", "lab", "experiment", "science"] },
  { emoji: "🔬", keywords: ["research", "microscope", "inspect"] },
  { emoji: "🖥️", keywords: ["desktop", "computer", "monitor", "dev"] },
  { emoji: "💻", keywords: ["laptop", "computer", "code", "dev"] },
  { emoji: "📱", keywords: ["phone", "mobile", "app"] },
  { emoji: "🔒", keywords: ["lock", "secure", "private", "security"] },
  { emoji: "🔓", keywords: ["unlock", "open", "access"] },
  { emoji: "🔑", keywords: ["key", "access", "credential", "secret"] },
  { emoji: "🛡️", keywords: ["shield", "protect", "security", "guard"] },
  { emoji: "📝", keywords: ["memo", "note", "write", "draft"] },
  { emoji: "📄", keywords: ["document", "page", "file", "doc"] },
  { emoji: "📁", keywords: ["folder", "files", "directory"] },
  { emoji: "📂", keywords: ["folder", "open", "files"] },
  { emoji: "📚", keywords: ["books", "docs", "library", "learn"] },
  { emoji: "📖", keywords: ["book", "read", "guide", "manual"] },
  { emoji: "💬", keywords: ["chat", "message", "talk", "comment"] },
  { emoji: "📣", keywords: ["megaphone", "announce", "broadcast"] },
  { emoji: "🔔", keywords: ["bell", "alert", "notify", "reminder"] },
  { emoji: "🤝", keywords: ["handshake", "partner", "deal", "agree"] },
  { emoji: "🙋", keywords: ["hand", "volunteer", "question", "help"] },
  { emoji: "🧑‍💻", keywords: ["developer", "coder", "engineer", "dev"] },
  { emoji: "👷", keywords: ["worker", "build", "construction"] },
  { emoji: "🏗️", keywords: ["construction", "build", "crane"] },
  { emoji: "🌱", keywords: ["seedling", "grow", "start", "green"] },
  { emoji: "🌿", keywords: ["herb", "leaf", "nature", "green"] },
  { emoji: "🌟", keywords: ["glow", "star", "shine", "feature"] },
  { emoji: "✨", keywords: ["sparkles", "new", "magic", "polish"] },
  { emoji: "⚡", keywords: ["zap", "fast", "energy", "power"] },
  { emoji: "🧲", keywords: ["magnet", "attract", "pull"] },
  { emoji: "🧱", keywords: ["brick", "block", "foundation", "build"] },
  { emoji: "🧰", keywords: ["toolbox", "kit", "tools"] },
  { emoji: "🪄", keywords: ["wand", "magic", "automate"] },
  { emoji: "🎨", keywords: ["art", "design", "paint", "creative"] },
  { emoji: "🎬", keywords: ["clapper", "video", "film", "media"] },
  { emoji: "📷", keywords: ["camera", "photo", "image"] },
  { emoji: "📞", keywords: ["phone", "call", "support"] },
  { emoji: "📧", keywords: ["email", "mail", "inbox"] },
  { emoji: "🗓️", keywords: ["calendar", "schedule", "date", "plan"] },
  { emoji: "📅", keywords: ["calendar", "date", "event"] },
  { emoji: "⏳", keywords: ["hourglass", "wait", "pending", "time"] },
  { emoji: "⏰", keywords: ["alarm", "clock", "deadline", "time"] },
  { emoji: "🏆", keywords: ["trophy", "win", "award", "success"] },
  { emoji: "🥇", keywords: ["gold", "first", "medal", "win"] },
  { emoji: "💎", keywords: ["gem", "diamond", "premium", "value"] },
  { emoji: "💰", keywords: ["money", "cash", "budget", "finance"] },
  { emoji: "💵", keywords: ["dollar", "money", "pay", "finance"] },
  { emoji: "🌊", keywords: ["wave", "water", "ocean", "flow"] },
  { emoji: "🌙", keywords: ["moon", "night", "dark"] },
  { emoji: "☀️", keywords: ["sun", "day", "light", "bright"] },
  { emoji: "🌈", keywords: ["rainbow", "color", "pride"] },
  { emoji: "🍀", keywords: ["clover", "luck", "irish"] },
  { emoji: "🦋", keywords: ["butterfly", "change", "transform"] },
  { emoji: "🐝", keywords: ["bee", "busy", "honey"] },
  { emoji: "🐙", keywords: ["octopus", "multi", "arms"] },
  { emoji: "🦊", keywords: ["fox", "clever", "animal"] },
  { emoji: "🐱", keywords: ["cat", "kitty", "animal"] },
  { emoji: "🐶", keywords: ["dog", "puppy", "animal"] },
  { emoji: "🐻", keywords: ["bear", "animal"] },
  { emoji: "🏠", keywords: ["home", "house", "base"] },
  { emoji: "🏢", keywords: ["office", "building", "company", "work"] },
  { emoji: "🏭", keywords: ["factory", "plant", "production"] },
  { emoji: "🌍", keywords: ["earth", "world", "global", "planet"] },
  { emoji: "🛰️", keywords: ["satellite", "space", "orbit"] },
  { emoji: "🚦", keywords: ["traffic", "lights", "status", "go"] },
  { emoji: "🪙", keywords: ["coin", "token", "crypto", "money"] },
  { emoji: "💳", keywords: ["card", "payment", "billing"] },
  { emoji: "🛒", keywords: ["cart", "shop", "buy", "commerce"] },
  { emoji: "🛍️", keywords: ["bags", "shop", "retail"] },
  { emoji: "🩺", keywords: ["stethoscope", "health", "medical"] },
  { emoji: "💊", keywords: ["pill", "medicine", "health"] },
  { emoji: "🎓", keywords: ["grad", "education", "learn", "school"] },
  { emoji: "🏛️", keywords: ["classical", "gov", "institution"] },
  { emoji: "🎵", keywords: ["music", "note", "audio"] },
  { emoji: "🎮", keywords: ["game", "controller", "play"] },
  { emoji: "🤖", keywords: ["robot", "bot", "automation", "ai"] },
  { emoji: "👾", keywords: ["alien", "game", "monster"] },
  { emoji: "🔗", keywords: ["link", "chain", "url", "connect"] },
  { emoji: "📎", keywords: ["paperclip", "attach", "file"] },
  { emoji: "🔍", keywords: ["search", "find", "magnify", "inspect"] },
  { emoji: "📍", keywords: ["pin", "location", "place", "map"] },
  { emoji: "🚧", keywords: ["construction", "wip", "blocked", "road"] },
  { emoji: "⚠️", keywords: ["warning", "caution", "alert"] },
  { emoji: "🚨", keywords: ["siren", "alert", "emergency", "urgent"] },
  { emoji: "❌", keywords: ["x", "no", "error", "cancel"] },
  { emoji: "➕", keywords: ["plus", "add", "new"] },
  { emoji: "➖", keywords: ["minus", "remove", "subtract"] },
  { emoji: "🔁", keywords: ["repeat", "sync", "loop", "cycle"] },
  { emoji: "🔄", keywords: ["refresh", "reload", "sync"] },
  { emoji: "🛫", keywords: ["departure", "flight", "takeoff", "travel"] },
  { emoji: "🛬", keywords: ["arrival", "flight", "land", "travel"] },
] as const;

/** Flat emoji list derived from the searchable catalog. */
export const EMOJI_PRESETS = EMOJI_CATALOG.map((entry) => entry.emoji);

export function normalizeEmojiInput(value: string | null | undefined): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > MAX_EMOJI_LENGTH || /\s/.test(trimmed)) return null;

  const graphemes = [
    ...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(trimmed),
  ];
  if (graphemes.length !== 1) return null;
  return trimmed;
}

/** Filter the catalog by keyword or exact emoji; empty query returns all. */
export function filterEmojiCatalog(
  query: string,
  catalog: readonly EmojiCatalogEntry[] = EMOJI_CATALOG
): EmojiCatalogEntry[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [...catalog];

  const asEmoji = normalizeEmojiInput(query);
  if (asEmoji) {
    const exact = catalog.filter((entry) => entry.emoji === asEmoji);
    return exact.length > 0 ? exact : [{ emoji: asEmoji, keywords: [] }];
  }

  return catalog.filter((entry) => {
    if (entry.emoji.includes(normalized)) return true;
    return entry.keywords.some((keyword) => keyword.includes(normalized));
  });
}

export function withEntityEmoji(
  emoji: string | null | undefined,
  title: string
): string {
  const stored = resolveStoredEmoji(emoji);
  return stored ? `${stored} ${title}` : title;
}
