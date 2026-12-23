import { Netrc } from 'netrc-parser';

export function readAccounts() {
  try {
    const netrc = new Netrc();
    netrc.loadSync();
    const { machines } = netrc;
    const aliases = Object.keys(machines).filter(
      key => machines[key].type === 'aha'
    );
    return { machines, aliases };
  } catch {
    // Parser errors can contain credential data.
    throw new Error(
      'Could not read the Aha! credential file. Check its format and permissions.'
    );
  }
}

function instanceOrigin(value?: string) {
  if (!value || !/^https?:\/\//i.test(value)) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export function listAccounts() {
  const { machines, aliases } = readAccounts();
  // Only these fields may reach either output format.
  return aliases.sort().map(alias => ({
    alias,
    url: instanceOrigin(machines[alias].url),
    email: machines[alias].email || null,
  }));
}
