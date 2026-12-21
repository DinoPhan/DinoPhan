import { mkdir, writeFile } from 'node:fs/promises';
import { readFile } from 'node:fs/promises';

const config = JSON.parse(await readFile(new URL('./config.json', import.meta.url), 'utf8'));
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('GITHUB_TOKEN is not set. Skipping GitHub data fetch; renderer will use clearly labelled sample data.');
  process.exit(0);
}

const query = `
query($login: String!) {
  user(login: $login) {
    login name followers { totalCount }
    contributionsCollection {
      contributionCalendar {
        totalContributions weeks { contributionDays { date contributionCount contributionLevel } }
      }
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      totalRepositoryContributions
    }
    repositories(ownerAffiliations: OWNER, first: 100, privacy: PUBLIC, orderBy: {field: UPDATED_AT, direction: DESC}) {
      totalCount nodes { name description url stargazerCount primaryLanguage { name color }
        languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
          edges { size node { name color } }
        }
        defaultBranchRef { target { ... on Commit { history(first: 100) { totalCount } } } }
      }
    }
    pullRequests(first: 100, states: [OPEN, CLOSED, MERGED]) { totalCount }
    issues(first: 100, states: [OPEN, CLOSED]) { totalCount }
    starredRepositories(first: 100) { totalCount }
  }
}`;
const response = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'DinoPhan-Profile-Cards' },
  body: JSON.stringify({ query, variables: { login: config.githubUsername } })
});
if (!response.ok) throw new Error(`GitHub GraphQL HTTP ${response.status}: ${await response.text()}`);
const payload = await response.json();
if (payload.errors?.length) throw new Error(payload.errors.map(e => e.message).join('; '));
const user = payload.data.user;
if (!user) throw new Error(`GitHub user not found: ${config.githubUsername}`);

const repos = user.repositories.nodes;
const commits = repos.reduce((sum, repo) => sum + (repo.defaultBranchRef?.target?.history?.totalCount || 0), 0);
const languageSizes = {};
for (const repo of repos) for (const edge of repo.languages.edges) {
  languageSizes[edge.node.name] = (languageSizes[edge.node.name] || 0) + edge.size;
}
const days = user.contributionsCollection.contributionCalendar.weeks.flatMap(w => w.contributionDays);
const streaks = [];
let run = [];
for (const day of days) {
  if (day.contributionCount > 0) run.push(day);
  else if (run.length) { streaks.push(run); run = []; }
}
if (run.length) streaks.push(run);
const longest = streaks.sort((a,b) => b.length-a.length)[0] || [];
let currentStreak = 0;
for (let i = days.length - 1; i >= 0 && days[i].contributionCount > 0; i--) currentStreak++;
const data = {
  fetchedAt: new Date().toISOString(), sample: false,
  followers: user.followers.totalCount, commits,
  pullRequests: user.pullRequests.totalCount, issues: user.issues.totalCount,
  stars: repos.reduce((sum, repo) => sum + repo.stargazerCount, 0), repos: user.repositories.totalCount,
  contributions: user.contributionsCollection.contributionCalendar.totalContributions,
  currentStreak, longestStreak: longest.length,
  longestStreakStart: longest[0]?.date || null, longestStreakEnd: longest.at(-1)?.date || null,
  days, languages: languageSizes,
  repositories: repos.map(r => ({ name:r.name, description:r.description, url:r.url, stars:r.stargazerCount, language:r.primaryLanguage?.name || 'Other', color:r.primaryLanguage?.color || '#999999' }))
};
await mkdir(new URL('./data/', import.meta.url), { recursive: true });
await writeFile(new URL('./data/github.json', import.meta.url), JSON.stringify(data, null, 2));
console.log(`Saved public GitHub data for ${user.login}.`);
