# Delta 3: Admin console redesign, claimant dashboard, dark mode

Copy over `design/return4me-design-handoff/` WITHOUT touching `tools/parity.config.mjs`.
- Replaces: mockup-source AdminOps, Claimant, DarkMode; reference jsx/html for those boards; styles/pages/admin-sections.css and dark-mode.css; NEW_SCREENS.md, GAP_AUDIT.md, CLINE_PROMPT_NEW_SCREENS.md.
- New state: AdminOps--overview (29 AdminOps states total). Delete any old Claimant--found reference files and its parity entry: the "Items you found" tab is gone.
- Re-read `reference/states.json` from the full pack and merge the AdminOps and DarkMode entries.
