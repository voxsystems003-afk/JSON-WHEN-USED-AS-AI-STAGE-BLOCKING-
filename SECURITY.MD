# Security Policy

## Supported Versions

This repository contains a JSON schema and structural templates for AI stage blocking. We actively maintain the current schema version.

| Version | Supported          |
| ------- | ------------------ |
| 1.0.x   | :white_check_mark: |
| < 1.0   | :x:                |

## What Constitutes a Vulnerability Here?

Because this repository deals with structural data parsing and AI interaction, we define two specific threat vectors:

1. **Code Execution (Standard Web):** If rendering a `.json` file from this schema into a web UI (like an HTML scene card) allows for Cross-Site Scripting (XSS) or script injection via the `dialogue` or `description` fields, that is a critical vulnerability.
2. **Schema Escapes (AI-Specific):** If a malicious `who`/`whom` block causes an LLM to break character to execute system commands or leak internal prompts, that is an AI-level vulnerability. 

*Note: If the AI just acts weird or breaks its role because you fed it a confusing `how` medium, that is not a vulnerability. That is just bad directing.*

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

Instead, please send an email to [INSERT YOUR EMAIL HERE] or open a draft security advisory in the "Security" tab of this repository.

Please include:
- The exact JSON payload used.
- The model or rendering engine used (e.g., Chrome, Safari, GPT-4, Claude 3.5).
- A description of the expected vs. actual behavior.

You can expect an update on your report within 48 hours. If the vulnerability is accepted, we will patch the schema or the documentation and credit you (if desired) in the release notes.
