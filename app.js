const PACKS_MANIFEST = "packs/packs.json";
const VERSION_DATA = [
  {version:"26.4", format:129},
  {version:"26.3", format:121},
  {version:"26.2", format:[107,1]},
  {version:"26.1.2", format:[101,1]},
  {version:"26.1", format:101},
  {version:"1.21.11", format:[94,1]},
  {version:"1.21.10", format:88},
  {version:"1.21.9", format:88},
  {version:"1.21.8", format:81},
  {version:"1.21.7", format:81},
  {version:"1.21.6", format:80},
  {version:"1.21.5", format:71},
  {version:"1.21.4", format:61},
  {version:"1.21.3", format:57},
  {version:"1.21.2", format:57},
  {version:"1.21.1", format:48},
  {version:"1.21", format:48},
  {version:"1.20.6", format:41},
  {version:"1.20.5", format:41},
  {version:"1.20.4", format:26},
  {version:"1.20.3", format:26},
  {version:"1.20.2", format:18},
  {version:"1.20.1", format:15},
  {version:"1.20", format:15},
  {version:"1.19.4", format:12},
  {version:"1.19.3", format:11},
  {version:"1.19.2", format:10},
  {version:"1.19.1", format:10},
  {version:"1.19", format:10},
  {version:"1.18.2", format:9},
  {version:"1.18.1", format:8},
  {version:"1.18", format:8}
];

const packGrid = document.getElementById("packGrid");
const selectedList = document.getElementById("selectedList");
const statusEl = document.getElementById("status");
const buildButton = document.getElementById("buildButton");
const searchInput = document.getElementById("searchInput");
const versionSelect = document.getElementById("versionSelect");
let packs = [];
let selectedIds = [];
let activeFilter = "all";
let loading = true;

