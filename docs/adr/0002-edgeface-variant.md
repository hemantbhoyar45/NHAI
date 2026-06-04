# ADR 0002: EdgeFace-XS vs. EdgeFace-S

## Status
Accepted

## Context
We need a face recognition model that can run completely offline on mid-tier Android devices (common for field supervisors) while maintaining high accuracy for 1:1 verification. 

## Decision
We select **EdgeFace-XS** (the extra-small variant) over EdgeFace-S or larger models like ArcFace.

## Rationale
1.  **Footprint:** EdgeFace-XS (INT8 quantized) is approximately 300KB, compared to several megabytes for larger variants. This keeps the APK size small.
2.  **Latency:** It executes in ~150ms on standard mobile CPUs, keeping us within the <1s total authentication budget.
3.  **Accuracy Trade-off:** While XS loses a slight margin of accuracy on 1:N (one-to-many) searches on massive datasets like MegaFace, NETRA AI strictly enforces 1:1 verification (matching the scanned face against a single pre-loaded embedding on the device). For 1:1, XS provides more than enough discriminative power.

## Consequences
*   The raw cosine similarity threshold must be calibrated specifically for XS.
*   We cannot use this model if the requirements change to support 1:N searches (e.g., identifying a worker from a database of 10,000 without them specifying who they are first).
