import { Directory, File, Paths } from 'expo-file-system';

import type { LabAck, LabAutomationIo } from './automation';

/**
 * File I/O for the M0 lab automation protocol (see automation.ts). Used only when the
 * test-build gate is on. Lives in `Documents/m0-lab/`, which only the runner creates.
 */
const labDir = () => new Directory(Paths.document, 'm0-lab');
const commandFile = () => new File(labDir(), 'command.json');

/** Photos may be imported only from here (the runner copies its fixtures in). */
export const labFixtureDirUri = () => new Directory(labDir(), 'photos').uri;

export const labCommandIo: LabAutomationIo = {
  read() {
    try {
      const file = commandFile();
      return file.exists ? file.textSync() : null;
    } catch {
      return null;
    }
  },
  consume() {
    try {
      const file = commandFile();
      if (file.exists) file.delete();
      return !commandFile().exists;
    } catch {
      return false; // not consumed: the controller rejects the command without running it
    }
  },
  async writeAck(ack: LabAck) {
    const dir = labDir();
    if (!dir.exists) return;
    const file = new File(dir, 'status.json');
    if (!file.exists) file.create();
    await file.write(JSON.stringify(ack));
  },
};