function setStatus(message, type = "") {
  statusEl.textContent = message;
  statusEl.className = "status " + type;
}
function selectedPacks() {
  return selectedIds.map(id => packs.find(pack => pack.id === id)).filter(Boolean);
}
function compareVersions(a, b) {
  const aa = String(a).split(".").map(Number);
  const bb = String(b).split(".").map(Number);
  for (let i = 0; i < Math.max(aa.length, bb.length); i++) {
    const diff = (aa[i] || 0) - (bb[i] || 0);
    if (diff) return diff;
  }
  return 0;
}
function currentVersion() { return versionSelect.value || "26.4"; }
function isCompatible(pack) {
  const version = currentVersion();
  if (pack.minVersion && compareVersions(version, pack.minVersion) < 0) return false;
  if (pack.maxVersion && compareVersions(version, pack.maxVersion) > 0) return false;
  return true;
}
function versionFormat(version) {
  const match = VERSION_DATA.find(item => item.version === version);
  return match ? match.format : null;
}
function packArt(pack, className = "pack-art") {
  if (pack.imageUrl) {
    const img = document.createElement("img");
    img.className = className;
    img.src = pack.imageUrl;
    img.alt = `${pack.name} pack icon`;
    img.onerror = () => { img.replaceWith(makeFallbackArt(className)); };
    return img;
  }
  return makeFallbackArt(className);
}
function makeFallbackArt(className) {
  const art = document.createElement("div");
  art.className = className + " fallback-art";
  art.textContent = "▦";
  return art;
}
function visiblePacks() {
  const query = searchInput.value.trim().toLowerCase();
  return packs.filter(pack => {
    if (!isCompatible(pack)) return false;
    if (activeFilter === "selected" && !selectedIds.includes(pack.id)) return false;
    const haystack = [pack.name, pack.description, pack.category].join(" ").toLowerCase();
    return haystack.includes(query);
  });
}
function render() {
  const visible = visiblePacks();
  const compatibleCount = packs.filter(isCompatible).length;
  document.getElementById("libraryCount").textContent = `${visible.length} of ${compatibleCount} packs`;
  packGrid.replaceChildren();
  if (loading) {
    packGrid.innerHTML = '<div class="empty-library"><div class="empty-icon">▦</div><strong>Loading Rabbit Tweaks…</strong></div>';
  } else if (!visible.length) {
    const empty = document.createElement("div");
    empty.className = "empty-library";
    const icon = document.createElement("div"); icon.className = "empty-icon"; icon.textContent = "⌕";
    const title = document.createElement("strong");
    const message = document.createElement("p");
    if (packs.length && compatibleCount === 0) {
      title.textContent = "No compatible packs";
      message.textContent = `There are no packs marked compatible with Minecraft ${currentVersion()}. Try another version.`;
    } else {
      title.textContent = activeFilter === "selected" ? "No selected packs" : "No packs found";
      message.textContent = activeFilter === "selected" ? "Choose a pack from All Packs to add it here." : "Try another search term.";
    }
    empty.append(icon, title, message);
    packGrid.append(empty);
  } else {
    visible.forEach(pack => {
      const card = document.createElement("article"); card.className = "pack-card";
      const top = document.createElement("div"); top.className = "pack-card-top"; top.append(packArt(pack));
      const body = document.createElement("div"); body.className = "pack-card-body";
      const title = document.createElement("h3"); title.className = "pack-card-title"; title.textContent = pack.name;
      const description = document.createElement("p"); description.className = "pack-description"; description.textContent = pack.description || "No description provided.";
      const meta = document.createElement("div"); meta.className = "pack-meta-row";
      const category = document.createElement("span"); category.className = "category-tag"; category.textContent = pack.category || "Miscellaneous";
      meta.append(category);
      const actions = document.createElement("div"); actions.className = "pack-card-actions";
      const button = document.createElement("button"); button.className = "select-pack";
      const isSelected = selectedIds.includes(pack.id); button.classList.toggle("selected", isSelected);
      button.textContent = isSelected ? "Added ✓" : "Add +";
      button.onclick = () => togglePack(pack.id);
      actions.append(button);
      body.append(title, description, meta, actions); card.append(top, body); packGrid.append(card);
    });
  }
  renderSelected();
  buildButton.disabled = selectedPacks().length === 0 || loading;
}
function renderSelected() {
  const chosen = selectedPacks();
  document.getElementById("selectedCountLabel").textContent = `${chosen.length} pack${chosen.length === 1 ? "" : "s"}`;
  selectedList.replaceChildren();
  if (!chosen.length) {
    const empty = document.createElement("div"); empty.className = "selected-empty"; empty.textContent = "Your selected packs will appear here."; selectedList.append(empty);
  } else {
    chosen.forEach(pack => {
      const row = document.createElement("div"); row.className = "selected-row";
      row.append(packArt(pack, "mini-art"));
      const info = document.createElement("span"); info.className = "selected-info";
      const name = document.createElement("strong"); name.textContent = pack.name;
      const meta = document.createElement("small"); meta.textContent = pack.category || "Datapack";
      info.append(name, meta);
      const remove = document.createElement("button"); remove.className = "remove-selected"; remove.textContent = "×"; remove.title = "Remove from selection";
      remove.onclick = () => togglePack(pack.id);
      row.append(info, remove); selectedList.append(row);
    });
  }
}
function togglePack(id) {
  const pack = packs.find(item => item.id === id);
  if (!pack || !isCompatible(pack)) return;
  selectedIds = selectedIds.includes(id) ? selectedIds.filter(item => item !== id) : [...selectedIds, id];
  render();
}
async function loadPackIcon(pack) {
  try {
    const response = await fetch(`packs/${encodeURIComponent(pack.file)}`);
    if (!response.ok) throw new Error(`Could not load ${pack.file}`);
    const zip = await JSZip.loadAsync(await response.arrayBuffer());
    const iconEntry = Object.values(zip.files).find(entry => !entry.dir && /(^|\/)pack\.png$/i.test(entry.name));
    if (iconEntry) {
      const blob = await iconEntry.async("blob");
      pack.imageUrl = URL.createObjectURL(blob);
    }
    pack.zip = zip;
  } catch (error) {
    console.warn(`Could not read pack ${pack.name}:`, error);
    pack.loadError = error.message;
  }
}
async function loadLibrary() {
  try {
    const response = await fetch(PACKS_MANIFEST, { cache: "no-store" });
    if (!response.ok) throw new Error(`packs/packs.json returned ${response.status}`);
    const manifest = await response.json();
    if (!Array.isArray(manifest)) throw new Error("The pack manifest must be a JSON array.");
    packs = manifest.map((pack, index) => ({
      id: String(pack.id || `pack-${index + 1}`),
      name: String(pack.name || pack.id || `Pack ${index + 1}`),
      description: String(pack.description || ""),
      category: String(pack.category || "Miscellaneous"),
      file: String(pack.file || ""),
      minVersion: pack.minVersion ? String(pack.minVersion) : "",
      maxVersion: pack.maxVersion ? String(pack.maxVersion) : "",
      compatibility: String(pack.compatibility || "Java Edition")
    }));
    await Promise.all(packs.map(loadPackIcon));
    loading = false;
    const unavailable = packs.filter(pack => !pack.zip).length;
    if (unavailable) setStatus(`${unavailable} pack file(s) could not be loaded. Check the file names in packs/packs.json.`, "error");
    else setStatus("Pack library ready. Choose your tweaks.");
    render();
  } catch (error) {
    loading = false;
    packGrid.innerHTML = '<div class="empty-library"><div class="empty-icon">!</div><strong>Could not load the pack library</strong><p>Check that packs/packs.json exists and run Rabbit Tweaks through a local web server.</p></div>';
    setStatus(error.message || "Could not load packs.", "error");
  }
}

