# Tayto migration
# Voice introductions
- [x] Rename the feminine Dayax voice to Ubax without changing its voice identity.
- [ ] Generate and save short Somali introductions for every available voice now.
- [ ] Add instant sample playback without generating speech on click and verify desktop/mobile playback.

- [x] Recreate the complete speech studio and preserve the supplied design and logo.
- [x] Preserve Gemini synthesis, signature creation/reuse/deletion, temporary audio and tab-only keys.
- [x] Run core tests and verify desktop/mobile interactions, download, and provider errors using simulated Google responses.
- [x] Record live Google verification as pending if no real user key is available.
- [x] Verify real Google synthesis and WAV download with the securely saved owner key; visitor deletion is intentionally unavailable for shared owner resources.

# Private Gemini connection
- [x] Move Google requests to private server functions with the saved owner key.
- [x] Remove visitor key entry and connection messages.
- [x] Verify real synthesis and test validation; prevent visitors deleting shared Google voices.

- [ ] Verify real signature voice creation/reuse — Google rejected Onkod preparation; ordinary speech generation works.
