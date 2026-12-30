# Orca Enterprise

This fork keeps Orca's desktop, local CLI, editor, workspaces, and
terminal workflows available. Orca's built-in browser and Node connections are
restricted to loopback. HTTP and HTTPS links opened in the system browser use that browser’s network policy.
Public sign-in, telemetry, diagnostics upload, app and agent
updates, managed Git remote operations, SSH, cloud relay, and mobile pairing are
disabled. Orca Mobile is unavailable in this edition, including for previously paired
phones. The local Android and iOS emulator tools remain available. Local Git status, diffs, commits, and worktrees still work. Public
integrations and downloads that use Orca's network clients fail under the same policy.

## Approve providers and frameworks before building

Edit [enterprise-build-approvals.ts](../src/shared/enterprise-build-approvals.ts)
in the source checkout before building Orca. By default, `providers` is empty
and `frameworks` contains `codex`, `claude` and `pi` (Pi Coding Agent).
Approving a framework and approving its provider account are independent.

Distribute desktop and standalone Node.js runtime builds from the same allowlist.
The desktop runs its core in Electron's main process. Enterprise disables the
optional Bun executables because their native network APIs bypass the Node.js
socket restrictions.
Changes require rebuilding. Launch environment variables and saved preferences
cannot grant approval. Existing enterprise restrictions still apply to approved
entries, including the restrictions on public sign-in and downloads.

## Configure agent commands

Install your organization's CLI or wrapper for each approved agent. In **Settings → Agents**,
expand the agent and enter the executable in **Command**. For example, set Codex to
`/opt/company/bin/codex` and Claude Code to `/opt/company/bin/claude`. On Windows, use
the path on the host where the agent runs. Use **Arguments** for supported launch flags.
Keep tokens out of command lines and use your organization's credential store.

The wrapper must accept the agent's normal arguments and preserve its standard input
and output. Orca uses the agent's own model discovery and model picker. Start a new
session after changing the command. Clearing the override restores the default command.

**Orca no longer enforces a model endpoint.** An unconfigured CLI can contact its
vendor directly. Configure routing and credentials in the CLI or wrapper before
launching agents. The previous Enterprise LLM gateway settings and environment
variables are ignored. An existing encrypted settings file is left in place for
rollback. Remove obsolete credentials from the launch environment.

Ordinary Codex chats inherit your configured MCP servers. Unattended read-only
runs keep Orca’s standard tool restrictions. If an MCP server needs network
access, allow its destination in your workstation policy.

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
