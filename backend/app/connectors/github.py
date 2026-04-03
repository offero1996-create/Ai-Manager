import asyncio
import logging
import httpx
from typing import Any
from app.config import get_settings

settings = get_settings()
logger = logging.getLogger(__name__)

_RETRY_ATTEMPTS = 3
_RETRY_BACKOFF = [1.0, 2.0, 4.0]  # seconds


class GitHubAPIError(Exception):
    def __init__(self, status_code: int, message: str):
        self.status_code = status_code
        super().__init__(f"GitHub API {status_code}: {message}")


class GitHubConnector:
    def __init__(self, token: str | None = None):
        self.token = token or settings.github_token
        self.base_url = settings.github_api_url
        self.headers = {
            "Authorization": f"Bearer {self.token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        }

    async def _get(self, path: str, params: dict | None = None) -> Any:
        url = f"{self.base_url}{path}"
        last_exc: Exception | None = None

        for attempt, wait in enumerate(zip(range(_RETRY_ATTEMPTS), _RETRY_BACKOFF)):
            _, backoff = wait
            async with httpx.AsyncClient(timeout=30.0) as client:
                try:
                    response = await client.get(url, headers=self.headers, params=params)
                except httpx.TransportError as exc:
                    last_exc = exc
                    logger.warning("GitHub transport error on %s (attempt %d): %s", path, attempt + 1, exc)
                    await asyncio.sleep(backoff)
                    continue

                if response.status_code == 429 or response.status_code == 403:
                    retry_after = float(response.headers.get("Retry-After", backoff))
                    reset_at = response.headers.get("X-RateLimit-Reset")
                    logger.warning(
                        "GitHub rate limit hit on %s. Waiting %.1fs (reset: %s)",
                        path, retry_after, reset_at,
                    )
                    await asyncio.sleep(retry_after)
                    last_exc = GitHubAPIError(response.status_code, "Rate limited")
                    continue

                if response.status_code >= 500:
                    last_exc = GitHubAPIError(response.status_code, response.text[:200])
                    logger.warning("GitHub server error %d on %s (attempt %d)", response.status_code, path, attempt + 1)
                    await asyncio.sleep(backoff)
                    continue

                try:
                    response.raise_for_status()
                except httpx.HTTPStatusError as exc:
                    raise GitHubAPIError(response.status_code, response.text[:200]) from exc

                return response.json()

        raise last_exc or GitHubAPIError(0, f"All {_RETRY_ATTEMPTS} attempts failed for {path}")

    async def get_repo(self, owner: str, repo: str) -> dict:
        return await self._get(f"/repos/{owner}/{repo}")

    async def get_issues(self, owner: str, repo: str, state: str = "all", per_page: int = 100) -> list[dict]:
        return await self._get(
            f"/repos/{owner}/{repo}/issues",
            params={"state": state, "per_page": per_page, "type": "issue"},
        )

    async def get_pull_requests(self, owner: str, repo: str, state: str = "all", per_page: int = 100) -> list[dict]:
        return await self._get(
            f"/repos/{owner}/{repo}/pulls",
            params={"state": state, "per_page": per_page},
        )

    async def get_commits(self, owner: str, repo: str, per_page: int = 100) -> list[dict]:
        return await self._get(
            f"/repos/{owner}/{repo}/commits",
            params={"per_page": per_page},
        )

    async def get_workflow_runs(self, owner: str, repo: str, per_page: int = 50) -> dict:
        return await self._get(
            f"/repos/{owner}/{repo}/actions/runs",
            params={"per_page": per_page},
        )

    async def get_contributors(self, owner: str, repo: str) -> list[dict]:
        return await self._get(f"/repos/{owner}/{repo}/contributors")

    async def get_milestones(self, owner: str, repo: str, state: str = "all") -> list[dict]:
        return await self._get(
            f"/repos/{owner}/{repo}/milestones",
            params={"state": state},
        )

    async def get_full_project_data(self, owner: str, repo: str) -> dict:
        """Fetch all relevant project data concurrently."""
        results = await asyncio.gather(
            self.get_repo(owner, repo),
            self.get_issues(owner, repo, state="all"),
            self.get_pull_requests(owner, repo, state="all"),
            self.get_commits(owner, repo),
            self.get_workflow_runs(owner, repo),
            self.get_contributors(owner, repo),
            self.get_milestones(owner, repo),
            return_exceptions=True,
        )

        repo_info, issues, prs, commits, workflow_runs, contributors, milestones = results

        def safe(result: Any, fallback: Any) -> Any:
            if isinstance(result, Exception):
                logger.warning("GitHub fetch partial failure: %s", result)
                return fallback
            return result

        all_issues = safe(issues, [])
        open_issues = [i for i in all_issues if i.get("state") == "open" and "pull_request" not in i]
        closed_issues = [i for i in all_issues if i.get("state") == "closed" and "pull_request" not in i]
        open_prs = [p for p in safe(prs, []) if p.get("state") == "open"]

        runs_data = safe(workflow_runs, {})
        all_runs = runs_data.get("workflow_runs", []) if isinstance(runs_data, dict) else []
        successful_runs = [r for r in all_runs if r.get("conclusion") == "success"]
        failed_runs = [r for r in all_runs if r.get("conclusion") == "failure"]
        deployment_success_rate = (
            round(len(successful_runs) / len(all_runs) * 100, 1) if all_runs else 0
        )

        bug_issues = [
            i for i in all_issues
            if any(
                label.get("name", "").lower() in {"bug", "defect", "error"}
                for label in i.get("labels", [])
            )
        ]

        return {
            "repo": safe(repo_info, {}),
            "stats": {
                "open_issues": len(open_issues),
                "closed_issues": len(closed_issues),
                "open_prs": len(open_prs),
                "total_commits": len(safe(commits, [])),
                "deployment_success_rate": deployment_success_rate,
                "total_workflow_runs": len(all_runs),
                "successful_runs": len(successful_runs),
                "failed_runs": len(failed_runs),
                "contributors_count": len(safe(contributors, [])),
                "bug_count": len(bug_issues),
                "open_milestones": len([m for m in safe(milestones, []) if m.get("state") == "open"]),
            },
            "recent_commits": safe(commits, [])[:10],
            "recent_runs": all_runs[:10],
            "contributors": safe(contributors, [])[:10],
            "open_issues_list": open_issues[:20],
            "bug_issues": bug_issues[:20],
            "milestones": safe(milestones, []),
        }
