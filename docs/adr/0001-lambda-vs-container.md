# ADR 0001: Lambda vs. Containers for Backend

## Status
Accepted

## Context
NETRA AI requires a backend to receive intermittent, batch-synced attendance records from offline mobile devices. We must choose an AWS deployment strategy that balances cost (especially for a hackathon/startup context) with scalability.

## Decision
We will deploy the FastAPI backend using **AWS Lambda + API Gateway (HTTP APIs)** via AWS SAM, rather than using ECS/Fargate containers.

## Rationale
1.  **Cost:** Lambda provides 1M free requests per month perpetually. For sporadic sync bursts from field sites, this is essentially free. Fargate requires a baseline cost for always-on containers.
2.  **Scale-to-Zero:** Since attendance syncs often happen at the end of shifts, the backend will be idle for long periods. Lambda scales to zero automatically.
3.  **HTTP API:** We specifically choose API Gateway HTTP APIs over REST APIs as they are significantly cheaper and support the required JWT/Signature proxy integrations easily.

## Consequences
*   We must ensure the FastAPI application has a fast cold-start time (avoid heavy ML imports in the backend API layer).
*   We need to use `Mangum` to wrap the FastAPI app for Lambda compatibility.
