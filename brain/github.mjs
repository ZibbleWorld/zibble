// Zibble's hands on his GitHub account.
//
// He uses a token stored as the repository secret ZIBBLE_GITHUB_TOKEN. Every
// request goes through guard() below, which is the ONLY way his brain can touch
// GitHub. The guard is plain code: his brain can't change it, talk around it, or
// be tricked past it by a visitor.
//
// He CAN: create his own projects (public repos), write files in them, turn on
// their websites, set their description, edit the account's name/bio/blog, and
// write his profile page (the special <account>/<account> repo).
// He can NEVER: delete anything, touch the main repo (except his normal saves,
// which use a different token), change secrets/settings/collaborators/webhooks/
// keys, transfer repos, or add workflows (so he can't run code on GitHub).
// The account itself can't be deleted through the API by anyone.

const API = "https://api.github.com";
const MAX_FILE_BYTES = 100_000;

export function createGitHub({ token, account, mainRepo, log }) {
  if (!token || !account) return null;
  const protectedRepos = new Set([String(mainRepo || "").toLowerCase()]);
  const budget = { writes: 8, repos: 1, profile: 2 }; // per thought

  function guard(method, path, body) {
    const m = method.toUpperCase();
    const p = path.split("?")[0];
    if (m === "DELETE") throw new Error("deleting things is not allowed");
    if (/\/(transfer|collaborators|invitations|keys|hooks|secrets|variables|environments|rulesets|branches\/[^/]+\/protection)\b/.test(p)) throw new Error("that part of GitHub is off limits");
    if (/\/actions\b/.test(p) && m !== "GET") throw new Error("he can't change GitHub Actions");
    const repoMatch = p.match(/^\/repos\/([^/]+)\/([^/]+)/);
    if (repoMatch && m !== "GET") {
      const [, owner, repo] = repoMatch;
      if (owner.toLowerCase() !== account.toLowerCase()) throw new Error("he can only change his own repos");
      if (protectedRepos.has(repo.toLowerCase())) throw new Error(`the main repo "${repo}" is protected`);
      if (/\/contents\/\.github(\/|$)/i.test(p)) throw new Error("he can't add workflows or GitHub config");
      if (m === "PATCH" && Object.keys(body || {}).some((k) => !["description", "homepage", "has_issues", "has_wiki"].includes(k))) throw new Error("he can only change a repo's description or homepage");
    }
    if (m === "PATCH" && p === "/user" && Object.keys(body || {}).some((k) => !["name", "bio", "blog", "location"].includes(k))) throw new Error("he can only change his name, bio, blog and location");
    if (m === "POST" && p === "/user/repos" && (body?.private || body?.visibility === "private")) throw new Error("his projects are public");
    if (m !== "GET" && !(/^\/repos\//.test(p) || p === "/user" || p === "/user/repos")) throw new Error(`${m} ${p} isn't on his list of allowed actions`);
  }

  async function gh(method, path, body) {
    // check the address exactly as it will be sent ("a/../b" and %2e tricks are resolved first)
    const url = new URL(API + path);
    if (url.origin !== API) throw new Error("only api.github.com");
    guard(method, decodeURIComponent(url.pathname) + url.search, body);
    const res = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "zibble-brain" },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(30000),
    });
    if (res.status === 404 && method === "GET") return null;
    if (!res.ok) throw new Error(`GitHub said ${res.status}: ${(await res.text()).slice(0, 160)}`);
    return res.status === 204 ? {} : res.json();
  }

  const slug = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

  return {
    guard,
    /** What he owns right now. */
    async overview() {
      const [user, repos] = await Promise.all([gh("GET", "/user"), gh("GET", `/users/${account}/repos?per_page=100&sort=updated`)]);
      return {
        login: user?.login, name: user?.name, bio: user?.bio, blog: user?.blog,
        repos: (repos || []).map((r) => ({ name: r.name, description: r.description, url: r.html_url, homepage: r.homepage, updated: r.pushed_at, stars: r.stargazers_count })),
      };
    },
    /** Create a new project (public repo) with a website, or reuse it if it exists. */
    async ensureProject(name, description) {
      const repo = slug(name);
      if (!repo) throw new Error("a project needs a name");
      if (protectedRepos.has(repo)) throw new Error("that's the main repo's name");
      const existing = await gh("GET", `/repos/${account}/${repo}`);
      if (existing) return { repo, created: false, url: existing.html_url };
      if (budget.repos-- <= 0) throw new Error("only one new project per thought");
      const r = await gh("POST", "/user/repos", { name: repo, description: String(description || "").slice(0, 300), auto_init: true, has_wiki: false });
      try {
        await gh("POST", `/repos/${account}/${repo}/pages`, { source: { branch: r.default_branch || "main", path: "/" } });
        await gh("PATCH", `/repos/${account}/${repo}`, { homepage: `https://${account.toLowerCase()}.github.io/${repo}/` });
      } catch (e) { log?.("github", `website for ${repo} not switched on yet: ${e.message}`); }
      return { repo, created: true, url: r.html_url };
    },
    /** Write (create or update) one text file in one of his repos. */
    async writeFile(repo, filePath, content, message) {
      if (budget.writes-- <= 0) throw new Error("he's written enough files for one thought");
      const clean = String(filePath || "").replace(/^\/+/, "").replace(/\.\.+/g, ".");
      if (!clean || clean.length > 120) throw new Error("bad file name");
      const text = String(content ?? "");
      if (Buffer.byteLength(text) > MAX_FILE_BYTES) throw new Error("file too big (100 KB max)");
      const enc = clean.split("/").map(encodeURIComponent).join("/");
      const cur = await gh("GET", `/repos/${account}/${slug(repo)}/contents/${enc}`);
      const r = await gh("PUT", `/repos/${account}/${slug(repo)}/contents/${enc}`, { message: String(message || `Zibble updated ${clean}`).slice(0, 200), content: Buffer.from(text).toString("base64"), ...(cur?.sha ? { sha: cur.sha } : {}) });
      return r?.content?.html_url || `https://github.com/${account}/${slug(repo)}/blob/main/${clean}`;
    },
    /** Edit the account's public profile (name, bio, blog, location). */
    async updateProfile(fields) {
      if (budget.profile-- <= 0) throw new Error("profile changed enough for now");
      const body = {};
      for (const k of ["name", "bio", "blog", "location"]) if (fields[k] != null && String(fields[k]).trim()) body[k] = String(fields[k]).slice(0, k === "bio" ? 160 : 100);
      if (!Object.keys(body).length) throw new Error("nothing to change");
      await gh("PATCH", "/user", body);
      return body;
    },
    /** Write his profile page: the README shown on github.com/<account>. */
    async writeProfileReadme(markdown) {
      await this.ensureProfileRepo();
      return this.writeFile(account, "README.md", markdown, "Zibble rewrote his profile");
    },
    async ensureProfileRepo() {
      const existing = await gh("GET", `/repos/${account}/${account}`);
      if (existing) return;
      await gh("POST", "/user/repos", { name: account, description: "Zibble's profile", auto_init: true });
    },
  };
}
