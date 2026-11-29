import type { CommandSpec } from '../discovery/command-spec'
import { CLI_GLOBAL_FLAGS as GLOBAL_FLAGS } from '../../shared/cli/cli-argument-boundary'

export const PAIR_COMMAND_SPECS: CommandSpec[] = [
  {
    path: ['pair'],
    summary: 'Create a local runtime access link for the Orca already running here',
    usage: 'orca pair [--address <host>] [--grant-desktop-control] [--rotate] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'address', 'grant-desktop-control', 'rotate'],
    notes: [
      'Asks the Orca running for this profile for a pairing offer without restarting it.',
      'Enterprise access links are restricted to this computer. --address must be loopback.',
      'An unused offer is reused until --rotate replaces it. Clients that already paired keep their access.',
      '--grant-desktop-control grants desktop control to the paired runtime client.',
      'Revoking a paired client also revokes links made from terminals it opened.'
    ],
    examples: ['orca pair', 'orca pair --address 127.0.0.1', 'orca pair --rotate --json']
  }
]
