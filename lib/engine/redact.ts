export interface RedactResult {
  text: string;
  count: number;
  kinds: string[];
}

function luhn(digits: string): boolean {
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = digits.charCodeAt(i) - 48;
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

/** Masks common personal identifiers before they reach the trace, the outbox or the answer. */
export function redact(input: string): RedactResult {
  let count = 0;
  const kinds = new Set<string>();
  const bump = (kind: string) => {
    count++;
    kinds.add(kind);
  };

  let text = input.replace(/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g, (m) => {
    // Role mailboxes used as destinations are not personal data.
    if (/^(oncall|ops|support|alerts)@/i.test(m)) return m;
    bump("email");
    return "[email]";
  });

  text = text.replace(/\b(?:\d[ -]?){13,19}\b/g, (m) => {
    const digits = m.replace(/[ -]/g, "");
    if (digits.length >= 13 && digits.length <= 19 && luhn(digits)) {
      bump("card");
      return "[card]";
    }
    return m;
  });

  text = text.replace(/\b\d{4}[ -]\d{4}[ -]\d{4}\b/g, () => {
    bump("national-id");
    return "[national-id]";
  });

  text = text.replace(/(?:\+\d{1,3}[ -]?)?\(?\d{3}\)?[ -]\d{3}[ -]\d{4}\b|\+\d{1,3}[ -]?\d{10}\b/g, () => {
    bump("phone");
    return "[phone]";
  });

  return { text, count, kinds: [...kinds] };
}
