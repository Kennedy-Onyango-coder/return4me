# Image storage and delivery

Every application image upload passes through `uploadBase64Image()` in
`src/services/storage.ts`. That service validates the file signature and decoded
size, then calls the single Sharp-based optimizer before writing any object to
Backblaze. Upload routes must not write raw image bytes directly to the bucket.

## Output contract

- Stored objects are WebP, regardless of whether the accepted source was JPEG,
  PNG, GIF or WebP.
- EXIF and other source metadata are not copied to the output. Auto-orientation
  is applied before resize, so camera rotation does not depend on browser support.
- The image is constrained by a maximum pixel count before decoding to reduce
  decompression-bomb risk.
- Ordinary photographs are limited to 1920px on the longest side, encoded at
  WebP quality 83.
- Sensitive previews are limited to 1400px and quality 80. They must already
  have passed through the existing privacy-safe blur/placeholder process.
- National ID and claimant ID-proof evidence use a separate 2800px / quality 96
  profile to preserve fine printed text. These objects remain in private storage
  and are only exposed through the existing authorised, expiring preview paths.
- Objects carry a private one-hour cache policy, aligned with the signed URL
  lifetime. No public-read ACL is added.

## Upload paths covered

The central storage service is used for agent shop and ID photographs, finder
item photographs and sensitive previews, claimant ID proofs, dispute evidence,
and agent handover evidence. A source-contract test pins these call sites to the
same optimization boundary.

## Operational safeguards

A failed decode or unsupported signature fails the upload; the original bytes
are never stored as a fallback. The storage helper continues to fail closed in
production when Backblaze configuration is missing. Identity evidence is not
sent to the Agent Hub self-profile DTO, and Admin previews remain on-demand and
authorised.

## Performance measurement

The optimized output format and dimension ceilings are covered by automated
tests. Before production release, compare representative original and optimized
files and run mobile Lighthouse/Web Vitals measurements on a throttled connection.
Record LCP, image transfer bytes, CLS and TTFB; do not report benchmark numbers
until measured against the deployed environment.
