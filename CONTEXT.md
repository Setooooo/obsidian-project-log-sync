# Project Log Sync Context

## Daily Note Grammar

The module that parses Daily Note Markdown into time blocks, project markers, legacy project headings, duplicate-heading errors, and line metadata. It owns the rules for turning Daily Note text into projections used by sync and assignment workflows.

## Project Log Entry

A projection of Daily Note Grammar for project-log sync. It contains the Daily Note time, normalized projects, Obsidian embed target, and alias used to generate managed project-log embeds.

## Assignment Entry

A projection of Daily Note Grammar for the assignment panel. It contains editable projects, body preview text, legacy status, and line metadata required to apply assignments back to the original Daily Note without rewriting unrelated body text.

## Assignment Commit

The module that owns the assignment panel commit transaction. It checks for external Daily Note changes, applies Assignment Entry edits back to the Daily Note, produces the preview projection, and runs project-log sync from the committed Daily Note content.

## Project Log Sync Preview Projection

The module that turns a Project Log Sync preview into confirmation language. It owns summary counts, confirmability, disabled reasons, and rendered sections so command sync, Assignment Commit, and preview rendering do not need to know the ProjectLogSyncReport field layout.
