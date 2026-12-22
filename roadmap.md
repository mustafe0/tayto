# Tayto migration
# External hosting
- [x] Fix external logo and saved sample URLs without changing their source pointers.
- [x] Add Vercel and Firebase App Hosting configuration and downloadable environment instructions.
- [x] Verify both production presets, Vercel duration settings, Firebase output bundle, 78 tests and saved playback in preview and a standalone production server.
- [ ] Confirm redeployed Vercel/Firebase speech after the owner supplies credentials in those services.
# Integrated speaking styles
- [x] Add seven expressive styles and language/delivery controls in the existing Tayto design.
- [x] Add two named speakers, saved previews and sequential dialogue audio without changing speaker assignments.
- [x] Remove the previously requested AI label/icon and empty-editor hint.
- [x] Test all style instructions in Somali/English, dialogue sequencing, WAV output, and desktop/mobile interactions.
- [x] Make every style select matching delivery defaults; verify angry speech is genuinely expressive rather than a label only.
# Voice repair
- [x] Diagnose Google quota failures; reuse existing signature voices and avoid preparation on selection.
- [x] Combine all voices into one list with saved preview controls.
- [x] Save and verify playback for all 12 voices on mobile and desktop; six signature previews are Google's existing English samples.
- [x] Verify successful new speech for all six signature voices with concise style guidance and automatic connection failover.
- [x] Generate the supplied ‘QISO JACEYL OO XANUUN BADAN’ passage verbatim for Sagal in Storytelling on mobile.
# Voice introductions
- [x] Rename the feminine Dayax voice to Ubax without changing its voice identity.
- [ ] Replace the six existing English signature previews with Somali introductions when Google permits synthesis.
- [x] Add instant sample playback without generating speech on click and verify desktop/mobile playback.

- [x] Recreate the complete speech studio and preserve the supplied design and logo.
- [x] Preserve Gemini synthesis, signature creation/reuse/deletion, temporary audio and tab-only keys.
- [x] Run core tests and verify desktop/mobile interactions, download, and provider errors using simulated Google responses.
- [x] Record live Google verification as pending if no real user key is available.
- [x] Verify real Google synthesis and WAV download with the securely saved owner key; visitor deletion is intentionally unavailable for shared owner resources.

# Private Gemini connection
- [x] Move Google requests to private server functions with the saved owner key.
- [x] Remove visitor key entry and connection messages.
- [x] Verify real synthesis and test validation; prevent visitors deleting shared Google voices.

- [x] Verify all six signature voices exist in Google; reuse tested without duplicate creation or sample retrieval.