VERSION_DATA.forEach(item => {
  const option = document.createElement("option"); option.value = item.version; option.textContent = item.version;
  if (item.version === "26.4") option.selected = true;
  versionSelect.append(option);
});
versionSelect.onchange = () => {
  const removed = selectedPacks().filter(pack => !isCompatible(pack));
  if (removed.length) {
    selectedIds = selectedIds.filter(id => !removed.some(pack => pack.id === id));
    setStatus(`Removed ${removed.length} incompatible selected pack(s) for Minecraft ${currentVersion()}.`);
  }
  render();
};
searchInput.oninput = render;
document.querySelectorAll("[data-filter]").forEach(button => {
  button.onclick = () => {
    activeFilter = button.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach(item => item.classList.toggle("active", item.dataset.filter === activeFilter));
    render();
  };
});
document.getElementById("clearSelection").onclick = () => { selectedIds = []; render(); };
document.getElementById("menuButton").onclick = () => document.getElementById("leftNav").classList.toggle("mobile-open");

function formatForMcmeta(format) { return Array.isArray(format) ? format : format; }
function createPackMetadata(name, version) {
  const format = formatForMcmeta(versionFormat(version));
  if (format == null) throw new Error(`No datapack format is configured for Minecraft ${version}.`);
  const pack = { description: name };
  if (compareVersions(version, "1.21.9") >= 0) {
    pack.min_format = format;
    pack.max_format = format;
  } else {
    pack.pack_format = Array.isArray(format) ? format[0] : format;
  }
  return { pack };
}

buildButton.onclick = async () => {
  const chosen = selectedPacks().filter(pack => isCompatible(pack));
  if (!chosen.length) return;
  if (chosen.some(pack => !pack.zip)) {
    setStatus("One or more selected pack ZIPs could not be loaded. Check packs/packs.json.", "error");
    return;
  }
  buildButton.disabled = true;
  setStatus("Combining datapack files…");
  try {
    const output = new JSZip();
    const files = new Map();
    let combinedIcon = null;
    for (const pack of chosen) {
      for (const entry of Object.values(pack.zip.files)) {
        if (entry.dir) continue;
        const path = entry.name.replace(/^\/+/, "");
        if (path.toLowerCase() === "pack.png" || path.toLowerCase().endsWith("/pack.png")) {
          if (!combinedIcon) combinedIcon = entry;
          continue;
        }
        if (path.toLowerCase() === "pack.mcmeta") continue;
        if (!files.has(path) || document.getElementById("conflictMode").value === "later") {
          files.set(path, { entry, source: pack.name });
        }
      }
    }
    for (const [path, item] of files) output.file(path, await item.entry.async("uint8array"));
    if (combinedIcon) output.file("pack.png", await combinedIcon.async("uint8array"));
    const requestedName = document.getElementById("packName").value.trim() || "Rabbit Tweaks";
    output.file("pack.mcmeta", JSON.stringify(createPackMetadata(requestedName, currentVersion()), null, 2));
    const blob = await output.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = requestedName.replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, "_") + ".zip";
    document.body.append(anchor); anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    setStatus(`Built ${requestedName}.zip with ${files.size} merged data files for Minecraft ${currentVersion()}.`, "success");
  } catch (error) {
    console.error(error);
    setStatus(`Could not build the datapack: ${error.message || "Unknown error"}`, "error");
  } finally {
    buildButton.disabled = selectedPacks().length === 0;
  }
};

loadLibrary();
