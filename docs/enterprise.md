# Orca Enterprise

The `enterprise` branch keeps Orca's desktop, local CLI, editor, workspaces, and
terminal workflows available. Orca's built-in browser and Node connections are
restricted to loopback. Public sign-in, telemetry, diagnostics upload, app and agent
updates, managed Git remote operations, SSH, cloud relay, and mobile pairing are
disabled. Orca Mobile is unavailable in this edition, including for previously paired
phones. The local Android and iOS emulator tools remain available. Local Git status, diffs, commits, and worktrees still work. Public
integrations and downloads that use Orca's network clients fail under the same policy.

## Configure Codex chat

Provision Codex on the workstation through your organization's software distribution.
Set these variables in the managed launch environment for Orca and its local runtime.

| Variable                      | Value                                                                                                                                             |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ORCA_ENTERPRISE_LLM_URL`     | Base URL of the organization's OpenAI Responses-compatible gateway, such as `https://models.corp.example/v1`. HTTPS is required outside loopback. |
| `ORCA_ENTERPRISE_LLM_MODEL`   | Exact model ID at that gateway.                                                                                                                   |
| `ORCA_ENTERPRISE_LLM_API_KEY` | Bearer credential for the gateway, supplied by your organization's secret delivery system.                                                        |

Restart Orca and the local runtime after changing these values. Start a new Codex
chat. Managed Codex chat requires all three values and uses the enterprise provider.
Existing vendor-provider conversations remain available in local history. Start a
new chat to submit prompts to the enterprise gateway.

## Restrict workstation egress

Deploy Orca under an OS or network policy that denies outbound traffic by default
and permits only your model gateway and the infrastructure it needs. Apply the
policy to Electron, the local runtime, Codex, and their child processes. Keep
loopback available for local IPC and development previews.

Orca's in-process checks cover its ordinary TCP and Chromium URL request paths.
A terminal, Git hook, workspace script, native helper, local proxy, or Codex tool
can have network access of its own under the workstation's security policy.
The network policy also governs redirects and secondary calls made by those
processes. Configure the policy before handling enterprise data.
