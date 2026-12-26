const GITHUB_GRAPHQL_URL = "https://api.github.com/graphql";

const PROFILE_QUERY = `
query ($login: String!) {
  user(login: $login) {
    pinnedItems(first: 6, types: REPOSITORY) {
      nodes {
        ... on Repository {
          name
          description
          url
          homepageUrl
          stargazerCount
          diskUsage
          isFork
          isArchived
          primaryLanguage { name }
        }
      }
    }
    repositories(
      first: 24
      ownerAffiliations: OWNER
      privacy: PUBLIC
      isFork: false
      orderBy: { field: PUSHED_AT, direction: DESC }
    ) {
      nodes {
        name
        description
        url
        homepageUrl
        stargazerCount
        diskUsage
        isFork
        isArchived
        primaryLanguage { name }
      }
    }
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            contributionCount
            date
          }
        }
      }
    }
  }
}
`;

export function selectProjects(pinnedNodes, recentNodes, handle, max = 4) {
  const exclude = new Set([handle.toLowerCase()]);
  const seen = new Set();
  const out = [];

  for (const list of [pinnedNodes || [], recentNodes || []]) {
    for (const repo of list) {
      if (!repo || !repo.name || repo.isFork || repo.isArchived) continue;
      const key = repo.name.toLowerCase();
      if (exclude.has(key) || seen.has(key)) continue;
      seen.add(key);
      out.push({
        name: repo.name,
        description:
          repo.description || "Built with care and published on GitHub.",
        url: repo.url,
        stars: Number(repo.stargazerCount ?? 0),
        language: repo.primaryLanguage?.name || "Code",
      });
      if (out.length >= max) return out;
    }
  }
  return out;
}

export async function fetchGitHubProfileData(handle, token, fetchImpl = fetch) {
  if (!token) {
    throw new Error("GITHUB_TOKEN not set");
  }

  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetchImpl(GITHUB_GRAPHQL_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "User-Agent": "vedant-dusane-profile-readme",
        },
        body: JSON.stringify({
          query: PROFILE_QUERY,
          variables: { login: handle },
        }),
      });

      if (res.status >= 500 && attempt === 0) {
        await new Promise((r) => setTimeout(r, 1000));
        continue;
      }
      if (!res.ok) {
        throw new Error(`GitHub GraphQL HTTP ${res.status}`);
      }
      const json = await res.json();
      if (json.errors?.length) {
        throw new Error(`GitHub GraphQL error: ${json.errors[0].message}`);
      }
      const user = json.data?.user;
      if (!user) throw new Error("GitHub GraphQL returned empty user");
      return user;
    } catch (err) {
      lastErr = err;
      if (attempt === 0) continue;
    }
  }
  throw lastErr || new Error("GitHub GraphQL failed");
}
