# Compliance Notes

This document captures the current trust and compliance posture for MOU-Guru.

## Data Residency

The app should be deployed in a region that matches the data residency requirements of the target organization. If a global-edge platform is used, the deployment and documentation should explicitly describe cross-border handling and retention safeguards.

## Audit Logging

Every meaningful user action should be recorded in an immutable audit trail, including view, edit, create, sign, download, and administrative actions.

Recommended audit fields:

- `user_id`
- `action`
- `timestamp`
- `ip_address`
- `user_agent`
- `entity_type`
- `entity_id`

## Encryption

- Use HTTPS for all traffic.
- Keep database storage encrypted at rest through the provider.
- Encrypt highly sensitive fields before persisting them when required by policy.

## AI Usage

- Prefer local rule-based parsing before sending data to an external model.
- Only escalate complex clauses to an API model when the local path is insufficient.
- Log model usage for cost and accountability review.

## Offline And Low-Bandwidth Support

- Prioritize read-heavy screens for caching.
- Keep the UI usable on slow links.
- Avoid blocking the main request path with long-running AI or reminder tasks.

## External Integrations

- Payment or billing integrations should be isolated behind service modules.
- Any future mobile-money or webhook support should be documented with signature verification and retry behavior.
