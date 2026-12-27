# Orca Enterprise

This fork keeps Orca's desktop, local CLI, editor, workspaces, and
terminal workflows available. Orca's built-in browser and Node connections are
restricted to loopback. Public sign-in, telemetry, diagnostics upload, app and agent
updates, managed Git remote operations, SSH, cloud relay, and mobile pairing are
disabled. Orca Mobile is unavailable in this edition, including for previously paired
phones. The local Android and iOS emulator tools remain available. Local Git status, diffs, commits, and worktrees still work. Public
integrations and downloads that use Orca's network clients fail under the same policy.

## Approve providers and frameworks before building

Edit [enterprise-build-approvals.ts](../src/shared/enterprise/enterprise-build-approvals.ts)
in the source checkout before building Orca. By default, `providers` is empty
and `frameworks` contains `codex`, `claude` and `pi` (Pi Coding Agent).
Approving a framework and approving its provider account are independent.
Managed Codex and Claude Code chat uses the gateway credential below.
Pi is visible in the approved catalog. Its managed launch requires an enterprise gateway
integration, which is currently available for Codex and Claude Code.

Distribute desktop and standalone Node.js runtime builds from the same allowlist.
The desktop runs its core in Electron's main process. Enterprise disables the
optional Bun executables because their native network APIs bypass the Node.js
socket restrictions.
Changes require rebuilding. Launch environment variables and saved preferences
cannot grant approval. Existing enterprise restrictions still apply to approved
entries, including the restrictions on public sign-in and downloads.

## Configure enterprise chat

Provision Codex and, if needed, Claude Code through your organization's software
distribution. In the desktop app, open **Settings → Agents → Enterprise LLM
gateway** to save the gateway base URL, access token, and model IDs for the
current profile. For Claude Code, configure a Messages-compatible base URL on
the same origin. Quit and reopen Orca to apply the settings. Orca requires OS
credential protection to save the token.

For automated deployments or standalone runtimes, set these variables in the
managed launch environment. Deployment variables take precedence as a group.

| Variable                        | Value                                                                                                                                                                                    |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ORCA_ENTERPRISE_LLM_URL`       | Required. OpenAI Responses-compatible gateway base URL, such as `https://models.corp.example/openai/v1`.                                                                                 |
| `ORCA_ENTERPRISE_LLM_API_KEY`   | Required. Gateway credential supplied by your organization's secret delivery system.                                                                                                     |
| `ORCA_ENTERPRISE_LLM_MODEL`     | Required. Default Codex model ID.                                                                                                                                                        |
| `ORCA_ENTERPRISE_LLM_MODELS`    | Optional. Comma-separated additional model IDs for Codex.                                                                                                                                |
| `ORCA_ENTERPRISE_CLAUDE_URL`    | Optional. Enables Claude Code through an Anthropic Messages-compatible base URL on the same origin, such as `https://models.corp.example/anthropic`. Claude Code appends `/v1/messages`. |
| `ORCA_ENTERPRISE_CLAUDE_MODEL`  | Optional. Default Claude Code model ID. Defaults to the value of `ORCA_ENTERPRISE_LLM_MODEL`.                                                                                            |
| `ORCA_ENTERPRISE_CLAUDE_MODELS` | Optional. Comma-separated additional model IDs for Claude Code.                                                                                                                          |

HTTPS is required outside loopback. The gateway must accept the configured key
on both routes when Claude Code is enabled. The model picker lists the default
and any additional models for the selected agent. Switch models in the picker
without restarting Orca. Changing the gateway, key, or approved model lists
requires restarting Orca and its local runtime.

Managed chat is available for Codex and for Claude Code when its gateway route
is configured. Use a new chat when moving from an existing vendor-provider
conversation. Other managed provider launches are disabled.

## Restrict workstation egress

Deploy Orca under an OS or network policy that denies outbound traffic by default
and permits only your model gateway and the infrastructure it needs. Apply the
policy to Electron, the local runtime, the agent CLIs, and their child processes. Keep
loopback available for local IPC and development previews.

Orca's in-process checks cover its ordinary TCP and Chromium URL request paths.
A terminal, Git hook, workspace script, native helper, local proxy, or agent tool
can have network access of its own under the workstation's security policy.
The network policy also governs redirects and secondary calls made by those
processes. Configure the policy before handling enterprise data.
