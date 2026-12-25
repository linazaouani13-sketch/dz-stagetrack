# Sequence Diagram: GitHub profile enrichment with cache

```mermaid
sequenceDiagram
    actor S as Student
    participant F as Frontend
    participant B as Backend API
    participant DB as PostgreSQL
    participant G as GitHub API

    S->>F: Click "Refresh GitHub data"
    F->>B: POST /students/me/github/refresh (JWT)
    B->>DB: Load profile and GithubCache
    alt no github_username
        B-->>F: 409 Conflict
    else cache valid and fresh
        B-->>F: 200 cached data (stale=false)
    else cache missing, stale or other username
        B->>G: GET /users/{username}/repos (timeout 5s)
        alt GitHub answers 200
            B->>DB: Upsert GithubCache
            B-->>F: 200 fresh data (stale=false)
        else user not found (404)
            B-->>F: 404 Not Found
        else timeout, error or rate limit
            alt old cache exists for this username
                B-->>F: 200 old data (stale=true)
            else no cache
                B-->>F: 503 Service Unavailable
            end
        end
    end
    F-->>S: Show repositories and languages, or a clear message
```
