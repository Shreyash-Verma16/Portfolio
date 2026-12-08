# Security Policy

## Supported Versions

Only the latest state of the `main` branch (and its active production deployment) is maintained and receives security updates.

| Branch / Version | Supported |
| :--- | :--- |
| `main` (latest) | Yes |
| Older commits / forks | No |

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues, pull requests, or discussions.

Use **GitHub Private Vulnerability Reporting** to submit a confidential report:

- [Report a vulnerability via GitHub Security Advisories](https://github.com/Shreyash-Verma16/Portfolio/security/advisories/new)

Please include:
1. A clear description of the vulnerability and potential impact.
2. Steps or a minimal proof-of-concept to reproduce the issue.
3. Affected file paths, endpoints (such as `/api/analytics`), or headers.

## Security Practices

- API credentials (YouTube Data/Analytics API, Meta/Instagram Graph API) are stored only in server-side environment variables and are never committed or exposed to client code.
- Automated secret scanning, push protection, Dependabot alerts, and CodeQL (`security-and-quality`) code scanning are enabled on this repository.
